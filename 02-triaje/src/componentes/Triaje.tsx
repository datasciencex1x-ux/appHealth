import { useEffect, useMemo, useState } from 'react';
import {
  Boton,
  Campo,
  CampoSelector,
  ChipEvidencia,
  DOMINIOS,
  EncabezadoSeccion,
  EnvoltorioTabla,
  Glifo,
  Pastilla,
  RegionDato,
  Segmentado,
  Tarjeta,
  antiguedad,
  descargarCsv,
  navegar,
  registrarAuditoria,
  repositorioSujetos,
  soloDia,
  t,
  useCursorTemporal,
  usePermisos,
  useSujeto,
  type Dominio,
} from '@ah/kernel';
import {
  DESCRIPCION_CRITERIO,
  ordenar,
  resumirGrupo,
  type CeldaDominio,
  type CeldaPsicologica,
  type ClaveOrden,
  type FilaTriaje,
} from '../criterio';
import { construirTriaje } from '../datos';
import css from './Triaje.module.css';

/**
 * Bloque 02 · Triaje del grupo.
 *
 * ANTI-REQUISITOS respetados: no hay ranking motivacional (el orden es por
 * necesidad de atencion, no por merito) y la puntuacion de orden nunca se
 * muestra sin su desglose completo.
 */

/**
 * RF-TRI-002 · glifo de dominio + glifo semantico en cada celda, nunca solo
 * color. RF-TRI-004 · sin medicion reciente, `caducado` con la antiguedad en la
 * propia celda; sin dato, `no_medido` tramado.
 */
function CeldaDominioVista({ celda }: { celda: CeldaDominio }) {
  const fecha = useCursorTemporal((s) => s.fecha);

  if (celda.estado === null) {
    return (
      <span className={css.celdaBloqueada} title={celda.motivoBloqueo}>
        <Glifo dominio={celda.dominio} tamano={9} decorativo />
        {t('estado.sin_permiso')}
      </span>
    );
  }
  if (celda.ultima === null || celda.ultima.valor === null) {
    return (
      <span className={css.celdaVacia} data-celda-estado="no_medido">
        <Glifo estado="no_medido" tamano={9} />
        {t('estado.no_medido')}
      </span>
    );
  }
  return (
    <span className={css.celdaDominio} data-celda-estado={celda.caducado ? 'caducado' : celda.estado}>
      {/* Glifo de dominio + glifo semantico. Nunca solo color. */}
      <Glifo dominio={celda.dominio} tamano={9} decorativo />
      <Glifo estado={celda.estado} tamano={10} />
      <span className={css.antiguedadCelda} data-caducado={celda.caducado ? 'true' : undefined}>
        {antiguedad(celda.ultima.fechaMedicion, fecha)}
        {celda.caducado && ' · '}
        {celda.caducado && t('estado.caducado')}
      </span>
    </span>
  );
}

/**
 * RF-TRI-003 · Aqui SOLO cabe el derivado consentido. El tipo
 * `CeldaPsicologica` no admite un numero, de modo que renderizar una
 * puntuacion en esta columna es imposible sin cambiar el tipo.
 */
function CeldaPsicoVista({ celda }: { celda: CeldaPsicologica }) {
  if (celda.clase === 'sin_permiso') {
    return (
      <span className={css.celdaBloqueada} title={celda.motivo} data-celda-estado="sin_permiso">
        <Glifo dominio="P" tamano={9} decorativo />
        {t('estado.sin_permiso')}
      </span>
    );
  }
  if (celda.clase === 'no_medido') {
    return (
      <span className={css.celdaVacia} data-celda-estado="no_medido">
        <Glifo estado="no_medido" tamano={9} />
        {t('estado.no_medido')}
      </span>
    );
  }
  const estado = celda.nivel === 'verde' ? 'normal' : celda.nivel === 'ambar' ? 'atencion' : 'riesgo';
  return (
    <span className={css.celdaDominio} data-celda-estado={estado} data-derivado={celda.nivel}>
      <Glifo dominio="P" tamano={9} decorativo />
      <Glifo estado={estado} tamano={10} />
      <span>{t(`psi.derivado.${celda.nivel}`)}</span>
      <span className={css.antiguedadCelda} data-caducado={celda.caducado ? 'true' : undefined}>
        {t('hace {n} d', { n: celda.diasDesde })}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaTriaje() {
  const rango = useCursorTemporal((s) => s.rango);
  const fecha = useCursorTemporal((s) => s.fecha);
  const { rolActivo } = usePermisos();
  const seleccionar = useSujeto((s) => s.seleccionar);

  const [filas, setFilas] = useState<FilaTriaje[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clave, setClave] = useState<ClaveOrden>('necesidad');
  const [abierta, setAbierta] = useState<string | null>(null);
  // RF-TRI-006 · filtros por categoria, posicion, alerta activa y antiguedad,
  // con el conteo de la seleccion siempre a la vista.
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroPosicion, setFiltroPosicion] = useState('');
  const [soloAlerta, setSoloAlerta] = useState(false);
  const [antiguedadMaxima, setAntiguedadMaxima] = useState('');

  const cargar = useMemo(
    () => async () => {
      setError(null);
      try {
        const sujetos = await repositorioSujetos.listar();
        setFilas(await construirTriaje(sujetos, rolActivo, rango, fecha));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [rolActivo, rango, fecha],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const filtradas = useMemo(() => {
    if (!filas) return [];
    return filas.filter((f) => {
      if (filtroCategoria && f.sujeto.categoria !== filtroCategoria) return false;
      if (filtroPosicion && f.sujeto.posicion !== filtroPosicion) return false;
      if (soloAlerta && f.sujeto.alertas.length === 0) return false;
      if (antiguedadMaxima) {
        const limite = Number(antiguedadMaxima);
        const dias = (['C', 'R', 'K'] as const)
          .map((d) => f.celdas[d].diasDesde)
          .filter((d): d is number => d !== null);
        if (dias.length === 0 || Math.min(...dias) > limite) return false;
      }
      return true;
    });
  }, [filas, filtroCategoria, filtroPosicion, soloAlerta, antiguedadMaxima]);

  const ordenadas = useMemo(() => ordenar(filtradas, clave), [filtradas, clave]);
  const resumen = useMemo(() => resumirGrupo(ordenadas), [ordenadas]);
  const maxNecesidad = Math.max(1, ...ordenadas.map((f) => f.necesidad));

  const categorias = [...new Set((filas ?? []).map((f) => f.sujeto.categoria))].sort();
  const posiciones = [...new Set((filas ?? []).map((f) => f.sujeto.posicion ?? ''))].filter(Boolean).sort();

  if (error) {
    return (
      <RegionDato
        estado="error"
        titulo={t('Triaje del grupo')}
        motivo={t('el grupo no pudo construirse: {e}', { e: error })}
        remedio={t('vuelve a consultar; si persiste, revisa el estado del repositorio de mediciones')}
        onReintentar={() => void cargar()}
      />
    );
  }
  if (filas === null) {
    return <RegionDato estado="cargando" titulo={t('Triaje del grupo')} filas={6} />;
  }

  const irA = (f: FilaTriaje) => {
    seleccionar(f.sujeto.id);
    registrarAuditoria({
      titularId: f.sujeto.id,
      actorId: `usuario-${rolActivo}`,
      actorRol: rolActivo,
      tipo: 'consulta',
      detalle: t('apertura de la vista integrada desde el triaje'),
      fecha,
    });
    // El cursor temporal viaja con la navegación (RF-TRI-009).
    navegar(`/firma?sujeto=${f.sujeto.id}`);
  };

  /** RF-TRI-010 · exportacion CSV con procedencia y metodo por columna. */
  const exportar = () => {
    descargarCsv(
      `ah-triaje-${soloDia(fecha)}`,
      [
        { clave: 'atleta', tituloEn: 'Athlete' },
        { clave: 'deporte', tituloEn: 'Sport' },
        { clave: 'categoria', tituloEn: 'Category' },
        { clave: 'necesidad', tituloEn: 'Attention need (ordering value)' },
        { clave: 'c_estado', tituloEn: 'Body composition status' },
        { clave: 'c_metodo', tituloEn: 'Body composition method' },
        { clave: 'c_fecha', tituloEn: 'Body composition date' },
        { clave: 'r_estado', tituloEn: 'Performance status' },
        { clave: 'r_metodo', tituloEn: 'Performance method' },
        { clave: 'r_fecha', tituloEn: 'Performance date' },
        { clave: 'k_estado', tituloEn: 'Clinical status' },
        { clave: 'k_metodo', tituloEn: 'Clinical method' },
        { clave: 'k_fecha', tituloEn: 'Clinical date' },
        { clave: 'p_derivado', tituloEn: 'Psychological availability (consented derivative)' },
        { clave: 'procedencia', tituloEn: 'Provenance' },
      ],
      ordenadas.map((f) => ({
        atleta: f.sujeto.nombre,
        deporte: f.sujeto.deporte,
        categoria: f.sujeto.categoria,
        necesidad: f.necesidad,
        c_estado: f.celdas.C.estado ?? 'blocked',
        c_metodo: f.celdas.C.ultima?.metodo.nombre ?? 'not measured',
        c_fecha: f.celdas.C.ultima ? soloDia(f.celdas.C.ultima.fechaMedicion) : 'not measured',
        r_estado: f.celdas.R.estado ?? 'blocked',
        r_metodo: f.celdas.R.ultima?.metodo.nombre ?? 'not measured',
        r_fecha: f.celdas.R.ultima ? soloDia(f.celdas.R.ultima.fechaMedicion) : 'not measured',
        k_estado: f.celdas.K.estado ?? 'blocked',
        k_metodo: f.celdas.K.ultima?.metodo.nombre ?? 'not measured',
        k_fecha: f.celdas.K.ultima ? soloDia(f.celdas.K.ultima.fechaMedicion) : 'not measured',
        p_derivado: f.psico.clase === 'derivado' ? f.psico.nivel : f.psico.clase,
        procedencia: 'synthetic demonstration data (seed 42)',
      })),
    );
  };

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Triaje del grupo')}
        descripcion={t(
          'El orden responde a una pregunta: a quién conviene mirar primero. No es un ranking de rendimiento ni una clasificación de mérito.',
        )}
        acciones={
          <Boton variante="secundario" tamano="sm" onClick={exportar}>
            {t('Exportar CSV con método y procedencia')}
          </Boton>
        }
      />

      <div className={css.barraFiltros} role="group" aria-label={t('Filtros del grupo')}>
        <CampoSelector
          etiqueta={t('Categoría')}
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
        >
          <option value="">{t('todas')}</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </CampoSelector>

        <CampoSelector
          etiqueta={t('Posición')}
          value={filtroPosicion}
          onChange={(e) => setFiltroPosicion(e.target.value)}
        >
          <option value="">{t('todas')}</option>
          {posiciones.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </CampoSelector>

        <Campo
          etiqueta={t('Antigüedad máxima del dato')}
          type="number"
          min="1"
          sufijo={t('días')}
          value={antiguedadMaxima}
          onChange={(e) => setAntiguedadMaxima(e.target.value)}
          pista={t('deja vacío para no filtrar por antigüedad')}
        />

        <CampoSelector
          etiqueta={t('Alerta activa')}
          value={soloAlerta ? 'si' : 'no'}
          onChange={(e) => setSoloAlerta(e.target.value === 'si')}
        >
          <option value="no">{t('todos los atletas')}</option>
          <option value="si">{t('solo con alerta activa')}</option>
        </CampoSelector>

        <div>
          <span className={css.contadorEtiqueta}>{t('selección')}</span>
          <span className={css.contador} data-componente="contador-seleccion">
            {t('{n} de {total} atletas', { n: ordenadas.length, total: filas.length })}
          </span>
        </div>

        <div>
          <span className={css.contadorEtiqueta}>{t('orden')}</span>
          <Segmentado<ClaveOrden>
            etiquetaGrupo={t('Criterio de orden')}
            valor={clave}
            onCambio={setClave}
            opciones={[
              { valor: 'necesidad', etiqueta: t('necesidad de atención') },
              { valor: 'disponibilidad', etiqueta: t('disponibilidad') },
              { valor: 'antiguedad', etiqueta: t('antigüedad del dato') },
              { valor: 'nombre', etiqueta: t('nombre') },
            ]}
          />
        </div>
      </div>

      {/* RF-TRI-001 · el criterio de orden se declara, no se supone */}
      <p className={css.criterio} data-componente="criterio-orden">
        <strong>{t('criterio de orden')}:</strong> {t(DESCRIPCION_CRITERIO[clave])}
      </p>

      {/* RF-TRI-011 · el grupo declara lo que le falta */}
      {resumen.incompletos > 0 && (
        <RegionDato
          estado="parcial"
          faltan={resumen.faltantesPorDominio.map((f) =>
            t('{n} atleta(s) sin dato de {d}', { n: f.atletas, d: t(`dominio.${f.dominio}`) }),
          )}
        >
          <p className={css.criterio} data-componente="declaracion-grupo">
            {resumen.declaracion}
          </p>
        </RegionDato>
      )}

      <EnvoltorioTabla>
        <table className={css.tabla} data-componente="tabla-triaje">
          <caption>
            {t(
              'Estado del grupo entre {a} y {b}. Cada celda muestra el estado de la última medición del dominio y su antigüedad. La columna de psicología muestra únicamente el derivado consentido.',
              { a: rango[0], b: rango[1] },
            )}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t('Atleta')}</th>
              <th scope="col">{t('Disponibilidad')}</th>
              {DOMINIOS.map((d) => (
                <th key={d} scope="col">
                  <Glifo dominio={d} tamano={9} decorativo /> {t(`dominio.${d}.corto`)}
                </th>
              ))}
              <th scope="col">{t('Necesidad de atención')}</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((f) => (
              <>
                <tr key={f.sujeto.id} data-fila={f.sujeto.id} data-salvaguarda={f.salvaguardaActiva ? 'true' : undefined}>
                  <th scope="row">
                    <button type="button" className={css.nombreAtleta} onClick={() => irA(f)}>
                      <span className={css.nombreFuerte}>{f.sujeto.nombre}</span>
                      <span className={css.detalleAtleta}>
                        {f.sujeto.deporte}
                        {f.sujeto.posicion ? ` · ${f.sujeto.posicion}` : ''} · {f.sujeto.categoria}
                      </span>
                      {/* RF-TRI-007 · con salvaguarda activa, NINGUNA cifra de composición */}
                      {f.salvaguardaActiva && (
                        <span className={css.marcaSalvaguarda} data-componente="marca-salvaguarda">
                          <Glifo dominio="P" tamano={9} decorativo /> {t('salv.activa')}
                        </span>
                      )}
                    </button>
                  </th>

                  <td>
                    <button
                      type="button"
                      className={css.semaforo}
                      data-estado={f.sujeto.disponibilidad}
                      aria-expanded={abierta === f.sujeto.id}
                      onClick={() => setAbierta(abierta === f.sujeto.id ? null : f.sujeto.id)}
                    >
                      <Glifo
                        estado={
                          f.sujeto.disponibilidad === 'disponible'
                            ? 'normal'
                            : f.sujeto.disponibilidad === 'limitada'
                              ? 'atencion'
                              : f.sujeto.disponibilidad === 'no_disponible'
                                ? 'riesgo'
                                : 'no_medido'
                        }
                        tamano={9}
                        decorativo
                      />
                      {t(`disponibilidad.${f.sujeto.disponibilidad}`)}
                      <span aria-hidden="true">{abierta === f.sujeto.id ? '▴' : '▾'}</span>
                    </button>
                  </td>

                  {(['C', 'R', 'K'] as const).map((d) => (
                    <td key={d} data-columna={d}>
                      {/* Con salvaguarda activa la celda C no muestra ninguna cifra */}
                      {d === 'C' && f.salvaguardaActiva ? (
                        <span className={css.celdaBloqueada} title={t('salv.detalle')}>
                          <Glifo dominio="C" tamano={9} decorativo />
                          {t('cifras retiradas')}
                        </span>
                      ) : (
                        <CeldaDominioVista celda={f.celdas[d]} />
                      )}
                    </td>
                  ))}

                  <td data-columna="P">
                    <CeldaPsicoVista celda={f.psico} />
                  </td>

                  <td data-columna="necesidad">
                    <span className={css.necesidad}>
                      <span
                        className={css.barraNecesidad}
                        style={{ width: `${Math.round((f.necesidad / maxNecesidad) * 54)}px` }}
                        aria-hidden="true"
                      />
                      <span className={css.cifraNecesidad}>
                        {f.aportaciones.length === 1
                          ? t('1 señal')
                          : t('{n} señales', { n: f.aportaciones.length })}
                      </span>
                    </span>
                  </td>
                </tr>

                {abierta === f.sujeto.id && (
                  <tr key={`${f.sujeto.id}-porque`}>
                    <td colSpan={6}>
                      <div className={css.desglose} data-componente="desglose">
                        <p className={css.criterio}>
                          <strong>{t('por qué está en esta posición')}</strong>
                        </p>
                        {f.aportaciones.length === 0 && (
                          <p className={css.criterio}>
                            {t('ninguna señal reclama atención en esta ventana.')}
                          </p>
                        )}
                        {f.aportaciones.map((a, i) => (
                          <span className={css.lineaDesglose} key={`${a.dominio}-${i}`}>
                            <Glifo dominio={a.dominio} tamano={10} decorativo />
                            {a.motivo}
                            <span className={css.pesoDesglose}>{t('peso {p}', { p: a.peso })}</span>
                          </span>
                        ))}
                        <p className={css.criterio}>
                          <strong>{t('señales de disponibilidad')}</strong>
                        </p>
                        {f.sujeto.senalesDisponibilidad.map((s) => (
                          <span className={css.lineaDesglose} key={s.etiqueta}>
                            <Glifo estado={s.estado} tamano={10} />
                            {s.etiqueta}
                            <ChipEvidencia chip={s.chip} />
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </EnvoltorioTabla>

      <Tarjeta titulo={t('Cómo leer esta tabla')} nivelTitulo={2} tono="hundida">
        <p className={css.criterio}>
          {t(
            'La columna de psicología muestra exclusivamente el derivado consentido de tres niveles. Ni el entrenador ni la dirección técnica pueden ver ítems, puntuaciones ni notas de sesión: no es una restricción de la vista, es que ese dato no llega hasta aquí.',
          )}
        </p>
        <p className={css.criterio}>
          {t(
            'La columna de necesidad de atención no es una nota. Es el número de señales que hoy reclaman una mirada, y cada atleta muestra cuáles son con un clic.',
          )}
        </p>
        <div style={{ display: 'flex', gap: 'var(--e3)', flexWrap: 'wrap' }}>
          <Pastilla estado="normal">{t('sem.normal')}</Pastilla>
          <Pastilla estado="atencion">{t('sem.atencion')}</Pastilla>
          <Pastilla estado="riesgo">{t('sem.riesgo')}</Pastilla>
          <Pastilla estado="esperable">{t('sem.esperable')}</Pastilla>
          <Pastilla estado="insuficiente">{t('sem.insuficiente')}</Pastilla>
          <Pastilla estado="no_medido">{t('sem.no_medido')}</Pastilla>
        </div>
      </Tarjeta>
    </div>
  );
}

export type { Dominio };

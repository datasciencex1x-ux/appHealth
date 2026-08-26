import { useMemo, useState } from 'react';
import {
  Boton,
  ChipEvidencia,
  DeltaSeguro,
  EjeTiempo,
  EjeValor,
  EncabezadoSeccion,
  Glifo,
  Grafico,
  Interruptor,
  MarcaPunto,
  MarcaTramada,
  METODOS,
  Pastilla,
  RegionDato,
  Segmentado,
  SerieLinea,
  Tarjeta,
  ValorMedido,
  almacenConexion,
  construirSerie,
  fechaLegible,
  horaLegible,
  huecos,
  rangoDias,
  sumarDias,
  t,
  useConexion,
  usePreferencias,
  HOY_DEMO,
  type EstadoDato,
  type Medicion,
} from '@ah/kernel';
import { CATALOGO, type EntradaCatalogo } from '../catalogo';
import css from './Estados.module.css';

/**
 * Bloque 14 · Estados del dato.
 *
 * RF-EST-008 · Esta pantalla es la FUENTE DE VERDAD de los patrones: cada
 * ejemplo importa el componente real de @ah/kernel. No hay ni una copia local.
 * Si el kernel cambia, esta pantalla cambia; si no cambia, es que el patrón
 * sigue siendo el mismo.
 */

const FECHAS = rangoDias(sumarDias(HOY_DEMO, -11), HOY_DEMO);

const medicion = (
  fecha: string,
  valor: number | null,
  extra: Partial<Medicion> = {},
): Medicion => ({
  id: `est-${fecha}`,
  sujetoId: 'atl-001',
  dominio: 'K',
  variable: 'ferritina',
  valor,
  unidad: 'ng/mL',
  metodo: METODOS.laboratorio,
  instrumentoId: 'lab-central',
  origen: 'manual',
  confianza: 'alta',
  autorId: 'med-001',
  fechaMedicion: `${fecha}T08:00:00Z`,
  fechaRegistro: `${fecha}T08:30:00Z`,
  versionEsquema: '1.0.0',
  incertidumbre: { ic95: [valor === null ? 0 : valor - 4, valor === null ? 0 : valor + 4], etm: 2.2, fuenteEtm: 'CV analítico del laboratorio' },
  ...extra,
});

const RANGO = { min: 30, max: 150, fuente: 'PENDIENTE_VERIFICAR', poblacion: 'general' as const };

/** Nombres de la fixture: son datos sinteticos, no copy de interfaz. */
const NOMBRES_EJEMPLO = ['V. Ruiz-Tagle', 'M. Cárcamo'] as const;
const RUTAS_TEST = {
  kernel: '00-kernel/tests/componentes.test.tsx › «no medido» y «medido y normal» son distinguibles',
  estados: '14-estados/tests/estados.test.tsx',
} as const;

/** Valores de la serie de referencia: con hueco y con un punto de baja confianza. */
const VALORES: (number | null)[] = [58, 55, 53, null, null, 48, 46, 44, 43, 41, 39, 38];

const MEDICIONES = FECHAS.flatMap((f, i) => {
  const v = VALORES[i];
  if (v === undefined || v === null) return [];
  return [medicion(f, v, { confianza: i === 8 ? 'baja' : 'alta' })];
});

const { serie: SERIE, bajaConfianza: BAJA } = construirSerie(MEDICIONES, {
  fechas: FECHAS,
  pregunta: t('¿Cómo ha evolucionado la ferritina en las dos últimas semanas?'),
});

/* ------------------------------------------------------------------ */
/* Ejemplo por estado, en los TRES contextos exigidos (RF-EST-002)     */
/* ------------------------------------------------------------------ */

function ValorSuelto({ estado }: { estado: EstadoDato }) {
  const hoy = HOY_DEMO;
  switch (estado) {
    case 'no_medido':
      return <ValorMedido medicion={medicion(hoy, null)} etiqueta={t('ferritina de julio')} />;
    case 'baja_confianza':
      return (
        <ValorMedido
          medicion={medicion(hoy, 43, { confianza: 'baja' })}
          rango={RANGO}
          etiqueta={t('ferritina')}
          hoy={hoy}
          umbralCaducidadDias={90}
        />
      );
    case 'caducado':
      return (
        <ValorMedido
          medicion={medicion(sumarDias(hoy, -410), 46)}
          rango={RANGO}
          etiqueta={t('ferritina')}
          hoy={hoy}
          umbralCaducidadDias={180}
        />
      );
    case 'sin_permiso':
      return (
        <RegionDato
          estado="sin_permiso"
          bloqueoEstructural
          motivo={t('el dato psicológico crudo no es concedible a tu rol.')}
          rutaSolicitud="/consent?dominio=P&rol=entrenador&nivel=derivado"
        />
      );
    case 'sin_conexion':
      return (
        <ValorMedido
          medicion={medicion(hoy, 46, { origen: 'manual', fechaRegistro: `${hoy}T19:40:00Z` })}
          rango={RANGO}
          etiqueta={t('registrado a las 07:12, aún en cola')}
          hoy={hoy}
          umbralCaducidadDias={90}
        />
      );
    case 'cargando':
      return <RegionDato estado="cargando" filas={2} />;
    case 'vacio':
    case 'primera_vez':
    case 'parcial':
    case 'error':
      return (
        <RegionDato
          estado={estado}
          titulo={t('Ferritina')}
          faltan={[t('extracción de junio')]}
          motivo={estado === 'error' ? t('la consulta no llegó al repositorio') : undefined}
          remedio={estado === 'error' ? t('comprueba la conexión y vuelve a consultar') : undefined}
          queSeMide={t('la ferritina refleja las reservas de hierro del organismo.')}
          paraQue={[t('detectar depleción antes de que afecte al rendimiento')]}
          accion={{ texto: t('Registrar la primera medición'), ruta: '/registro' }}
        >
          <ValorMedido medicion={medicion(hoy, 46)} rango={RANGO} />
        </RegionDato>
      );
    default:
      return <ValorMedido medicion={medicion(hoy, 46)} rango={RANGO} />;
  }
}

function CeldaTabla({ estado }: { estado: EstadoDato }) {
  const contenido = () => {
    switch (estado) {
      case 'no_medido':
        return <ValorMedido medicion={null} mostrarMetodo={false} mostrarIncertidumbre={false} tamano="sm" />;
      case 'baja_confianza':
        return (
          <ValorMedido
            medicion={medicion(HOY_DEMO, 43, { confianza: 'baja' })}
            rango={RANGO}
            tamano="sm"
            mostrarMetodo={false}
            mostrarIncertidumbre={false}
          />
        );
      case 'caducado':
        return (
          <ValorMedido
            medicion={medicion(sumarDias(HOY_DEMO, -410), 46)}
            rango={RANGO}
            tamano="sm"
            mostrarMetodo={false}
            mostrarIncertidumbre={false}
            hoy={HOY_DEMO}
            umbralCaducidadDias={180}
          />
        );
      case 'sin_permiso':
        return (
          <Pastilla estado="insuficiente" titulo={t('estado.sin_permiso.desc')}>
            {t('estado.sin_permiso')}
          </Pastilla>
        );
      case 'cargando':
        return <span style={{ display: 'block', height: 12, width: 54, background: 'var(--superficie-3)', borderRadius: 4 }} />;
      case 'error':
        return <Pastilla estado="riesgo">{t('estado.error')}</Pastilla>;
      case 'vacio':
        return <Pastilla estado="no_medido">{t('estado.vacio')}</Pastilla>;
      case 'primera_vez':
        return <Pastilla estado="no_medido">{t('estado.primera_vez')}</Pastilla>;
      case 'parcial':
        return <Pastilla estado="insuficiente">{t('estado.parcial')}</Pastilla>;
      case 'sin_conexion':
        return <Pastilla estado="insuficiente">{t('estado.sin_conexion')}</Pastilla>;
      default:
        return null;
    }
  };
  return (
    <table className={css.tablaMini}>
      <caption className="solo-lector">
        {t('Ejemplo del estado {e} en una celda de tabla', { e: t(`estado.${estado}`) })}
      </caption>
      <thead>
        <tr>
          <th scope="col">{t('Atleta')}</th>
          <th scope="col">{t('Ferritina')}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">{NOMBRES_EJEMPLO[0]}</th>
          <td className={css.celdaResaltada}>{contenido()}</td>
        </tr>
        <tr>
          <th scope="row">{NOMBRES_EJEMPLO[1]}</th>
          <td>
            <ValorMedido
              medicion={medicion(HOY_DEMO, 92)}
              rango={RANGO}
              tamano="sm"
              mostrarMetodo={false}
              mostrarIncertidumbre={false}
            />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function SerieContexto({ estado }: { estado: EstadoDato }) {
  const tabla = useMemo(
    () => ({
      columnas: [
        { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
        { clave: 'valor', titulo: t('Ferritina'), tituloEn: 'Ferritin', numerica: true },
        { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
      ],
      filas: SERIE.puntos.map((p) => ({
        fecha: p.t,
        valor: p.medicion?.valor ?? null,
        estado: p.medicion === null ? t('estado.no_medido') : t('sem.normal'),
      })),
    }),
    [],
  );

  if (estado === 'cargando') return <RegionDato estado="cargando" filas={3} />;
  if (estado === 'sin_permiso') {
    return (
      <RegionDato
        estado="sin_permiso"
        titulo={t('Serie de disponibilidad psicológica')}
        bloqueoEstructural
        motivo={t('el carril se dibuja y se declara el bloqueo: la serie no desaparece del eje.')}
        rutaSolicitud="/consent?dominio=P&rol=entrenador&nivel=derivado"
      />
    );
  }
  if (estado === 'vacio' || estado === 'primera_vez' || estado === 'error') {
    return (
      <RegionDato
        estado={estado}
        titulo={t('Serie de ferritina')}
        motivo={estado === 'error' ? t('la serie no pudo construirse') : undefined}
        remedio={estado === 'error' ? t('vuelve a consultar la ventana temporal') : undefined}
        accion={{ texto: t('Registrar la primera medición'), ruta: '/registro' }}
        queSeMide={t('la serie muestra la evolución de la ferritina en el tiempo.')}
      />
    );
  }

  return (
    <Grafico
      pregunta={SERIE.pregunta}
      preguntaEn="How has ferritin changed over the last two weeks?"
      unidad="ng/mL"
      dominio="K"
      metodo={METODOS.laboratorio}
      dominioX={[FECHAS[0] as string, FECHAS[FECHAS.length - 1] as string]}
      dominioY={[30, 62]}
      alto={150}
      tabla={tabla}
      notaEscala={t('lineal, 30–62 ng/mL')}
      nombreArchivo={`ah-estado-${estado}`}
    >
      {(g) => (
        <>
          <EjeValor unidad="ng/mL" />
          <EjeTiempo />
          <MarcaTramada huecos={huecos(SERIE.puntos)} />
          <SerieLinea puntos={SERIE.puntos} variableColor="--dom-K" forma="rombo" />
          {/* RF-EST-004 · el punto de baja confianza se VE, pero queda fuera del trazo */}
          {estado === 'baja_confianza' &&
            BAJA.map((b) => (
              <MarcaPunto
                key={b.id}
                x={g.x(b.fechaMedicion.slice(0, 10))}
                y={g.y(b.valor ?? g.dominioY[0])}
                forma="anillo"
                r={4.5}
                variableColor="--sem-insuficiente"
                hueca
              />
            ))}
        </>
      )}
    </Grafico>
  );
}

/* ------------------------------------------------------------------ */

function Ficha({ entrada }: { entrada: EntradaCatalogo }) {
  return (
    <article className={css.ficha} data-estado-ficha={entrada.estado}>
      <div className={css.fichaCabecera}>
        <span className={css.claveEstado}>{entrada.estado}</span>
        <h3 className={css.nombreEstado}>{t(entrada.nombre)}</h3>
        <p className={css.comportamiento}>{t(entrada.comportamiento)}</p>
        <div className={css.meta}>
          <span>
            {t('componente')}: <code>{entrada.componente}</code>
          </span>
          <span>
            {t('verificado en')}: <code className={css.enlaceTest}>{entrada.test}</code>
          </span>
          <span>{entrada.rf}</span>
        </div>
      </div>

      <div className={css.contextos}>
        <div className={css.contexto}>
          <h4 className={css.contextoTitulo}>{t('valor suelto')}</h4>
          <ValorSuelto estado={entrada.estado} />
        </div>
        <div className={css.contexto}>
          <h4 className={css.contextoTitulo}>{t('celda de tabla')}</h4>
          <CeldaTabla estado={entrada.estado} />
        </div>
        <div className={css.contexto} style={{ gridColumn: '1 / -1' }}>
          <h4 className={css.contextoTitulo}>{t('serie temporal')}</h4>
          <SerieContexto estado={entrada.estado} />
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* RF-EST-003 · «no medido» frente a «medido y normal»                 */
/* ------------------------------------------------------------------ */

function ComparacionCanonica() {
  return (
    <Tarjeta
      titulo={t('«No medido» frente a «medido y normal»')}
      subtitulo={t(
        'La distinción es obligatoria y verificable en test. Confundirlas convierte una ausencia de información en una afirmación clínica.',
      )}
      nivelTitulo={2}
    >
      <div className={css.comparacion} data-componente="comparacion-canonica">
        <div className={css.ladoComparacion} data-lado="no-medido">
          <span className={css.tituloLado}>
            <Glifo estado="no_medido" tamano={13} /> {t('no medido')}
          </span>
          <ValorMedido medicion={medicion(HOY_DEMO, null)} tamano="lg" />
          <ul className={css.diferencias}>
            <li>{t('trama diagonal y borde discontinuo')}</li>
            <li>{t('no hay cifra, porque no hay medición')}</li>
            <li>{t('queda fuera de cualquier promedio, salvo declaración explícita')}</li>
            <li>{t('en la serie temporal rompe el trazo: no se interpola')}</li>
          </ul>
        </div>
        <div className={css.ladoComparacion} data-lado="medido-normal">
          <span className={css.tituloLado}>
            <Glifo estado="normal" tamano={13} /> {t('medido y normal')}
          </span>
          <ValorMedido medicion={medicion(HOY_DEMO, 46)} rango={RANGO} tamano="lg" />
          <ul className={css.diferencias}>
            <li>{t('relleno sólido y glifo de círculo')}</li>
            <li>{t('cifra con su unidad, su intervalo y su ETM')}</li>
            <li>{t('entra en la serie longitudinal y en los promedios')}</li>
            <li>{t('declara el rango de referencia contra el que se clasifica')}</li>
          </ul>
        </div>
      </div>
      <p className={css.meta}>
        {t('verificado en')}:{' '}
        <code className={css.enlaceTest}>{RUTAS_TEST.kernel}</code>
        {' · '}
        <code className={css.enlaceTest}>{RUTAS_TEST.estados}</code>
      </p>
    </Tarjeta>
  );
}

/* ------------------------------------------------------------------ */
/* RF-EST-006 · cola sin conexion con la hora original conservada      */
/* ------------------------------------------------------------------ */

function DemostracionCola() {
  const cola = useConexion((s) => s.cola);
  const enLinea = useConexion((s) => s.enLinea);
  const ultima = useConexion((s) => s.ultimaSincronizacion);
  const [sincronizados, setSincronizados] = useState<{ hora: string; enviado: string }[]>([]);

  const encolarDemo = () => {
    almacenConexion.getState().setEnLinea(false);
    almacenConexion.getState().encolar(
      medicion(HOY_DEMO, 480, {
        variable: 'srpe',
        unidad: 'ua',
        dominio: 'R',
        metodo: METODOS.srpe,
        fechaMedicion: `${HOY_DEMO}T07:12:00Z`,
      }),
      `${HOY_DEMO}T07:12:30Z`,
    );
    almacenConexion.getState().encolar(
      medicion(HOY_DEMO, 18, {
        variable: 'bienestar',
        unidad: 'puntos',
        dominio: 'R',
        metodo: METODOS.cuestionario,
        fechaMedicion: `${HOY_DEMO}T07:14:00Z`,
      }),
      `${HOY_DEMO}T07:14:20Z`,
    );
  };

  const sincronizar = async () => {
    almacenConexion.getState().setEnLinea(true);
    const enviados = await almacenConexion
      .getState()
      .sincronizar(async () => {}, `${HOY_DEMO}T19:40:00Z`);
    setSincronizados(
      enviados.map((e) => ({
        hora: e.medicion.fechaMedicion,
        enviado: `${HOY_DEMO}T19:40:00Z`,
      })),
    );
  };

  return (
    <Tarjeta
      titulo={t('Cola sin conexión')}
      subtitulo={t(
        'Un registro tomado en la piscina a las 07:12 y sincronizado a las 19:40 sigue siendo un dato de las 07:12. La hora de sincronización no contamina el eje temporal.',
      )}
      nivelTitulo={2}
      acciones={
        <>
          <Boton variante="secundario" tamano="sm" onClick={encolarDemo}>
            {t('Encolar dos registros sin red')}
          </Boton>
          <Boton variante="acento" tamano="sm" onClick={() => void sincronizar()} disabled={cola.length === 0}>
            {t('Recuperar la red y sincronizar')}
          </Boton>
        </>
      }
    >
      <RegionDato estado={enLinea ? 'parcial' : 'sin_conexion'} enCola={cola.length} faltan={[]}>
        <ul className={css.colaLista} data-componente="cola-offline">
          {cola.map((e) => (
            <li key={e.id} className={css.colaItem}>
              <Glifo estado="insuficiente" tamano={10} decorativo />
              <span>{e.medicion.variable}</span>
              <span className={css.horaOriginal} data-hora-original={e.medicion.fechaMedicion}>
                {t('medido a las {h}', { h: horaLegible(e.medicion.fechaMedicion) })}
              </span>
              <span>{t('en cola desde las {h}', { h: horaLegible(e.encoladoEn) })}</span>
              <span>{t('{n} intento(s)', { n: e.intentos })}</span>
            </li>
          ))}
          {cola.length === 0 && sincronizados.length === 0 && (
            <li className={css.colaItem}>{t('la cola está vacía')}</li>
          )}
          {sincronizados.map((s) => (
            <li key={s.hora} className={css.colaItem} data-sincronizado="true">
              <Glifo estado="normal" tamano={10} decorativo />
              <span className={css.horaOriginal} data-hora-original={s.hora}>
                {t('hora original conservada: {h}', { h: horaLegible(s.hora) })}
              </span>
              <span>{t('enviado a las {h}', { h: horaLegible(s.enviado) })}</span>
            </li>
          ))}
        </ul>
      </RegionDato>
      {ultima && (
        <p className={css.meta}>
          {t('última sincronización')}: {fechaLegible(ultima)} {horaLegible(ultima)}
        </p>
      )}
    </Tarjeta>
  );
}

/* ------------------------------------------------------------------ */
/* RF-EST-005 · sin permiso, con ruta de solicitud                     */
/* ------------------------------------------------------------------ */

function DemostracionSinPermiso() {
  return (
    <Tarjeta
      titulo={t('Bloqueo declarado')}
      subtitulo={t(
        'Un dominio bloqueado se declara. Esconder la sección dejaría al profesional sin saber que el dominio existe, que es exactamente lo que el cortafuegos de confidencialidad prohíbe.',
      )}
      nivelTitulo={2}
      dominio="P"
    >
      <div className={css.contextos}>
        <div className={css.contexto}>
          <h4 className={css.contextoTitulo}>{t('bloqueo por consentimiento')}</h4>
          <RegionDato
            estado="sin_permiso"
            titulo={t('Panel analítico')}
            motivo={t('el titular no ha concedido acceso a valoración clínica para tu rol.')}
            rutaSolicitud="/consent?dominio=K&rol=entrenador&nivel=crudo"
          />
        </div>
        <div className={css.contexto}>
          <h4 className={css.contextoTitulo}>{t('bloqueo estructural')}</h4>
          <RegionDato
            estado="sin_permiso"
            titulo={t('Puntuaciones psicológicas')}
            bloqueoEstructural
            motivo={t(
              'el dato psicológico crudo no es concedible a entrenador ni a dirección técnica. El máximo alcanzable es el derivado consentido.',
            )}
            rutaSolicitud="/consent?dominio=P&rol=entrenador&nivel=derivado"
          />
        </div>
      </div>
      <p className={css.comportamiento}>
        {t('lo máximo que este rol puede llegar a ver es el derivado consentido')}:{' '}
        <Pastilla estado="normal">{t('psi.derivado.verde')}</Pastilla>{' '}
        <Pastilla estado="atencion">{t('psi.derivado.ambar')}</Pastilla>{' '}
        <Pastilla estado="riesgo">{t('psi.derivado.rojo')}</Pastilla>
      </p>
    </Tarjeta>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaEstados() {
  const densidad = usePreferencias((s) => s.densidad);
  const tema = usePreferencias((s) => s.tema);
  const setDensidad = usePreferencias((s) => s.setDensidad);
  const setTema = usePreferencias((s) => s.setTema);
  const [movimientoReducido, setMovimientoReducido] = useState(false);

  return (
    <div
      className={css.pagina}
      data-movimiento-reducido={movimientoReducido ? 'true' : 'false'}
      style={movimientoReducido ? ({ '--dur-rapida': '0ms', '--dur-normal': '0ms' } as React.CSSProperties) : undefined}
    >
      <EncabezadoSeccion
        titulo={t('Estados del dato')}
        descripcion={t(
          'Pantalla de referencia del sistema. Los diez estados, cada uno en tres contextos, renderizados con el componente real del kernel. Esta pantalla es el contrato vivo: si aquí se ve así, en toda la plataforma se ve así.',
        )}
        acciones={<ChipEvidencia chip={{ etiqueta: t('contrato del kernel'), ruta: '/kernel-demo' }} />}
      />

      {/* RF-EST-007 · los conmutadores actúan sobre TODOS los ejemplos a la vez */}
      <div className={css.controles} role="group" aria-label={t('Ajustes de presentación')}>
        <Segmentado<'comoda' | 'compacta'>
          etiquetaGrupo={t('Densidad')}
          valor={densidad}
          onCambio={setDensidad}
          opciones={[
            { valor: 'comoda', etiqueta: t('densidad cómoda') },
            { valor: 'compacta', etiqueta: t('densidad compacta') },
          ]}
        />
        <Segmentado<'claro' | 'oscuro'>
          etiquetaGrupo={t('Tema')}
          valor={tema}
          onCambio={setTema}
          opciones={[
            { valor: 'claro', etiqueta: t('modo claro') },
            { valor: 'oscuro', etiqueta: t('modo oscuro') },
          ]}
        />
        <Interruptor
          etiqueta={t('movimiento reducido')}
          activo={movimientoReducido}
          onCambio={setMovimientoReducido}
          descripcion={t('ninguna animación retrasa la lectura de un dato clínico')}
        />
      </div>

      <ComparacionCanonica />

      <section className={css.pagina} aria-label={t('Los diez estados')}>
        <h2 className={css.nombreEstado}>{t('Los diez estados, en tres contextos')}</h2>
        {CATALOGO.map((e) => (
          <Ficha key={e.estado} entrada={e} />
        ))}
      </section>

      <DemostracionSinPermiso />
      <DemostracionCola />

      <Tarjeta
        titulo={t('Delta seguro en los dos casos que importan')}
        subtitulo={t(
          'La comparación es donde más fácil resulta afirmar un cambio que no existe. Estos dos patrones lo impiden.',
        )}
        nivelTitulo={2}
      >
        <div className={css.contextos}>
          <div className={css.contexto}>
            <h4 className={css.contextoTitulo}>{t('por debajo del ETM')}</h4>
            <DeltaSeguro antes={medicion(HOY_DEMO, 46)} despues={medicion(HOY_DEMO, 47)} />
          </div>
          <div className={css.contexto}>
            <h4 className={css.contextoTitulo}>{t('métodos distintos')}</h4>
            <DeltaSeguro
              antes={medicion(HOY_DEMO, 42.8, { variable: 'ffm', unidad: 'kg', metodo: METODOS.dxa })}
              despues={medicion(HOY_DEMO, 43.7, { variable: 'ffm', unidad: 'kg', metodo: METODOS.bia })}
            />
          </div>
        </div>
      </Tarjeta>
    </div>
  );
}

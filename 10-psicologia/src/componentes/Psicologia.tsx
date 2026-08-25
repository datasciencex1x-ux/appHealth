import { useEffect, useMemo, useState } from 'react';
import {
  Boton,
  Campo,
  CampoTexto,
  Detalle,
  Dialogo,
  EjeTiempo,
  EjeValor,
  EncabezadoSeccion,
  Glifo,
  Grafico,
  ListaDatos,
  MarcaTramada,
  METODOS,
  Pastilla,
  Pestanas,
  Pila,
  RegionDato,
  SerieLinea,
  Tarjeta,
  construirSerie,
  descargarCsv,
  fechaLegible,
  huecos,
  registrarAuditoria,
  soloDia,
  t,
  useCursorTemporal,
  usePermisos,
  useSujeto,
  type Medicion,
} from '@ah/kernel';
import { repositorioPsicologia } from '../datos';
import {
  detectarRiesgo,
  etiquetaCorte,
  visibilidadDe,
  type ConsentimientoDerivado,
  type SalidaDerivada,
} from '../dominio';
import type {
  ContextoCarrera,
  HabilidadPsicologica,
  Instrumento,
  Intervencion,
  NotaSesion,
  Resultado,
  ViaRiesgo,
} from '../tipos';
import { ViaDeRiesgo } from './ViaDeRiesgo';
import css from './Psicologia.module.css';

/**
 * Bloque 10 · Psicologia y salud mental.
 *
 * Tono sobrio por construccion: sin emojis, sin rachas, sin insignias y sin
 * felicitaciones. Sentirse bien no se premia. Las series de animo no llevan
 * lenguaje de rendimiento: no hay objetivo, ni record, ni mejor semana.
 *
 * ANTI-REQUISITOS respetados: ninguna puntuacion psicologica aparece en un
 * grafico compartido con carga o composicion, y ningun resultado numerico se
 * muestra antes de resolver la via de riesgo.
 */

type Area = 'cribado' | 'diario' | 'habilidades' | 'intervencion' | 'carrera' | 'mis_datos';

const AREAS: { id: Area; etiqueta: string }[] = [
  { id: 'cribado', etiqueta: 'Cribado' },
  { id: 'diario', etiqueta: 'Registro diario' },
  { id: 'habilidades', etiqueta: 'Habilidades' },
  { id: 'intervencion', etiqueta: 'Intervención' },
  { id: 'carrera', etiqueta: 'Contexto de carrera' },
  { id: 'mis_datos', etiqueta: 'Mis datos' },
];

/* ------------------------------------------------------------------ */

export function RecordatorioVisibilidad({ consentimiento }: { consentimiento: ConsentimientoDerivado }) {
  return (
    <div className={css.visibilidad} role="note" data-componente="recordatorio-visibilidad">
      <span className={css.tituloVisibilidad}>
        <Glifo dominio="P" tamano={12} decorativo /> {t('psi.visibilidad')}
      </span>
      {visibilidadDe(consentimiento).map((l) => (
        <span className={css.lineaVisibilidad} key={l.rol}>
          <span className={css.rolVisibilidad}>
            <Glifo estado={l.puede ? 'normal' : 'no_medido'} tamano={9} decorativo /> {l.rol}
          </span>
          <span>{l.que}</span>
        </span>
      ))}
      <span className={css.metaNota}>
        {t(
          'Este recordatorio aparece cada vez que registras algo, no solo la primera. Puedes cambiar los permisos en un clic desde consentimiento.',
        )}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaPsicologia() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const { rolActivo, nivel } = usePermisos();
  const resolucion = nivel('P');

  const [area, setArea] = useState<Area>('cribado');
  const [instrumentos, setInstrumentos] = useState<Instrumento[]>([]);
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [notas, setNotas] = useState<NotaSesion[]>([]);
  const [habilidades, setHabilidades] = useState<HabilidadPsicologica[]>([]);
  const [intervenciones, setIntervenciones] = useState<Intervencion[]>([]);
  const [carrera, setCarrera] = useState<ContextoCarrera | null>(null);
  const [via, setVia] = useState<ViaRiesgo | null>(null);
  const [viaRegistrada, setViaRegistrada] = useState<ViaRiesgo | null>(null);
  const [derivado, setDerivado] = useState<SalidaDerivada | null>(null);
  const [diario, setDiario] = useState<{ fecha: string; animo: number | null; energia: number | null }[]>([]);
  const [cargando, setCargando] = useState(true);
  const [animo, setAnimo] = useState('4');
  const [energia, setEnergia] = useState('4');
  const [notaDiario, setNotaDiario] = useState('');
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const puedeVerCrudo = resolucion.nivel === 'crudo';

  useEffect(() => {
    if (!sujetoId) return;
    setCargando(true);
    void Promise.all([
      repositorioPsicologia.instrumentos(),
      repositorioPsicologia.viaRiesgoAbierta(sujetoId),
      repositorioPsicologia.viaRegistrada(sujetoId),
      repositorioPsicologia.derivado(sujetoId, resolucion.nivel !== 'ninguno', fecha),
      puedeVerCrudo ? repositorioPsicologia.resultados(sujetoId) : Promise.resolve([]),
      puedeVerCrudo ? repositorioPsicologia.notas(sujetoId) : Promise.resolve([]),
      puedeVerCrudo ? repositorioPsicologia.habilidades(sujetoId) : Promise.resolve([]),
      puedeVerCrudo ? repositorioPsicologia.intervenciones(sujetoId) : Promise.resolve([]),
      puedeVerCrudo ? repositorioPsicologia.carrera(sujetoId) : Promise.resolve(null),
      puedeVerCrudo
        ? repositorioPsicologia.diario(sujetoId, rango[0], rango[1])
        : Promise.resolve([]),
    ]).then(([ins, v, vr, der, res, not, hab, inter, car, dia]) => {
      setInstrumentos(ins);
      setVia(v);
      setViaRegistrada(vr);
      setDerivado(der);
      setResultados(res);
      setNotas(not);
      setHabilidades(hab);
      setIntervenciones(inter);
      setCarrera(car);
      setDiario(dia);
      setCargando(false);
    });
  }, [sujetoId, rango, puedeVerCrudo, resolucion.nivel, fecha]);

  const consentimiento: ConsentimientoDerivado = useMemo(
    () => ({ concedido: resolucion.nivel !== 'ninguno', vigenteHasta: null }),
    [resolucion.nivel],
  );

  const deteccion = useMemo(() => detectarRiesgo(resultados, instrumentos), [resultados, instrumentos]);

  /* ---- Bloqueo por permisos --------------------------------------- */
  if (resolucion.nivel !== 'crudo') {
    return (
      <div className={css.pagina}>
        <RegionDato
          estado="sin_permiso"
          titulo={t('Psicología y salud mental')}
          motivo={resolucion.motivo}
          bloqueoEstructural={resolucion.estructural}
          rutaSolicitud={resolucion.rutaSolicitud}
        />
        {resolucion.nivel === 'derivado' && derivado?.tipo === 'derivado' && (
          <Tarjeta titulo={t('Lo único que tu rol puede ver de este dominio')} dominio="P" nivelTitulo={2}>
            <p className={css.derivado}>
              <Pastilla
                estado={derivado.nivel === 'verde' ? 'normal' : derivado.nivel === 'ambar' ? 'atencion' : 'riesgo'}
              >
                {t(`psi.derivado.${derivado.nivel}`)}
              </Pastilla>
              <span className={css.texto}>
                {t(
                  'Este semáforo de tres niveles es el único derivado que sale del dominio psicológico, y solo mientras el titular lo consienta. No hay ítems, ni puntuaciones, ni notas de sesión detrás de este chip que tu rol pueda abrir.',
                )}
              </span>
            </p>
          </Tarjeta>
        )}
      </div>
    );
  }

  if (cargando) return <RegionDato estado="cargando" titulo={t('Psicología y salud mental')} filas={5} />;

  /* ---- RF-PSI-002 · la vía de riesgo va ANTES que cualquier cifra --- */
  // La puerta la abre y la cierra una PERSONA: se consulta la vía registrada,
  // no la deteccion, para que un cribado ya atendido no vuelva a bloquear.
  const viaSinEscalar = deteccion.hayRiesgo && viaRegistrada === null;
  if (via !== null || viaSinEscalar) {
    if (via === null) {
      return (
        <RegionDato
          estado="error"
          titulo={t('Vía de riesgo')}
          motivo={t(
            'el cribado detectó una respuesta que activa la vía de riesgo, pero no consta el escalado a una profesional responsable.',
          )}
          remedio={t('avisa de inmediato a la psicóloga responsable del centro por vía telefónica.')}
        />
      );
    }
    return (
      <ViaDeRiesgo
        via={via}
        sujetoId={sujetoId ?? ''}
        actorId={`usuario-${rolActivo}`}
        hoy={fecha}
        onResolver={(nota) => {
          void repositorioPsicologia.resolverVia(via.id, `usuario-${rolActivo}`, fecha, nota).then(() => {
            registrarAuditoria({
              titularId: sujetoId ?? '',
              actorId: `usuario-${rolActivo}`,
              actorRol: rolActivo,
              tipo: 'escalado',
              dominio: 'P',
              detalle: t('cierre registrado de la vía de riesgo: {n}', { n: nota }),
              fecha,
            });
            setVia(null);
            void repositorioPsicologia.viaRegistrada(sujetoId ?? '').then(setViaRegistrada);
          });
        }}
      />
    );
  }

  /* ---- Serie de ánimo: SOLO psicología, nunca junto a carga --------- */
  const serieAnimo = (() => {
    const mediciones: Medicion[] = diario
      .filter((d) => d.animo !== null)
      .map((d) => ({
        id: `animo-${d.fecha}`,
        sujetoId: sujetoId ?? '',
        dominio: 'P' as const,
        variable: 'animo',
        valor: d.animo,
        unidad: 'puntos',
        metodo: METODOS.cuestionario,
        origen: 'manual' as const,
        confianza: 'alta' as const,
        autorId: sujetoId ?? '',
        fechaMedicion: `${d.fecha}T09:00:00Z`,
        fechaRegistro: `${d.fecha}T09:00:00Z`,
        versionEsquema: '1.0.0',
      }));
    if (mediciones.length === 0) return null;
    return construirSerie(mediciones, {
      fechas: diario.map((d) => d.fecha),
      pregunta: t('¿Cómo ha declarado el titular su estado de ánimo en esta ventana?'),
    }).serie;
  })();

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Psicología y salud mental')}
        descripcion={t(
          'Cribado con instrumentos validados, registro diario, habilidades y contexto de carrera. Los datos de este dominio no salen de aquí salvo como semáforo de tres niveles, y solo si el titular lo consiente.',
        )}
      />

      <RecordatorioVisibilidad consentimiento={consentimiento} />

      {mensaje && (
        <p className={css.texto} role="status">
          {mensaje}
        </p>
      )}

      <Pestanas<Area>
        pestanas={AREAS.map((a) => ({ id: a.id, etiqueta: t(a.etiqueta), dominio: 'P' as const }))}
        activa={area}
        onCambio={setArea}
        etiquetaGrupo={t('Áreas de psicología')}
      >
        {/* ---------------- Cribado ---------------- */}
        {area === 'cribado' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Resultados del cribado')}
              subtitulo={t('Cada resultado lleva su instrumento, su versión y su fecha. Un cuestionario no respondido no es un cero.')}
              dominio="P"
              nivelTitulo={3}
            >
              {instrumentos.map((instrumento) => {
                const ultimo = [...resultados]
                  .filter((r) => r.instrumentoId === instrumento.id)
                  .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
                return (
                  <div className={css.resultado} key={instrumento.id} data-instrumento={instrumento.id}>
                    <span className={css.instrumento}>
                      <span className={css.nombreInstrumento}>{instrumento.nombre}</span>
                      <span className={css.versionInstrumento}>
                        {t('versión')} {instrumento.version} · {instrumento.duracionMedia}
                        {ultimo ? ` · ${fechaLegible(ultimo.fecha)}` : ''}
                      </span>
                    </span>

                    {ultimo === undefined || ultimo.puntuacion === null ? (
                      <span className={css.noRespondido} data-estado="no_medido">
                        {/* RF-PSI-011 · un cuestionario no respondido es `no_medido`
                            tramado; nunca un cero, nunca un «normal». */}
                        <Glifo estado="no_medido" tamano={9} /> {t('no respondido')}
                      </span>
                    ) : (
                      <span className={css.puntuacion} data-dato="valor">
                        {ultimo.puntuacion}
                        <span className={css.versionInstrumento} data-dato="unidad">
                          {' '}
                          {t('de {max}', { max: instrumento.rango[1] })}
                        </span>
                      </span>
                    )}

                    <span className={css.corte}>
                      {ultimo?.puntuacion != null && etiquetaCorte(ultimo.puntuacion, instrumento)}
                      <Detalle resumen={t('puntos de corte y fuente')}>
                        <ListaDatos
                          items={instrumento.cortes.map((c) => ({
                            termino: `≥ ${c.desde}`,
                            valor: c.etiqueta,
                          }))}
                        />
                        <p className={css.metaNota}>{instrumento.fuente}</p>
                        <p className={css.texto}>{instrumento.descripcion}</p>
                      </Detalle>
                    </span>
                  </div>
                );
              })}
            </Tarjeta>

            <Tarjeta
              titulo={t('Notas de sesión')}
              subtitulo={t('Visibles solo para la persona titular y su psicóloga. Cada acceso queda en el registro de auditoría del titular.')}
              dominio="P"
              nivelTitulo={3}
            >
              {notas.length === 0 ? (
                <RegionDato estado="vacio" motivo={t('no hay notas de sesión registradas.')} />
              ) : (
                <Pila>
                  {notas.map((n) => (
                    <div className={css.nota} key={n.id} data-nota={n.id}>
                      <span className={css.metaNota}>
                        {fechaLegible(n.fecha)} · {n.autorId} · {t('visible solo para el psicólogo y el titular')}
                      </span>
                      <p>{n.texto}</p>
                    </div>
                  ))}
                </Pila>
              )}
            </Tarjeta>
          </div>
        )}

        {/* ---------------- Registro diario ---------------- */}
        {area === 'diario' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Registro de hoy')}
              subtitulo={t('Dos escalas y una nota opcional. Menos de treinta segundos.')}
              dominio="P"
              nivelTitulo={3}
            >
              <RecordatorioVisibilidad consentimiento={consentimiento} />
              <form
                className={css.formulario}
                data-componente="registro-diario"
                onSubmit={(e) => {
                  e.preventDefault();
                  void repositorioPsicologia
                    .registrarDiario(
                      sujetoId ?? '',
                      soloDia(fecha),
                      Number(animo),
                      Number(energia),
                      notaDiario.trim() || null,
                    )
                    .then(() => repositorioPsicologia.diario(sujetoId ?? '', rango[0], rango[1]))
                    .then((d) => {
                      setDiario(d);
                      setMensaje(t('Registro guardado'));
                      setNotaDiario('');
                    });
                }}
              >
                <Campo
                  etiqueta={t('Estado de ánimo')}
                  instrumento={t('escala de 1 a 7')}
                  type="number"
                  min="1"
                  max="7"
                  value={animo}
                  onChange={(e) => setAnimo(e.target.value)}
                  pista={t('1 muy bajo · 7 muy alto. No hay valor correcto.')}
                />
                <Campo
                  etiqueta={t('Energía')}
                  instrumento={t('escala de 1 a 7')}
                  type="number"
                  min="1"
                  max="7"
                  value={energia}
                  onChange={(e) => setEnergia(e.target.value)}
                />
                <CampoTexto
                  etiqueta={t('Nota, si quieres')}
                  value={notaDiario}
                  onChange={(e) => setNotaDiario(e.target.value)}
                  pista={t('opcional; la lee tu psicóloga, nadie más')}
                />
                <Boton variante="primario" type="submit">
                  {t('accion.guardar')}
                </Boton>
              </form>
            </Tarjeta>

            <Tarjeta
              titulo={t('Estado de ánimo declarado')}
              subtitulo={t('Sin objetivo, sin récord y sin comparación entre semanas. Los días sin registrar se dibujan como huecos.')}
              dominio="P"
              nivelTitulo={3}
            >
              {serieAnimo ? (
                <Grafico
                  pregunta={serieAnimo.pregunta}
                  preguntaEn="How has the data subject reported their mood over this window?"
                  unidad="puntos"
                  dominio="P"
                  metodo={METODOS.cuestionario}
                  dominioX={rango}
                  dominioY={[1, 7]}
                  alto={180}
                  tabla={{
                    columnas: [
                      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                      { clave: 'animo', titulo: t('Estado de ánimo'), tituloEn: 'Mood', numerica: true },
                      { clave: 'energia', titulo: t('Energía'), tituloEn: 'Energy', numerica: true },
                    ],
                    filas: diario.map((d) => ({ fecha: d.fecha, animo: d.animo, energia: d.energia })),
                  }}
                  notaEscala={t('escala declarada de 1 a 7, sin truncar')}
                  supuestos={[
                    t('la escala la declara la persona titular; no es una medida objetiva de nada'),
                    t('esta serie vive sola: el dominio psicológico no comparte figura con ningún otro'),
                  ]}
                  nombreArchivo="ah-animo"
                >
                  {() => (
                    <>
                      <EjeValor unidad="puntos" decimales={0} />
                      <EjeTiempo />
                      <MarcaTramada huecos={huecos(serieAnimo.puntos)} etiquetar={false} altura="banda" />
                      <SerieLinea puntos={serieAnimo.puntos} variableColor="--dom-P" forma="triangulo" radioMarca={2} />
                    </>
                  )}
                </Grafico>
              ) : (
                <RegionDato
                  estado="vacio"
                  motivo={t('no hay registros diarios en esta ventana.')}
                  accion={{ texto: t('Registrar hoy'), onClick: () => setArea('diario') }}
                />
              )}
            </Tarjeta>
          </div>
        )}

        {/* ---------------- Habilidades ---------------- */}
        {/* RF-PSI-004 · habilidades, registro diario en menos de 30 s,
            seguimiento de la intervencion y contexto de carrera. */}
        {area === 'habilidades' && (
          <Tarjeta
            titulo={t('Habilidades psicológicas')}
            subtitulo={t('Práctica registrada. No hay rachas ni insignias: practicar tres días seguidos no vale más que practicar cuando hace falta.')}
            dominio="P"
            nivelTitulo={3}
          >
            <Pila>
              {habilidades.map((h) => (
                <div className={css.habilidad} key={h.id} data-habilidad={h.id}>
                  <span className={css.nombreInstrumento}>{h.nombre}</span>
                  <span className={css.texto}>{h.descripcion}</span>
                  <span className={css.metaNota}>
                    {t('{n} prácticas registradas en el histórico', { n: h.practicas.length })}
                  </span>
                  <ListaDatos
                    items={h.practicas.slice(0, 4).map((p) => ({
                      termino: fechaLegible(p.fecha),
                      valor: `${p.minutos} min${p.nota ? ` · ${p.nota}` : ''}`,
                    }))}
                  />
                </div>
              ))}
            </Pila>
          </Tarjeta>
        )}

        {/* ---------------- Intervención ---------------- */}
        {area === 'intervencion' && (
          <Tarjeta titulo={t('Seguimiento de la intervención')} dominio="P" nivelTitulo={3}>
            {intervenciones.length === 0 ? (
              <RegionDato estado="vacio" motivo={t('no hay intervención abierta.')} />
            ) : (
              <Pila>
                {intervenciones.map((i) => (
                  <div className={css.nota} key={i.id} data-intervencion={i.id}>
                    <span className={css.nombreInstrumento}>{i.objetivo}</span>
                    <span className={css.metaNota}>
                      {fechaLegible(i.desde)} → {i.hasta ? fechaLegible(i.hasta) : t('en curso')} ·{' '}
                      {t(`fase.${i.estado === 'en_curso' ? 'en_curso' : 'completada'}`)}
                    </span>
                    <ListaDatos
                      items={i.sesiones.map((s) => ({
                        termino: fechaLegible(s.fecha),
                        valor: (
                          <span>
                            <Glifo estado={s.asistio ? 'normal' : 'no_medido'} tamano={9} />{' '}
                            {s.asistio ? s.foco : t('no realizada: {m}', { m: s.foco })}
                          </span>
                        ),
                      }))}
                    />
                  </div>
                ))}
              </Pila>
            )}
          </Tarjeta>
        )}

        {/* ---------------- Contexto de carrera ---------------- */}
        {area === 'carrera' && carrera && (
          <Tarjeta titulo={t('Contexto de carrera')} dominio="P" nivelTitulo={3}>
            <Pila>
              {carrera.hitos.map((h) => (
                <span className={css.hito} key={h.fecha}>
                  <span className={css.fechaHito}>{fechaLegible(h.fecha)}</span>
                  <Pastilla estado="esperable">{t(`hito.${h.tipo}`)}</Pastilla>
                  <span>{h.descripcion}</span>
                </span>
              ))}
            </Pila>
            <p className={css.texto}>{carrera.notas}</p>
          </Tarjeta>
        )}

        {/* ---------------- Mis datos ---------------- */}
        {/* RF-PSI-010 · vista del titular sobre sus propios datos, con
            exportacion y eliminacion ejercidas por el. */}
        {area === 'mis_datos' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Tus datos psicológicos')}
              subtitulo={t('Puedes exportarlos y puedes eliminarlos. Son tuyos.')}
              dominio="P"
              nivelTitulo={3}
            >
              <RecordatorioVisibilidad consentimiento={consentimiento} />
              <Pila>
                <Boton
                  variante="secundario"
                  onClick={() => {
                    registrarAuditoria({
                      titularId: sujetoId ?? '',
                      actorId: `usuario-${rolActivo}`,
                      actorRol: rolActivo,
                      tipo: 'exportacion',
                      dominio: 'P',
                      detalle: t('exportación de los datos psicológicos por el titular'),
                      fecha,
                    });
                    descargarCsv(
                      `ah-psicologia-${sujetoId}`,
                      [
                        { clave: 'fecha', tituloEn: 'Date' },
                        { clave: 'instrumento', tituloEn: 'Instrument' },
                        { clave: 'version', tituloEn: 'Version' },
                        { clave: 'puntuacion', tituloEn: 'Score' },
                        { clave: 'corte', tituloEn: 'Cut-off label' },
                      ],
                      resultados.map((r) => {
                        const i = instrumentos.find((x) => x.id === r.instrumentoId);
                        return {
                          fecha: r.fecha,
                          instrumento: i?.nombre ?? r.instrumentoId,
                          version: i?.version ?? '',
                          puntuacion: r.puntuacion === null ? 'not answered' : Number(r.puntuacion),
                          corte: i && r.puntuacion !== null ? etiquetaCorte(r.puntuacion, i) : 'not answered',
                        };
                      }),
                    );
                  }}
                >
                  {t('Exportar mis datos psicológicos')}
                </Boton>

                <Boton variante="peligro" onClick={() => setConfirmarEliminar(true)}>
                  {t('Eliminar mis datos psicológicos')}
                </Boton>
              </Pila>

              <p className={css.texto}>
                {t(
                  'Eliminar borra respuestas, puntuaciones, notas de sesión y registros diarios de este dominio. La constancia de que ejerciste el derecho permanece en tu registro de auditoría; el contenido, no.',
                )}
              </p>
            </Tarjeta>

            <Dialogo
              abierto={confirmarEliminar}
              onCerrar={() => setConfirmarEliminar(false)}
              titulo={t('Eliminar tus datos psicológicos')}
              acciones={
                <>
                  <Boton
                    variante="peligro"
                    onClick={() => {
                      void repositorioPsicologia.eliminarTodo(sujetoId ?? '').then(() => {
                        registrarAuditoria({
                          titularId: sujetoId ?? '',
                          actorId: `usuario-${rolActivo}`,
                          actorRol: rolActivo,
                          tipo: 'eliminacion',
                          dominio: 'P',
                          detalle: t('eliminación de los datos psicológicos a petición del titular'),
                          fecha,
                        });
                        setResultados([]);
                        setNotas([]);
                        setDiario([]);
                        setConfirmarEliminar(false);
                        setMensaje(t('Datos eliminados. La constancia del ejercicio del derecho queda en tu registro.'));
                      });
                    }}
                  >
                    {t('Sí, eliminar')}
                  </Boton>
                  <Boton variante="secundario" onClick={() => setConfirmarEliminar(false)}>
                    {t('accion.cancelar')}
                  </Boton>
                </>
              }
            >
              <p className={css.texto}>
                {t(
                  'Se eliminarán {r} resultados de cribado, {n} notas de sesión y {d} registros diarios. Esta acción no se puede deshacer.',
                  { r: resultados.length, n: notas.length, d: diario.filter((x) => x.animo !== null).length },
                )}
              </p>
            </Dialogo>
          </div>
        )}
      </Pestanas>
    </div>
  );
}

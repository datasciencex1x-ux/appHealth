import { useEffect, useMemo, useState } from 'react';
import {
  Banda,
  Boton,
  Campo,
  CampoSelector,
  Detalle,
  EncabezadoSeccion,
  EnvoltorioTabla,
  Glifo,
  ListaDatos,
  METODOS,
  Pastilla,
  Pestanas,
  Pila,
  RegionDato,
  Tabla,
  Tarjeta,
  descargarCsv,
  fechaLegible,
  horaLegible,
  instrumentoPorId,
  num,
  registrarAuditoria,
  useConexion,
  useCursorTemporal,
  usePermisos,
  useSujeto,
  t,
  type Metodo,
} from '@ah/kernel';
import { repositorioDispositivos } from '../datos';
import {
  CANALES,
  SALIDAS_CONFLICTO,
  canalesDe,
  estadoDeCanal,
  explicarIncomparabilidad,
  instrumentosOrdenados,
  sonComparables,
  validarMapeo,
  type Canal,
  type Conflicto,
  type EstadoCanal,
  type Mapeo,
} from '../dominio';
import type { AusenciaDeclarada, Sincronizacion } from '../tipos';
import css from './Dispositivos.module.css';

/**
 * Bloque 11 · Dispositivos e instrumentos.
 *
 * La pantalla existe para responder una sola pregunta: de todo lo que estos
 * aparatos entregan, ¿que puede entrar al expediente y con que garantias?
 * Un canal sin mapeo declarado no entra. Una calibracion vencida bloquea.
 * Dos fuentes en conflicto NO se promedian.
 */

type Area = 'estado' | 'mapeo' | 'conflictos' | 'metodos' | 'cola' | 'auditoria';

const AREAS: { id: Area; etiqueta: string }[] = [
  { id: 'estado', etiqueta: 'Estado de los dispositivos' },
  { id: 'mapeo', etiqueta: 'Mapeo de canales' },
  { id: 'conflictos', etiqueta: 'Conflictos entre fuentes' },
  { id: 'metodos', etiqueta: 'Comparabilidad' },
  { id: 'cola', etiqueta: 'Cola sin conexión' },
  { id: 'auditoria', etiqueta: 'Sincronizaciones' },
];

const ESTADO_SEMANTICO = {
  activo: 'normal',
  sin_mapear: 'no_medido',
  bloqueado_calibracion: 'riesgo',
  no_trazable: 'insuficiente',
} as const;

function EtiquetaCanal({ estado }: { estado: EstadoCanal }) {
  const claves = {
    activo: 'dis.canal.activo',
    sin_mapear: 'dis.canal.sin_mapear',
    bloqueado_calibracion: 'dis.canal.bloqueado',
    no_trazable: 'dis.canal.no_trazable',
  } as const;
  return (
    <Pastilla estado={ESTADO_SEMANTICO[estado.clase]}>{t(claves[estado.clase])}</Pastilla>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaDispositivos() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const { rolActivo } = usePermisos();
  const cola = useConexion((s) => s.cola);
  const enLinea = useConexion((s) => s.enLinea);
  const ultimaSincronizacion = useConexion((s) => s.ultimaSincronizacion);

  const [area, setArea] = useState<Area>('estado');
  const [mapeos, setMapeos] = useState<Mapeo[]>([]);
  const [sincronizaciones, setSincronizaciones] = useState<Sincronizacion[]>([]);
  const [conflictos, setConflictos] = useState<Conflicto[]>([]);
  const [ausencias, setAusencias] = useState<AusenciaDeclarada[]>([]);
  const [pares, setPares] = useState<{ a: Metodo; b: Metodo }[]>([]);
  const [cargando, setCargando] = useState(true);
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Mapeo | null>(null);
  const [motivoAlternativa, setMotivoAlternativa] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    setCargando(true);
    void Promise.all([
      repositorioDispositivos.mapeos(),
      repositorioDispositivos.sincronizaciones(),
      repositorioDispositivos.conflictos(sujetoId ?? ''),
      repositorioDispositivos.ausencias(sujetoId ?? ''),
      repositorioDispositivos.paresDeMetodos(),
    ]).then(([m, s, c, a, p]) => {
      setMapeos(m);
      setSincronizaciones(s);
      setConflictos(c);
      setAusencias(a);
      setPares(p);
      setCargando(false);
    });
  }, [sujetoId]);

  const mapeoDe = useMemo(
    () => (canalId: string) => mapeos.find((m) => m.canalId === canalId),
    [mapeos],
  );

  const erroresBorrador = useMemo(() => {
    if (borrador === null) return [];
    const canal = CANALES.find((c) => c.id === borrador.canalId);
    return canal ? validarMapeo(canal, borrador) : [];
  }, [borrador]);

  const ultimaDe = (instrumentoId: string): Sincronizacion | undefined =>
    sincronizaciones.find((s) => s.instrumentoId === instrumentoId);

  if (cargando) return <RegionDato estado="cargando" titulo={t('Dispositivos e instrumentos')} filas={5} />;

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Dispositivos e instrumentos')}
        descripcion={t(
          'Un canal de dispositivo no entra al expediente hasta que alguien declara a qué variable corresponde y con qué método se midió. Un número sin instrumento declarado no es un dato.',
        )}
      />

      {mensaje && (
        <Banda tono="neutro" rol="status">
          {mensaje}
        </Banda>
      )}

      <Pestanas<Area>
        pestanas={AREAS.map((a) => ({ id: a.id, etiqueta: t(a.etiqueta) }))}
        activa={area}
        onCambio={setArea}
        etiquetaGrupo={t('Áreas de dispositivos')}
      >
        {/* ---------------- RF-DIS-009 · panel por dispositivo ---------------- */}
        {area === 'estado' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Parque de instrumentos')}
              subtitulo={t(
                'Última sincronización, firmware, estado de calibración y canales. Los agregadores aparecen al final, marcados: aportan contexto y no sostienen una decisión clínica.',
              )}
              nivelTitulo={2}
            >
              <div className={css.rejillaDispositivos}>
                {instrumentosOrdenados().map((ins) => {
                  const canales = canalesDe(ins.id);
                  const ultima = ultimaDe(ins.id);
                  const vencida = ins.calibracion !== undefined && ins.calibracion.vence < fecha;
                  return (
                    <div
                      className={css.dispositivo}
                      key={ins.id}
                      data-instrumento={ins.id}
                      data-trazable={String(ins.trazable)}
                    >
                      <div className={css.cabeceraDispositivo}>
                        <span className={css.nombreDispositivo}>{ins.nombre}</span>
                        <span className={css.fabricante}>
                          {ins.fabricante} · {t(`clase.${ins.clase}`)}
                        </span>
                      </div>

                      {!ins.trazable && (
                        <Pastilla estado="insuficiente">{t('dis.no_trazable.corto')}</Pastilla>
                      )}

                      <div className={css.filaDato}>
                        <span>{t('Última sincronización')}</span>
                        <span data-campo="ultima-sincronizacion">
                          {ultima
                            ? `${fechaLegible(ultima.fecha)} · ${horaLegible(ultima.fecha)}`
                            : t('sin sincronizaciones registradas')}
                        </span>
                      </div>

                      <div className={css.filaDato}>
                        <span>{t('Firmware')}</span>
                        <span>{ins.firmware ?? t('no declarado')}</span>
                      </div>

                      <div className={css.filaDato}>
                        <span>{t('Calibración')}</span>
                        <span data-campo="calibracion" data-vencida={String(vencida)}>
                          {ins.calibracion ? (
                            <>
                              <Glifo estado={vencida ? 'riesgo' : 'normal'} tamano={9} />{' '}
                              {t('vence {f}', { f: fechaLegible(ins.calibracion.vence) })}
                            </>
                          ) : (
                            t('no aplica a este instrumento')
                          )}
                        </span>
                      </div>

                      <div className={css.canales}>
                        {canales.length === 0 ? (
                          <span className={css.metaNota}>{t('sin canales declarados.')}</span>
                        ) : (
                          canales.map((c) => {
                            const est = estadoDeCanal(c, mapeoDe(c.id), fecha);
                            return (
                              <div className={css.canal} key={c.id} data-canal={c.id} data-estado={est.clase}>
                                <span className={css.nombreCanal}>{c.nombre}</span>
                                <EtiquetaCanal estado={est} />
                                {est.clase !== 'activo' && (
                                  <span className={css.motivoCanal}>
                                    {est.motivo}
                                    {est.clase === 'bloqueado_calibracion' &&
                                      ` ${t('El bloqueo se declara también en {m}.', { m: est.moduloOrigen })}`}
                                  </span>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Tarjeta>

            {/* ---------------- RF-DIS-007 · ausencia declarada ---------------- */}
            <Tarjeta
              titulo={t('Ausencias declaradas')}
              subtitulo={t(
                'Días sin carga externa medible. No se escriben como cero: se declara que ese día el instrumento no podía medir.',
              )}
              nivelTitulo={2}
            >
              {ausencias.length === 0 ? (
                <RegionDato
                  estado="vacio"
                  motivo={t('no hay ausencias declaradas para esta persona en el histórico.')}
                />
              ) : (
                <Pila>
                  {ausencias.map((a) => (
                    <div className={css.evento} key={`${a.fecha}-${a.variable}`} data-ausencia={a.fecha}>
                      <span className={css.cabeceraEvento}>
                        <span className={css.fechaEvento}>{fechaLegible(a.fecha)}</span>
                        <Pastilla estado="no_medido">{t('estado.no_medido')}</Pastilla>
                        <span className={css.nombreCanal}>{a.variable}</span>
                      </span>
                      <span className={css.metaNota}>
                        {a.motivo} · {t('declarado por {q}', { q: a.declaradoPor })}
                      </span>
                    </div>
                  ))}
                </Pila>
              )}
            </Tarjeta>
          </div>
        )}

        {/* ---------------- RF-DIS-001 · editor de mapeo ---------------- */}
        {area === 'mapeo' && (
          <div className={css.seccion}>
            <Banda tono="aviso">
              {t(
                'Los canales sin mapear no entran al expediente. No se descartan: quedan retenidos hasta que alguien declare la correspondencia.',
              )}
            </Banda>

            <Tarjeta
              titulo={t('Correspondencia de canales')}
              subtitulo={t('Cada canal, a qué variable del expediente entra, con qué unidad y con qué método.')}
              nivelTitulo={2}
              acciones={
                <Boton
                  variante="secundario"
                  tamano="sm"
                  onClick={() =>
                    descargarCsv(
                      'ah-mapeo-canales',
                      [
                        { clave: 'canal', tituloEn: 'Channel' },
                        { clave: 'instrumento', tituloEn: 'Instrument' },
                        { clave: 'variable', tituloEn: 'Record variable' },
                        { clave: 'unidad', tituloEn: 'Unit' },
                        { clave: 'metodo', tituloEn: 'Method' },
                        { clave: 'estado', tituloEn: 'Channel state' },
                      ],
                      CANALES.map((c) => {
                        const m = mapeoDe(c.id);
                        const est = estadoDeCanal(c, m, fecha);
                        return {
                          canal: c.nombre,
                          instrumento: instrumentoPorId(c.instrumentoId)?.nombre ?? c.instrumentoId,
                          variable: m?.variable ?? 'not mapped',
                          unidad: m?.unidadDestino ?? 'not mapped',
                          metodo: m?.metodo?.nombre ?? 'not declared',
                          estado: est.clase,
                        };
                      }),
                    )
                  }
                >
                  {t('accion.exportar')}
                </Boton>
              }
            >
              <EnvoltorioTabla>
                <Tabla className={css.tablaMapeo}>
                  <caption>
                    {t('Canales de dispositivo y la variable del expediente a la que están mapeados')}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('Canal')}</th>
                      <th scope="col">{t('Instrumento')}</th>
                      <th scope="col">{t('Variable')}</th>
                      <th scope="col">{t('Unidad')}</th>
                      <th scope="col">{t('Método')}</th>
                      <th scope="col">{t('Estado')}</th>
                      <th scope="col">{t('Acción')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CANALES.map((c: Canal) => {
                      const m = mapeoDe(c.id);
                      const est = estadoDeCanal(c, m, fecha);
                      return (
                        <tr key={c.id} data-fila-canal={c.id}>
                          <th scope="row">{c.nombre}</th>
                          <td>{instrumentoPorId(c.instrumentoId)?.nombre ?? c.instrumentoId}</td>
                          <td>
                            {m?.variable ?? (
                              <span data-estado="no_medido">
                                <Glifo estado="no_medido" tamano={9} /> {t('sin declarar')}
                              </span>
                            )}
                          </td>
                          <td>{m?.unidadDestino ?? '—'}</td>
                          <td>{m?.metodo?.nombre ?? '—'}</td>
                          <td>
                            <EtiquetaCanal estado={est} />
                          </td>
                          <td>
                            <Boton
                              variante="sutil"
                              tamano="sm"
                              onClick={() => {
                                setEditando(c.id);
                                setBorrador(
                                  m ?? {
                                    canalId: c.id,
                                    variable: null,
                                    unidadDestino: null,
                                    factor: 1,
                                    metodo: null,
                                    declaradoPor: null,
                                    fecha: null,
                                  },
                                );
                              }}
                            >
                              {t('accion.editar')}
                            </Boton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Tabla>
              </EnvoltorioTabla>
            </Tarjeta>

            {editando !== null && borrador !== null && (
              <Tarjeta
                titulo={t('Declarar la correspondencia de {c}', {
                  c: CANALES.find((x) => x.id === editando)?.nombre ?? editando,
                })}
                nivelTitulo={2}
              >
                <div className={css.editorMapeo} data-componente="editor-mapeo">
                  <p className={css.texto}>
                    {CANALES.find((x) => x.id === editando)?.descripcion}{' '}
                    {t('Unidad nativa del canal: {u}.', {
                      u: CANALES.find((x) => x.id === editando)?.unidadNativa ?? '',
                    })}
                  </p>

                  <div className={css.camposMapeo}>
                    <Campo
                      etiqueta={t('Variable del expediente')}
                      // invariante-ok: R07 — controlado; cadena vacía como valor, no texto visible
                      value={borrador.variable ?? ''}
                      onChange={(e) => setBorrador({ ...borrador, variable: e.target.value || null })}
                      pista={t('nombre exacto con el que la variable vive en el expediente')}
                    />
                    <Campo
                      etiqueta={t('Unidad de destino')}
                      // invariante-ok: R07 — controlado; cadena vacía como valor, no texto visible
                      value={borrador.unidadDestino ?? ''}
                      onChange={(e) => setBorrador({ ...borrador, unidadDestino: e.target.value || null })}
                      pista={t('unidad con la que el valor entra, tras aplicar el factor')}
                    />
                    <Campo
                      etiqueta={t('Factor de conversión')}
                      type="number"
                      step="any"
                      value={String(borrador.factor)}
                      onChange={(e) => setBorrador({ ...borrador, factor: Number(e.target.value) })}
                      pista={t('multiplica la unidad nativa para obtener la de destino')}
                    />
                    <CampoSelector
                      etiqueta={t('Método')}
                      value={borrador.metodo ? `${borrador.metodo.id}|${borrador.metodo.sitio ?? ''}` : ''}
                      onChange={(e) => {
                        const encontrado = Object.values(METODOS).find(
                          (mm) => `${mm.id}|${'sitio' in mm ? mm.sitio : ''}` === e.target.value,
                        );
                        setBorrador({ ...borrador, metodo: encontrado ?? null });
                      }}
                      pista={t('sin método declarado, el valor no puede formar serie con nada')}
                    >
                      <option value="">{t('sin declarar')}</option>
                      {Object.values(METODOS).map((mm) => (
                        <option
                          key={`${mm.id}|${'sitio' in mm ? mm.sitio : ''}`}
                          value={`${mm.id}|${'sitio' in mm ? mm.sitio : ''}`}
                        >
                          {mm.nombre}
                          {'sitio' in mm && mm.sitio ? ` · ${mm.sitio}` : ''}
                        </option>
                      ))}
                    </CampoSelector>
                  </div>

                  {erroresBorrador.length > 0 && (
                    <div className={css.errores} role="alert">
                      {erroresBorrador.map((err) => (
                        <span className={css.error} key={err.campo}>
                          {err.mensaje}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className={css.acciones}>
                    <Boton
                      variante="primario"
                      disabled={erroresBorrador.length > 0}
                      onClick={() => {
                        void repositorioDispositivos
                          .guardarMapeo(borrador, `usuario-${rolActivo}`, fecha)
                          .then((ms) => {
                            setMapeos(ms);
                            setEditando(null);
                            setBorrador(null);
                            setMensaje(
                              t('Correspondencia declarada. El canal entra al expediente desde ahora.'),
                            );
                          });
                      }}
                    >
                      {t('accion.guardar')}
                    </Boton>
                    <Boton
                      variante="secundario"
                      onClick={() => {
                        setEditando(null);
                        setBorrador(null);
                      }}
                    >
                      {t('accion.cancelar')}
                    </Boton>
                  </div>
                </div>
              </Tarjeta>
            )}
          </div>
        )}

        {/* ---------------- RF-DIS-003 · conflictos ---------------- */}
        {area === 'conflictos' && (
          <div className={css.seccion}>
            <Banda tono="aviso">
              {t(
                'Dos fuentes que miden lo mismo en la misma sesión no se promedian: el promedio inventaría un valor que ningún instrumento midió.',
              )}
            </Banda>

            {conflictos.length === 0 ? (
              <RegionDato estado="vacio" motivo={t('no hay conflictos de fuente pendientes.')} />
            ) : (
              conflictos.map((c) => {
                const explicacion = explicarIncomparabilidad(c.a.metodo, c.b.metodo);
                return (
                  <Tarjeta
                    titulo={t('Conflicto en {v}', { v: c.variable })}
                    subtitulo={t('Sesión del {f}', { f: fechaLegible(c.fecha) })}
                    nivelTitulo={2}
                    key={c.id}
                  >
                    <div className={css.conflicto} data-conflicto={c.id}>
                      <div className={css.fuentes}>
                        {[c.a, c.b].map((f) => (
                          <div className={css.fuente} key={f.instrumentoId}>
                            <span className={css.nombreCanal}>
                              {instrumentoPorId(f.instrumentoId)?.nombre ?? f.instrumentoId}
                              {f.instrumentoId === c.preferidaPorProtocolo && (
                                <> · {t('preferida por protocolo')}</>
                              )}
                            </span>
                            <span className={css.valorFuente}>
                              <span data-dato="valor">{num(f.valor)}</span>{' '}
                              <span data-dato="unidad">{f.unidad}</span>
                            </span>
                            <span className={css.metaNota}>{f.metodo.nombre}</span>
                          </div>
                        ))}
                      </div>

                      {explicacion && <p className={css.texto}>{explicacion}</p>}

                      {c.resolucion === null ? (
                        <div className={css.salidas}>
                          {SALIDAS_CONFLICTO.map((s) => (
                            <div className={css.salida} key={s.tipo}>
                              <span className={css.etiquetaSalida}>{t(s.etiqueta)}</span>
                              <span className={css.metaNota}>{t(s.explicacion)}</span>
                              {s.tipo === 'alternativa' && (
                                <Campo
                                  etiqueta={t('Motivo de la desviación del protocolo')}
                                  // invariante-ok: R07 — controlado; cadena vacía como valor, no texto visible
                                  value={motivoAlternativa[c.id] ?? ''}
                                  onChange={(e) =>
                                    setMotivoAlternativa({ ...motivoAlternativa, [c.id]: e.target.value })
                                  }
                                  pista={t('queda registrado con tu nombre; sin motivo no se puede aplicar')}
                                />
                              )}
                              <Boton
                                variante="secundario"
                                tamano="sm"
                                disabled={
                                  s.tipo === 'alternativa' && (motivoAlternativa[c.id] ?? '').trim().length < 10
                                }
                                onClick={() => {
                                  const alternativa =
                                    c.a.instrumentoId === c.preferidaPorProtocolo ? c.b : c.a;
                                  const r =
                                    s.tipo === 'preferida'
                                      ? {
                                          tipo: 'preferida' as const,
                                          instrumentoId: c.preferidaPorProtocolo,
                                          por: `usuario-${rolActivo}`,
                                          fecha,
                                        }
                                      : s.tipo === 'alternativa'
                                        ? {
                                            tipo: 'alternativa' as const,
                                            instrumentoId: alternativa.instrumentoId,
                                            por: `usuario-${rolActivo}`,
                                            fecha,
                                            motivo: motivoAlternativa[c.id] ?? '',
                                          }
                                        : {
                                            tipo: 'ambas_baja_confianza' as const,
                                            por: `usuario-${rolActivo}`,
                                            fecha,
                                          };
                                  void repositorioDispositivos.resolverConflicto(c.id, r).then((cs) => {
                                    setConflictos(cs);
                                    registrarAuditoria({
                                      titularId: sujetoId ?? '',
                                      actorId: `usuario-${rolActivo}`,
                                      actorRol: rolActivo,
                                      tipo: 'resolucion_conflicto',
                                      detalle: t('conflicto de {v} resuelto como «{s}»', {
                                        v: c.variable,
                                        s: t(s.etiqueta),
                                      }),
                                      fecha,
                                    });
                                    setMensaje(t('Resolución registrada con tu nombre y la fecha.'));
                                  });
                                }}
                              >
                                {t('accion.aplicar')}
                              </Boton>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className={css.resuelto} data-resuelto={c.resolucion.tipo}>
                          {t('Resuelto el {f} por {q}: {s}', {
                            f: fechaLegible(c.resolucion.fecha),
                            q: c.resolucion.por,
                            s: t(
                              SALIDAS_CONFLICTO.find((x) => x.tipo === c.resolucion?.tipo)?.etiqueta ?? '',
                            ),
                          })}
                          {c.resolucion.tipo === 'alternativa' && ` · ${c.resolucion.motivo}`}
                        </p>
                      )}
                    </div>
                  </Tarjeta>
                );
              })
            )}
          </div>
        )}

        {/* ---------------- RF-DIS-005 · sitio como metodo ---------------- */}
        {area === 'metodos' && (
          <Tarjeta
            titulo={t('Qué series se pueden comparar entre sí')}
            subtitulo={t(
              'El sitio de medición forma parte de la identidad del método. Dos sitios distintos no son la misma serie, aunque los mida el mismo aparato.',
            )}
            nivelTitulo={2}
          >
            {pares.map((p, i) => (
              <div className={css.par} key={i} data-par={i}>
                <div className={css.metodos}>
                  <span className={css.nombreMetodo}>
                    {p.a.nombre}
                    {p.a.sitio ? ` · ${p.a.sitio}` : ''}
                  </span>
                  <Pastilla estado={sonComparables(p.a, p.b) ? 'normal' : 'insuficiente'}>
                    {t(sonComparables(p.a, p.b) ? 'dis.comparables' : 'dis.no_comparables')}
                  </Pastilla>
                  <span className={css.nombreMetodo}>
                    {p.b.nombre}
                    {p.b.sitio ? ` · ${p.b.sitio}` : ''}
                  </span>
                </div>
                <span className={css.metaNota}>
                  {explicarIncomparabilidad(p.a, p.b) ??
                    t('mismo instrumento, mismo protocolo y mismo sitio: forman una sola serie.')}
                </span>
              </div>
            ))}
          </Tarjeta>
        )}

        {/* ---------------- RF-DIS-006 · cola sin conexion ---------------- */}
        {area === 'cola' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Cola sin conexión del dispositivo')}
              subtitulo={t(
                'Lo registrado sin cobertura se envía al recuperar conexión conservando la hora original de la medición. La hora de sincronización no contamina el eje temporal.',
              )}
              nivelTitulo={2}
            >
              <ListaDatos
                items={[
                  {
                    termino: t('Conexión'),
                    valor: (
                      <Pastilla estado={enLinea ? 'normal' : 'atencion'}>
                        {t(enLinea ? 'dis.en_linea' : 'estado.sin_conexion')}
                      </Pastilla>
                    ),
                  },
                  { termino: t('Elementos en cola'), valor: String(cola.length) },
                  {
                    termino: t('Última sincronización'),
                    valor: ultimaSincronizacion
                      ? `${fechaLegible(ultimaSincronizacion)} · ${horaLegible(ultimaSincronizacion)}`
                      : t('ninguna en esta sesión'),
                  },
                ]}
              />

              {cola.length === 0 ? (
                <RegionDato estado="vacio" motivo={t('no hay mediciones pendientes de enviar.')} />
              ) : (
                <>
                  <EnvoltorioTabla>
                    <Tabla>
                      <caption>{t('Mediciones pendientes de enviar, con su hora original')}</caption>
                      <thead>
                        <tr>
                          <th scope="col">{t('Variable')}</th>
                          <th scope="col">{t('Hora de la medición')}</th>
                          <th scope="col">{t('Encolado')}</th>
                          <th scope="col">{t('Intentos')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cola.map((e) => (
                          <tr key={e.id} data-cola={e.id}>
                            <th scope="row">{e.medicion.variable}</th>
                            <td data-campo="hora-medicion">
                              {fechaLegible(e.medicion.fechaMedicion)} · {horaLegible(e.medicion.fechaMedicion)}
                            </td>
                            <td>
                              {fechaLegible(e.encoladoEn)} · {horaLegible(e.encoladoEn)}
                            </td>
                            <td>{e.intentos}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Tabla>
                  </EnvoltorioTabla>

                  <Boton
                    variante="primario"
                    disabled={!enLinea}
                    onClick={() => {
                      const ahora = `${fecha}T12:00:00Z`;
                      void useConexion
                        .getState()
                        .sincronizar(() => Promise.resolve(), ahora)
                        .then((enviados) => {
                          if (enviados.length === 0) return;
                          void repositorioDispositivos
                            .registrarSincronizacion({
                              id: `sync-${ahora}`,
                              instrumentoId: 'cuestionario-digital',
                              fecha: ahora,
                              cubreDesde: enviados[0]?.medicion.fechaMedicion ?? ahora,
                              cubreHasta:
                                enviados[enviados.length - 1]?.medicion.fechaMedicion ?? ahora,
                              registros: enviados.length,
                              resultado: 'completa',
                              detalle: t(
                                'envío manual de la cola local; se conservó la hora original de cada medición.',
                              ),
                              actorId: `usuario-${rolActivo}`,
                            })
                            .then(setSincronizaciones);
                          registrarAuditoria({
                            titularId: sujetoId ?? '',
                            actorId: `usuario-${rolActivo}`,
                            actorRol: rolActivo,
                            tipo: 'sincronizacion',
                            detalle: t('envío de {n} mediciones retenidas sin conexión', {
                              n: enviados.length,
                            }),
                            fecha,
                          });
                          setMensaje(t('Cola enviada. La hora de cada medición se conservó.'));
                        });
                    }}
                  >
                    {t('Enviar la cola ahora')}
                  </Boton>
                </>
              )}
            </Tarjeta>
          </div>
        )}

        {/* ---------------- RF-DIS-010 · auditoria de sincronizaciones ---------------- */}
        {area === 'auditoria' && (
          <Tarjeta
            titulo={t('Sincronizaciones y resoluciones')}
            subtitulo={t('Qué entregó cada aparato, qué ventana cubría y quién decidió sobre ello.')}
            nivelTitulo={2}
          >
            <Pila>
              {sincronizaciones.map((s) => (
                <div className={css.evento} key={s.id} data-sincronizacion={s.id}>
                  <span className={css.cabeceraEvento}>
                    <span className={css.fechaEvento}>
                      {fechaLegible(s.fecha)} · {horaLegible(s.fecha)}
                    </span>
                    <span className={css.nombreCanal}>
                      {instrumentoPorId(s.instrumentoId)?.nombre ?? s.instrumentoId}
                    </span>
                    <Pastilla
                      estado={
                        s.resultado === 'completa'
                          ? 'normal'
                          : s.resultado === 'parcial'
                            ? 'atencion'
                            : 'riesgo'
                      }
                    >
                      {t(`dis.sync.${s.resultado}`)}
                    </Pastilla>
                  </span>
                  <span className={css.metaNota}>
                    {t('cubre de {a} a {b} · {n} registros · {q}', {
                      a: `${fechaLegible(s.cubreDesde)} ${horaLegible(s.cubreDesde)}`,
                      b: `${fechaLegible(s.cubreHasta)} ${horaLegible(s.cubreHasta)}`,
                      n: s.registros,
                      q: s.actorId,
                    })}
                  </span>
                  <span className={css.metaNota}>{s.detalle}</span>
                </div>
              ))}
            </Pila>

            <Detalle resumen={t('resoluciones de conflicto registradas')}>
              {conflictos.filter((c) => c.resolucion !== null).length === 0 ? (
                <p className={css.metaNota}>{t('ninguna resolución registrada todavía.')}</p>
              ) : (
                <ListaDatos
                  items={conflictos
                    .filter((c) => c.resolucion !== null)
                    .map((c) => ({
                      termino: `${fechaLegible(c.resolucion?.fecha ?? c.fecha)} · ${c.variable}`,
                      valor: t('{s} · decidido por {q}', {
                        s: t(SALIDAS_CONFLICTO.find((x) => x.tipo === c.resolucion?.tipo)?.etiqueta ?? ''),
                        q: c.resolucion?.por ?? '',
                      }),
                    }))}
                />
              )}
            </Detalle>
          </Tarjeta>
        )}
      </Pestanas>
    </div>
  );
}

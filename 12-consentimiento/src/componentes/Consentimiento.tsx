import { useEffect, useMemo, useState } from 'react';
import {
  Banda,
  Boton,
  CampoSelector,
  Detalle,
  Dialogo,
  EncabezadoSeccion,
  EnvoltorioTabla,
  Glifo,
  ListaDatos,
  Pastilla,
  Pestanas,
  Pila,
  RegionDato,
  Tabla,
  Tarjeta,
  almacenPermisos,
  descargarCsv,
  fechaLegible,
  horaLegible,
  registrarAuditoria,
  sumarDias,
  t,
  useAuditoria,
  useCursorTemporal,
  usePermisos,
  useSujeto,
  type Dominio,
  type EventoAuditoria,
  type NivelAcceso,
  type PermisoRegistrado,
  type Rol,
  type TipoEventoAuditoria,
} from '@ah/kernel';
import {
  MINIMIZACION,
  PIE_PLATAFORMA,
  ROLES_CONCEDIBLES,
  TEXTOS,
  claseDeCelda,
  ejemploDe,
  nivelesDe,
  titularidadDe,
} from '../dominio';
import css from './Consentimiento.module.css';

/**
 * Bloque 12 · Consentimiento.
 *
 * La pantalla la opera el TITULAR. Cada celda de la matriz dice, con un
 * ejemplo renderizado, que vera exactamente ese rol con ese nivel. Las celdas
 * estructuralmente bloqueadas se dibujan con un patron propio: no son una
 * opcion apagada, son una combinacion que el modelo de datos no admite.
 */

type Area = 'matriz' | 'textos' | 'auditoria' | 'solicitudes' | 'minimizacion' | 'derechos';

const AREAS: { id: Area; etiqueta: string }[] = [
  { id: 'matriz', etiqueta: 'Quién ve qué' },
  { id: 'textos', etiqueta: 'Qué he consentido' },
  { id: 'auditoria', etiqueta: 'Quién ha mirado' },
  { id: 'solicitudes', etiqueta: 'Solicitudes de acceso' },
  { id: 'minimizacion', etiqueta: 'Qué se recoge y por qué' },
  { id: 'derechos', etiqueta: 'Mis derechos' },
];

const DOMINIOS_MATRIZ: Dominio[] = ['C', 'R', 'K', 'P'];

const TIPOS_EVENTO: TipoEventoAuditoria[] = [
  'consulta',
  'exportacion',
  'cambio_permiso',
  'enmienda',
  'escalado',
  'solicitud_acceso',
  'sincronizacion',
  'resolucion_conflicto',
  'eliminacion',
];

/* ------------------------------------------------------------------ */

export function PaginaConsentimiento() {
  const sujeto = useSujeto((s) => s.sujeto);
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const { rolActivo, permisos } = usePermisos();
  const eventos = useAuditoria((s) => s.eventos);
  const solicitudes = almacenPermisos((s) => s.solicitudes);

  const [area, setArea] = useState<Area>('matriz');
  const [celda, setCelda] = useState<{ dominio: Dominio; rol: Rol; nivel: NivelAcceso } | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | TipoEventoAuditoria>('todos');
  const [filtroDominio, setFiltroDominio] = useState<'todos' | Dominio>('todos');
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  /* La matriz la opera el titular. Otro rol la ve, pero no la toca. */
  const esTitular = rolActivo === 'atleta';

  useEffect(() => {
    setCelda(null);
  }, [sujetoId]);

  const nivelActual = (dominio: Dominio, rol: Rol): NivelAcceso =>
    (permisos.find((p) => p.dominio === dominio && p.rol === rol)?.nivel as NivelAcceso | undefined) ??
    'ninguno';

  const eventosDelTitular = useMemo(
    () =>
      eventos
        .filter((e) => e.titularId === sujetoId)
        .filter((e) => filtroTipo === 'todos' || e.tipo === filtroTipo)
        .filter((e) => filtroDominio === 'todos' || e.dominio === filtroDominio),
    [eventos, sujetoId, filtroTipo, filtroDominio],
  );

  const cambiarNivel = (dominio: Dominio, rol: Rol, nivel: NivelAcceso) => {
    if (nivel === 'ninguno') {
      almacenPermisos.getState().revocar(dominio, rol);
    } else {
      // El nivel llega ya validado por `nivelesDe`: una celda estructuralmente
      // bloqueada no ofrece el boton que llamaria aqui con `crudo`.
      almacenPermisos.getState().conceder({
        titularId: sujetoId ?? '',
        dominio,
        rol,
        nivel,
        concedidoEn: fecha,
        revocable: true,
        versionTexto: TEXTOS[dominio].version,
        vigenteHasta: sumarDias(fecha, TEXTOS[dominio].vigenciaMeses * 30),
      } as PermisoRegistrado);
    }
    registrarAuditoria({
      titularId: sujetoId ?? '',
      actorId: `usuario-${rolActivo}`,
      actorRol: rolActivo,
      tipo: 'cambio_permiso',
      dominio,
      detalle: t('{r} pasa a nivel «{n}» en {d}', {
        r: t(`rol.${rol}`),
        n: t(`nivel.${nivel}`),
        d: t(`dominio.${dominio}`),
      }),
      fecha,
    });
    setMensaje(
      nivel === 'ninguno'
        ? t('Acceso revocado. Tiene efecto inmediato en todas las vistas.')
        : t('Acceso actualizado. Tiene efecto inmediato en todas las vistas.'),
    );
  };

  if (!sujeto) {
    return (
      <RegionDato
        estado="vacio"
        titulo={t('Consentimiento')}
        motivo={t('selecciona una persona para ver y operar sus permisos.')}
      />
    );
  }

  const titularidad = titularidadDe(sujeto, fecha);

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Consentimiento y gobierno del dato')}
        descripcion={t(
          'Aquí decides quién ve qué de tus datos, con qué detalle y hasta cuándo. Puedes revocar cualquier acceso en un clic, y puedes ver quién ha mirado.',
        )}
      />

      {titularidad.tipo !== 'propia' && (
        <Banda tono="aviso">
          {titularidad.nota} {t('Ejerce la titularidad: {q}.', { q: titularidad.ejerce })}
        </Banda>
      )}

      {!esTitular && (
        <Banda tono="neutro">
          {t(
            'Estás viendo esta pantalla con un rol profesional. Puedes consultar el estado de los permisos y solicitar acceso, pero solo la persona titular los concede o los revoca.',
          )}
        </Banda>
      )}

      {mensaje && (
        <Banda tono="neutro" rol="status">
          {mensaje}
        </Banda>
      )}

      <Pestanas<Area>
        pestanas={AREAS.map((a) => ({ id: a.id, etiqueta: t(a.etiqueta) }))}
        activa={area}
        onCambio={setArea}
        etiquetaGrupo={t('Áreas de consentimiento')}
      >
        {/* ---------------- RF-CON-001 · matriz ---------------- */}
        {area === 'matriz' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Matriz de permisos')}
              subtitulo={t(
                'Una fila por dominio, una columna por rol. Elige el nivel de cada celda; toca una para ver un ejemplo concreto de lo que esa persona verá.',
              )}
              nivelTitulo={2}
            >
              <EnvoltorioTabla>
                <Tabla className={css.matriz}>
                  <caption>{t('Nivel de acceso concedido a cada rol en cada dominio')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('Dominio')}</th>
                      {ROLES_CONCEDIBLES.map((rol) => (
                        <th scope="col" key={rol}>
                          {t(`rol.${rol}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DOMINIOS_MATRIZ.map((dominio) => (
                      <tr key={dominio}>
                        <th scope="row">
                          <Glifo dominio={dominio} tamano={11} decorativo /> {t(`dominio.${dominio}`)}
                        </th>
                        {ROLES_CONCEDIBLES.map((rol) => {
                          const actual = nivelActual(dominio, rol);
                          const disponibles = nivelesDe(dominio, rol);
                          const bloqueada = claseDeCelda(dominio, rol, 'crudo');
                          return (
                            <td key={rol} data-celda={`${dominio}-${rol}`} data-nivel={actual}>
                              <div className={css.celda}>
                                <div className={css.opciones}>
                                  {disponibles.map((n) => (
                                    <button
                                      type="button"
                                      key={n}
                                      className={css.opcion}
                                      aria-pressed={actual === n}
                                      disabled={!esTitular}
                                      onClick={() => {
                                        cambiarNivel(dominio, rol, n);
                                        setCelda({ dominio, rol, nivel: n });
                                      }}
                                    >
                                      {t(`nivel.${n}`)}
                                    </button>
                                  ))}
                                  {bloqueada.clase === 'bloqueo_estructural' && (
                                    <span
                                      className={css.bloqueoEstructural}
                                      data-bloqueo="estructural"
                                      title={bloqueada.motivo}
                                    >
                                      <Glifo estado="riesgo" tamano={9} decorativo />{' '}
                                      {t('nivel.crudo')}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  className={css.opcion}
                                  onClick={() => setCelda({ dominio, rol, nivel: actual })}
                                >
                                  {t('¿Qué verá?')}
                                </button>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </Tabla>
              </EnvoltorioTabla>

              <div className={css.leyendaBloqueo}>
                <span className={css.bloqueoEstructural} aria-hidden="true">
                  {t('nivel.crudo')}
                </span>
                <span className={css.metaNota}>
                  {t(
                    'Este patrón no significa «desactivado por ahora»: significa que la combinación no existe en el modelo de datos. Ningún permiso puede crearla, y el compilador rechaza el código que lo intente.',
                  )}
                </span>
              </div>
            </Tarjeta>

            {/* ---------------- RF-CON-003 · ejemplo por celda ---------------- */}
            {celda && (
              <Tarjeta
                titulo={t('Qué verá {r} en {d}', {
                  r: t(`rol.${celda.rol}`),
                  d: t(`dominio.${celda.dominio}`),
                })}
                subtitulo={t('con el nivel «{n}»', { n: t(`nivel.${celda.nivel}`) })}
                dominio={celda.dominio}
                nivelTitulo={2}
              >
                <div className={css.ejemplo} data-ejemplo={`${celda.dominio}-${celda.nivel}`}>
                  <p className={css.texto}>{ejemploDe(celda.dominio, celda.nivel).alcance}</p>
                  <div className={css.muestra}>
                    <span className={css.etiquetaMuestra}>
                      {ejemploDe(celda.dominio, celda.nivel).muestra.etiqueta}
                    </span>
                    <span className={css.valorMuestra}>
                      <span data-dato="valor">{ejemploDe(celda.dominio, celda.nivel).muestra.valor}</span>
                      {ejemploDe(celda.dominio, celda.nivel).muestra.unidad && (
                        <>
                          {' '}
                          <span data-dato="unidad">
                            {ejemploDe(celda.dominio, celda.nivel).muestra.unidad}
                          </span>
                        </>
                      )}
                    </span>
                    <span className={css.metaNota}>
                      {ejemploDe(celda.dominio, celda.nivel).muestra.nota}
                    </span>
                  </div>

                  {claseDeCelda(celda.dominio, celda.rol, 'crudo').clase === 'bloqueo_estructural' && (
                    <p className={css.metaNota}>
                      {t('psi.bloqueo.estructural')}
                    </p>
                  )}

                  {/* RF-CON-004 · revocación en un clic */}
                  {esTitular && celda.nivel !== 'ninguno' && (
                    <div className={css.acciones}>
                      <Boton
                        variante="peligro"
                        onClick={() => {
                          cambiarNivel(celda.dominio, celda.rol, 'ninguno');
                          setCelda({ ...celda, nivel: 'ninguno' });
                        }}
                      >
                        {t('Revocar este acceso')}
                      </Boton>
                      <span className={css.metaNota}>
                        {t('efecto inmediato; no hay confirmaciones encadenadas ni penalización.')}
                      </span>
                    </div>
                  )}
                </div>
              </Tarjeta>
            )}
          </div>
        )}

        {/* ---------------- RF-CON-006 · textos consentidos ---------------- */}
        {area === 'textos' && (
          <div className={css.seccion}>
            {DOMINIOS_MATRIZ.map((dominio) => {
              const texto = TEXTOS[dominio];
              const concedidos = permisos.filter((p) => p.dominio === dominio);
              return (
                <Tarjeta
                  titulo={t(`dominio.${dominio}`)}
                  subtitulo={t('texto {v} · se renueva cada {m} meses', {
                    v: texto.version,
                    m: texto.vigenciaMeses,
                  })}
                  dominio={dominio}
                  nivelTitulo={2}
                  key={dominio}
                >
                  <div className={css.textoLegal} data-texto={dominio}>
                    {texto.parrafos.map((p, i) => (
                      <p className={css.parrafoLegal} key={i}>
                        {p}
                      </p>
                    ))}
                    <span className={css.versionTexto} data-version={texto.version}>
                      {t('versión del texto: {v}', { v: texto.version })}
                    </span>
                  </div>

                  {concedidos.length === 0 ? (
                    <p className={css.metaNota}>
                      {t('no has concedido acceso a este dominio a ningún rol.')}
                    </p>
                  ) : (
                    <ListaDatos
                      items={concedidos.map((p) => ({
                        termino: t(`rol.${p.rol}`),
                        valor: t('{n} · concedido el {f} · texto {v} · vigente hasta {h}', {
                          n: t(`nivel.${p.nivel}`),
                          f: fechaLegible(p.concedidoEn),
                          v: p.versionTexto ?? t('sin versión declarada'),
                          h: p.vigenteHasta ? fechaLegible(p.vigenteHasta) : t('sin caducidad declarada'),
                        }),
                      }))}
                    />
                  )}
                </Tarjeta>
              );
            })}
          </div>
        )}

        {/* ---------------- RF-CON-005 · auditoría visible al titular ---------------- */}
        {area === 'auditoria' && (
          <Tarjeta
            titulo={t('Quién ha mirado tus datos')}
            subtitulo={t(
              'Cada consulta, exportación, cambio de permiso y enmienda queda registrada. El registro solo se añade: nadie lo edita ni lo borra desde la interfaz.',
            )}
            nivelTitulo={2}
            acciones={
              <Boton
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  registrarAuditoria({
                    titularId: sujetoId ?? '',
                    actorId: `usuario-${rolActivo}`,
                    actorRol: rolActivo,
                    tipo: 'exportacion',
                    detalle: t('exportación del registro de auditoría por el titular'),
                    fecha,
                  });
                  descargarCsv(
                    `ah-auditoria-${sujetoId}`,
                    [
                      { clave: 'fecha', tituloEn: 'Date' },
                      { clave: 'tipo', tituloEn: 'Event type' },
                      { clave: 'dominio', tituloEn: 'Domain' },
                      { clave: 'actor', tituloEn: 'Actor' },
                      { clave: 'rol', tituloEn: 'Actor role' },
                      { clave: 'detalle', tituloEn: 'Detail' },
                    ],
                    eventosDelTitular.map((e: EventoAuditoria) => ({
                      fecha: e.fecha,
                      tipo: e.tipo,
                      dominio: e.dominio ?? 'not domain-specific',
                      actor: e.actorId,
                      rol: e.actorRol,
                      detalle: e.detalle,
                    })),
                  );
                }}
              >
                {t('accion.exportar')}
              </Boton>
            }
          >
            <div className={css.filtros}>
              <CampoSelector
                etiqueta={t('Tipo de acceso')}
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value as 'todos' | TipoEventoAuditoria)}
              >
                <option value="todos">{t('todos')}</option>
                {TIPOS_EVENTO.map((tipo) => (
                  <option value={tipo} key={tipo}>
                    {t(`aud.${tipo}`)}
                  </option>
                ))}
              </CampoSelector>
              <CampoSelector
                etiqueta={t('Dominio')}
                value={filtroDominio}
                onChange={(e) => setFiltroDominio(e.target.value as 'todos' | Dominio)}
              >
                <option value="todos">{t('todos')}</option>
                {DOMINIOS_MATRIZ.map((d) => (
                  <option value={d} key={d}>
                    {t(`dominio.${d}`)}
                  </option>
                ))}
              </CampoSelector>
            </div>

            {eventosDelTitular.length === 0 ? (
              <RegionDato
                estado="vacio"
                motivo={t('no hay accesos registrados con estos filtros.')}
              />
            ) : (
              <Pila>
                {eventosDelTitular.map((e) => (
                  <div className={css.evento} key={e.id} data-evento={e.id} data-tipo={e.tipo}>
                    <span className={css.cabeceraEvento}>
                      <span className={css.fechaEvento}>
                        {fechaLegible(e.fecha)}
                        {e.fecha.includes('T') ? ` · ${horaLegible(e.fecha)}` : ''}
                      </span>
                      <Pastilla estado="esperable">{t(`aud.${e.tipo}`)}</Pastilla>
                      {e.dominio && <Glifo dominio={e.dominio} tamano={9} />}
                      <span>{t(`rol.${e.actorRol}`)}</span>
                    </span>
                    <span className={css.metaNota}>{e.detalle}</span>
                  </div>
                ))}
              </Pila>
            )}
          </Tarjeta>
        )}

        {/* ---------------- RF-CON-009 · solicitudes de acceso ---------------- */}
        {area === 'solicitudes' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Solicitudes de acceso')}
              subtitulo={t(
                'Un profesional bloqueado puede pedirte acceso. Puedes rechazarla sin dar ninguna explicación, y la solicitud queda registrada igualmente.',
              )}
              nivelTitulo={2}
            >
              {solicitudes.length === 0 ? (
                <RegionDato estado="vacio" motivo={t('no hay solicitudes de acceso.')} />
              ) : (
                <Pila>
                  {solicitudes.map((s) => (
                    <div className={css.solicitud} key={s.id} data-solicitud={s.id} data-estado={s.estado}>
                      <span className={css.cabeceraEvento}>
                        <span className={css.fechaEvento}>{fechaLegible(s.fecha)}</span>
                        <Pastilla
                          estado={
                            s.estado === 'pendiente'
                              ? 'atencion'
                              : s.estado === 'concedida'
                                ? 'normal'
                                : 'no_medido'
                          }
                        >
                          {t(`sol.${s.estado}`)}
                        </Pastilla>
                      </span>
                      <span className={css.texto}>
                        {t('{r} solicita nivel «{n}» en {d}', {
                          r: t(`rol.${s.rol}`),
                          n: t(`nivel.${s.nivel}`),
                          d: t(`dominio.${s.dominio}`),
                        })}
                      </span>
                      <span className={css.metaNota}>{s.motivo}</span>
                      {esTitular && s.estado === 'pendiente' && (
                        <div className={css.acciones}>
                          <Boton
                            variante="primario"
                            tamano="sm"
                            onClick={() => {
                              almacenPermisos.getState().responderSolicitud(s.id, 'concedida');
                              cambiarNivel(s.dominio, s.rol, s.nivel);
                            }}
                          >
                            {t('Conceder')}
                          </Boton>
                          <Boton
                            variante="secundario"
                            tamano="sm"
                            onClick={() => {
                              almacenPermisos.getState().responderSolicitud(s.id, 'rechazada');
                              registrarAuditoria({
                                titularId: sujetoId ?? '',
                                actorId: `usuario-${rolActivo}`,
                                actorRol: rolActivo,
                                tipo: 'solicitud_acceso',
                                dominio: s.dominio,
                                detalle: t('solicitud rechazada por el titular'),
                                fecha,
                              });
                              setMensaje(t('Solicitud rechazada. No tienes que justificar la decisión.'));
                            }}
                          >
                            {t('Rechazar')}
                          </Boton>
                          <span className={css.metaNota}>
                            {t('rechazar no requiere motivo y no tiene consecuencias para ti.')}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </Pila>
              )}
            </Tarjeta>

            {!esTitular && (
              <Tarjeta titulo={t('Solicitar acceso a esta persona')} nivelTitulo={2}>
                <p className={css.texto}>
                  {t(
                    'Puedes pedir acceso a un dominio que tengas bloqueado. La persona titular decide, puede rechazarlo sin justificación, y tú verás el estado de tu solicitud.',
                  )}
                </p>
                <div className={css.acciones}>
                  {DOMINIOS_MATRIZ.filter((d) => nivelActual(d, rolActivo) !== 'crudo').map((d) => {
                    const posibles = nivelesDe(d, rolActivo).filter((n) => n !== 'ninguno');
                    const pedir = posibles[posibles.length - 1] ?? 'derivado';
                    return (
                      <Boton
                        variante="secundario"
                        tamano="sm"
                        key={d}
                        onClick={() => {
                          almacenPermisos.getState().solicitar({
                            titularId: sujetoId ?? '',
                            solicitanteId: `usuario-${rolActivo}`,
                            rol: rolActivo,
                            dominio: d,
                            nivel: pedir,
                            motivo: t('solicitud enviada desde la vista bloqueada de {d}', {
                              d: t(`dominio.${d}`),
                            }),
                            fecha,
                          });
                          registrarAuditoria({
                            titularId: sujetoId ?? '',
                            actorId: `usuario-${rolActivo}`,
                            actorRol: rolActivo,
                            tipo: 'solicitud_acceso',
                            dominio: d,
                            detalle: t('solicitud de nivel «{n}» enviada al titular', {
                              n: t(`nivel.${pedir}`),
                            }),
                            fecha,
                          });
                          setMensaje(t('Solicitud enviada. La decisión es de la persona titular.'));
                        }}
                      >
                        {t('Solicitar {d}', { d: t(`dominio.${d}.corto`) })}
                      </Boton>
                    );
                  })}
                </div>
              </Tarjeta>
            )}
          </div>
        )}

        {/* ---------------- RF-CON-008 · minimización ---------------- */}
        {area === 'minimizacion' && (
          <Tarjeta
            titulo={t('Qué se recoge, para qué y cuánto se conserva')}
            subtitulo={t('Un dato que no sirve a una finalidad declarada no se recoge.')}
            nivelTitulo={2}
          >
            <EnvoltorioTabla>
              <Tabla>
                <caption>{t('Datos recogidos por dominio, finalidad, conservación y base legal')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('Dominio')}</th>
                    <th scope="col">{t('Qué se recoge')}</th>
                    <th scope="col">{t('Para qué')}</th>
                    <th scope="col">{t('Cuánto se conserva')}</th>
                    <th scope="col">{t('Base legal')}</th>
                  </tr>
                </thead>
                <tbody>
                  {MINIMIZACION.map((l) => (
                    <tr key={l.dominio} data-minimizacion={l.dominio}>
                      <th scope="row">{t(`dominio.${l.dominio}`)}</th>
                      <td>{l.recoge}</td>
                      <td>{l.finalidad}</td>
                      <td>{l.conservacion}</td>
                      <td>{l.baseLegal}</td>
                    </tr>
                  ))}
                </tbody>
              </Tabla>
            </EnvoltorioTabla>
            <p className={css.pie}>{PIE_PLATAFORMA}</p>
          </Tarjeta>
        )}

        {/* ---------------- RF-CON-007 · derechos del titular ---------------- */}
        {area === 'derechos' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Tus derechos sobre estos datos')}
              subtitulo={t(
                'Puedes llevártelos y puedes pedir que se eliminen. Ejercerlos no requiere explicar por qué.',
              )}
              nivelTitulo={2}
            >
              <ListaDatos
                items={[
                  {
                    termino: t('Titularidad'),
                    valor:
                      titularidad.tipo === 'propia'
                        ? t('la ejerces tú')
                        : `${titularidad.ejerce} · ${titularidad.nota}`,
                  },
                  {
                    termino: t('Accesos concedidos ahora mismo'),
                    valor: String(permisos.length),
                  },
                  {
                    termino: t('Eventos en tu registro de auditoría'),
                    valor: String(eventos.filter((e) => e.titularId === sujetoId).length),
                  },
                ]}
              />

              <div className={css.acciones}>
                <Boton
                  variante="secundario"
                  onClick={() => {
                    registrarAuditoria({
                      titularId: sujetoId ?? '',
                      actorId: `usuario-${rolActivo}`,
                      actorRol: rolActivo,
                      tipo: 'exportacion',
                      detalle: t('exportación del alcance de permisos y consentimientos por el titular'),
                      fecha,
                    });
                    descargarCsv(
                      `ah-permisos-${sujetoId}`,
                      [
                        { clave: 'dominio', tituloEn: 'Domain' },
                        { clave: 'rol', tituloEn: 'Role' },
                        { clave: 'nivel', tituloEn: 'Access level' },
                        { clave: 'concedido', tituloEn: 'Granted on' },
                        { clave: 'version', tituloEn: 'Consent text version' },
                        { clave: 'vigente', tituloEn: 'Valid until' },
                      ],
                      permisos.map((p) => ({
                        dominio: p.dominio,
                        rol: p.rol,
                        nivel: p.nivel,
                        concedido: p.concedidoEn,
                        version: p.versionTexto ?? 'not declared',
                        vigente: p.vigenteHasta ?? 'no expiry declared',
                      })),
                    );
                  }}
                >
                  {t('Exportar mis permisos y consentimientos')}
                </Boton>

                <Boton variante="peligro" onClick={() => setConfirmarEliminar(true)}>
                  {t('Revocar todos los accesos')}
                </Boton>
              </div>

              <p className={css.texto}>
                {t(
                  'Revocar todos los accesos no borra tus datos: los deja fuera del alcance de cualquier profesional hasta que vuelvas a conceder. Para eliminar el contenido de un dominio concreto, entra en ese dominio: la eliminación se ejerce donde vive el dato.',
                )}
              </p>
              <p className={css.pie}>{PIE_PLATAFORMA}</p>
            </Tarjeta>

            <Dialogo
              abierto={confirmarEliminar}
              onCerrar={() => setConfirmarEliminar(false)}
              titulo={t('Revocar todos los accesos')}
              acciones={
                <>
                  <Boton
                    variante="peligro"
                    onClick={() => {
                      for (const p of [...permisos]) {
                        almacenPermisos.getState().revocar(p.dominio, p.rol);
                      }
                      registrarAuditoria({
                        titularId: sujetoId ?? '',
                        actorId: `usuario-${rolActivo}`,
                        actorRol: rolActivo,
                        tipo: 'cambio_permiso',
                        detalle: t('revocación total de accesos por el titular'),
                        fecha,
                      });
                      setConfirmarEliminar(false);
                      setMensaje(t('Todos los accesos quedaron revocados.'));
                    }}
                  >
                    {t('Sí, revocar todo')}
                  </Boton>
                  <Boton variante="secundario" onClick={() => setConfirmarEliminar(false)}>
                    {t('accion.cancelar')}
                  </Boton>
                </>
              }
            >
              <p className={css.texto}>
                {t(
                  'Se revocarán {n} accesos concedidos. Los profesionales dejarán de ver esos dominios de inmediato y verán declarado el motivo del bloqueo.',
                  { n: permisos.length },
                )}
              </p>
            </Dialogo>

            <Detalle resumen={t('cómo se ejerce cada derecho')}>
              <ListaDatos
                items={[
                  { termino: t('Acceso'), valor: t('esta pantalla, más la exportación de cada dominio.') },
                  { termino: t('Rectificación'), valor: t('enmienda desde el propio dato; el valor original se conserva junto al corregido.') },
                  { termino: t('Supresión'), valor: t('desde cada dominio; la constancia de que ejerciste el derecho permanece, el contenido no.') },
                  { termino: t('Portabilidad'), valor: t('exportación en CSV con encabezados en inglés, apta para otro sistema.') },
                  { termino: t('Oposición'), valor: t('revocación en un clic, sin justificación y sin consecuencias.') },
                ]}
              />
            </Detalle>
          </div>
        )}
      </Pestanas>
    </div>
  );
}

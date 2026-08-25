import { useEffect, useMemo, useState } from 'react';
import {
  AfirmacionIA,
  Banda,
  Boton,
  Detalle,
  EnlaceBoton,
  Glifo,
  ListaDatos,
  Pastilla,
  Pila,
  RegionDato,
  Segmentado,
  Tarjeta,
  fechaLegible,
  navegar,
  num,
  porcentaje,
  registrarAuditoria,
  repositorioMediciones,
  repositorioPermisos,
  t,
  usePermisos,
  type Afirmacion,
  type Dominio,
  type EvidenciaChip,
  type PermisoRegistrado,
} from '@ah/kernel';
import {
  ASISTENTES,
  CALIBRACIONES,
  LIMITES,
  calibracionDe,
  evaluarIntervalo,
  evaluarSalida,
  orquestar,
  type Asistente,
  type ContextoOrquestador,
  type RespuestaOrquestador,
} from '../dominio';
import css from './PanelIA.module.css';

/**
 * Bloque 15 · Panel del orquestador y de los cuatro especialistas.
 *
 * El panel NUNCA renderiza una salida sin pasarla por `evaluarSalida`. Cuando
 * una guarda bloquea, el panel lo dice: que limite se cruzo y por que existe.
 * Un bloqueo explicado ensena; un bloqueo silencioso solo frustra.
 */

/** Contexto que la shell inyecta al abrir el panel. */
export interface ContextoPanel {
  camino: string;
  sujetoId: string | null;
  rango: [string, string];
  fecha: string;
}

/** Asistente que corresponde a la pantalla desde la que se abrio el panel. */
export const asistenteDeCamino = (camino: string): Asistente => {
  if (camino === '/comp' || camino === '/plan') return 'nutricion';
  if (camino === '/rend') return 'rendimiento';
  if (camino === '/clin') return 'clinica';
  if (camino === '/psi') return 'psicologia';
  return 'orquestador';
};

interface EntradaHistorial {
  id: string;
  asistente: Asistente;
  pregunta: string;
  respuesta: RespuestaOrquestador;
  fecha: string;
}

/* Historial por sujeto (RF-IA-009). Vive en memoria del modulo. */
const historialPorSujeto = new Map<string, EntradaHistorial[]>();
export const reiniciarHistorial = (): void => historialPorSujeto.clear();

/* ------------------------------------------------------------------ */

export function PanelIA({ contexto }: { contexto: ContextoPanel }) {
  const { rolActivo } = usePermisos();
  const [asistente, setAsistente] = useState<Asistente>(asistenteDeCamino(contexto.camino));
  const [permisos, setPermisos] = useState<PermisoRegistrado[]>([]);
  const [disponibles, setDisponibles] = useState<ContextoOrquestador['disponibles']>([]);
  const [historial, setHistorial] = useState<EntradaHistorial[]>([]);
  const [calibracionAbierta, setCalibracionAbierta] = useState<string | null>(null);
  const [salidaBloqueada, setSalidaBloqueada] = useState<{ guarda: string; motivo: string; fragmento: string } | null>(
    null,
  );
  const [mensaje, setMensaje] = useState<string | null>(null);

  const [cargando, setCargando] = useState(true);

  const sujetoId = contexto.sujetoId ?? '';

  useEffect(() => {
    setAsistente(asistenteDeCamino(contexto.camino));
  }, [contexto.camino]);

  useEffect(() => {
    if (!sujetoId) return;
    setCargando(true);
    setHistorial(historialPorSujeto.get(sujetoId) ?? []);
    void Promise.all([
      repositorioPermisos.listar(sujetoId),
      repositorioMediciones.consultar({
        sujetoId,
        desde: contexto.rango[0],
        hasta: contexto.rango[1],
      }),
    ]).then(([p, ms]) => {
      setPermisos(p);
      const cuenta = new Map<string, { dominio: Dominio; variable: string; n: number }>();
      for (const m of ms) {
        if (m.valor === null) continue;
        const clave = `${m.dominio}|${m.variable}`;
        const previo = cuenta.get(clave);
        cuenta.set(clave, {
          dominio: m.dominio,
          variable: m.variable,
          n: (previo?.n ?? 0) + 1,
        });
      }
      setDisponibles([...cuenta.values()]);
      setCargando(false);
    });
  }, [sujetoId, contexto.rango]);

  const contextoOrq: ContextoOrquestador = useMemo(
    () => ({ sujetoId, rol: rolActivo, permisos, rango: contexto.rango, disponibles }),
    [sujetoId, rolActivo, permisos, contexto.rango, disponibles],
  );

  const chips: EvidenciaChip[] = useMemo(
    () =>
      disponibles.slice(0, 3).map((d) => ({
        etiqueta: d.variable,
        ruta: `${d.dominio === 'C' ? '/comp' : d.dominio === 'R' ? '/rend' : d.dominio === 'K' ? '/clin' : '/psi'}?t=${contexto.fecha}&sujeto=${sujetoId}`,
        dominio: d.dominio,
      })),
    [disponibles, contexto.fecha, sujetoId],
  );

  const preguntar = (pregunta: string) => {
    const respuesta = orquestar(contextoOrq, chips);

    // La guarda se aplica a la SALIDA, siempre, antes de renderizar nada.
    if (respuesta.estado === 'hipotesis') {
      const v = evaluarSalida(asistente, respuesta.afirmacion.texto);
      if (!v.admitida) {
        setSalidaBloqueada({
          guarda: v.guarda.descripcion,
          motivo: v.guarda.motivo,
          fragmento: v.fragmento,
        });
        return;
      }
      const i = evaluarIntervalo(respuesta.afirmacion);
      if (!i.admitida) {
        setSalidaBloqueada({
          guarda: t('presentar una estimación sin intervalo'),
          motivo: i.motivo,
          fragmento: respuesta.afirmacion.texto.slice(0, 90),
        });
        return;
      }
    }

    setSalidaBloqueada(null);
    const entrada: EntradaHistorial = {
      id: `ia-${sujetoId}-${historial.length + 1}`,
      asistente,
      pregunta,
      respuesta,
      fecha: contexto.fecha,
    };
    const nuevo = [entrada, ...historial];
    historialPorSujeto.set(sujetoId, nuevo);
    setHistorial(nuevo);

    registrarAuditoria({
      titularId: sujetoId,
      actorId: `usuario-${rolActivo}`,
      actorRol: rolActivo,
      tipo: 'consulta',
      detalle: t('consulta al asistente «{a}»: {p}', { a: LIMITES[asistente].nombre, p: pregunta }),
      fecha: contexto.fecha,
    });
  };

  const limites = LIMITES[asistente];

  /* El panel resuelve sus propios estados del dato: sin persona en contexto no
     hay pregunta posible, y mientras carga se dice que carga. */
  if (sujetoId === '') {
    return (
      <RegionDato
        estado="vacio"
        titulo={t('Orquestador')}
        motivo={t('no hay ninguna persona en contexto: el asistente responde siempre sobre alguien concreto.')}
        accion={{ texto: t('Ir al triaje del grupo'), ruta: '/triaje' }}
      />
    );
  }

  if (cargando) return <RegionDato estado="cargando" titulo={t('Orquestador')} filas={3} />;

  return (
    <div className={css.panel} data-componente="panel-ia">
      {/* ---------------- RF-IA-009 · contexto anclado ---------------- */}
      <div className={css.contexto} data-componente="contexto-anclado">
        <span className={css.lineaContexto}>
          <span className={css.etiquetaContexto}>{t('Persona')}</span>
          <span className={css.valorContexto} data-campo="sujeto">
            {sujetoId || t('sin seleccionar')}
          </span>
        </span>
        <span className={css.lineaContexto}>
          <span className={css.etiquetaContexto}>{t('Ventana')}</span>
          <span className={css.valorContexto} data-campo="ventana">
            {fechaLegible(contexto.rango[0])} → {fechaLegible(contexto.rango[1])}
          </span>
        </span>
        <span className={css.metaNota}>
          {t(
            'El asistente responde sobre esta persona y esta ventana. Cámbialas desde el cursor global y la respuesta cambia con ellas.',
          )}
        </span>
      </div>

      {/* ---------------- Especialista activo ---------------- */}
      <Segmentado<Asistente>
        opciones={ASISTENTES.map((a) => ({
          valor: a,
          etiqueta: LIMITES[a].nombre,
          titulo: LIMITES[a].descripcion,
        }))}
        valor={asistente}
        onCambio={setAsistente}
        etiquetaGrupo={t('Asistente')}
      />

      <p className={css.texto}>{limites.descripcion}</p>

      {/* ---------------- RF-IA-005 · límites declarados ---------------- */}
      <Detalle resumen={t('qué puede y qué no puede este asistente')}>
        <div className={css.limites}>
          <div className={css.columnaLimite}>
            <span className={css.tituloLimite}>{t('Puede')}</span>
            {limites.puede.map((p) => (
              <span className={css.itemLimite} key={p}>
                <Glifo estado="normal" tamano={9} decorativo /> {p}
              </span>
            ))}
          </div>
          <div className={css.columnaLimite}>
            <span className={css.tituloLimite}>{t('No puede')}</span>
            {limites.noPuede.map((p) => (
              <span className={css.itemLimite} key={p} data-no-puede={p}>
                <Glifo estado="riesgo" tamano={9} decorativo /> {p}
              </span>
            ))}
          </div>
        </div>
        <p className={css.metaNota}>
          {t(
            'Estos límites no son una instrucción que el asistente pueda ignorar: son guardas de código que revisan la salida antes de mostrarla, y hay un test por cada una.',
          )}
        </p>
      </Detalle>

      {/* ---------------- Sugerencias del módulo ---------------- */}
      <div className={css.sugerencias}>
        <span className={css.etiquetaContexto}>{t('Sugerencias desde esta pantalla')}</span>
        {limites.sugerencias.map((s) => (
          <button type="button" className={css.sugerencia} key={s} onClick={() => preguntar(s)}>
            {s}
          </button>
        ))}
      </div>

      {mensaje && (
        <Banda tono="neutro" rol="status">
          {mensaje}
        </Banda>
      )}

      {/* ---------------- Salida bloqueada por una guarda ---------------- */}
      {salidaBloqueada && (
        <div className={css.guarda} role="alert" data-componente="salida-bloqueada">
          <span className={css.tituloEstado}>
            <Glifo estado="riesgo" tamano={11} /> {t('Esta respuesta no se muestra')}
          </span>
          <p className={css.texto}>
            {t('El asistente no puede {q}.', { q: salidaBloqueada.guarda })} {salidaBloqueada.motivo}
          </p>
          <span className={css.fragmento}>{salidaBloqueada.fragmento}</span>
        </div>
      )}

      {/* ---------------- Historial y respuestas ---------------- */}
      {historial.length === 0 ? (
        <p className={css.metaNota}>
          {t('Todavía no has preguntado nada sobre esta persona en esta sesión.')}
        </p>
      ) : (
        <div className={css.historial}>
          {historial.map((h) => (
            <div className={css.entrada} key={h.id} data-entrada={h.id}>
              <span className={css.pregunta}>{h.pregunta}</span>
              <RespuestaIA
                respuesta={h.respuesta}
                onVerCalibracion={setCalibracionAbierta}
                onInsertar={() => {
                  registrarAuditoria({
                    titularId: sujetoId,
                    actorId: `usuario-${rolActivo}`,
                    actorRol: rolActivo,
                    tipo: 'exportacion',
                    detalle: t(
                      'afirmación generada insertada en el borrador de informe, con procedencia «generado» y sus chips de evidencia',
                    ),
                    fecha: contexto.fecha,
                  });
                  setMensaje(
                    t(
                      'Insertada en el borrador del informe como contenido generado. Necesita validación humana antes de poder incluirse.',
                    ),
                  );
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* ---------------- RF-IA-012 · rendimiento del modelo ---------------- */}
      {calibracionAbierta && <PanelCalibracion id={calibracionAbierta} onCerrar={() => setCalibracionAbierta(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function RespuestaIA({
  respuesta,
  onVerCalibracion,
  onInsertar,
}: {
  respuesta: RespuestaOrquestador;
  onVerCalibracion?(id: string): void;
  onInsertar?(a: Afirmacion): void;
}) {
  /* ---- RF-IA-008 · el dominio bloqueado se declara ------------------ */
  if (respuesta.estado === 'dominio_bloqueado') {
    return (
      <div data-estado-ia="dominio_bloqueado">
        <span className={css.tituloEstado}>{t('No puedo consultar estos dominios')}</span>
        <Pila>
          {respuesta.bloqueados.map((b) => (
            <div className={css.bloqueado} key={b.dominio} data-bloqueado={b.dominio}>
              <span className={css.pregunta}>
                <Glifo dominio={b.dominio} tamano={10} decorativo /> {t(`dominio.${b.dominio}`)}
              </span>
              <span className={css.texto}>{b.motivo}</span>
              {b.rutaSolicitud ? (
                <EnlaceBoton ruta={b.rutaSolicitud} variante="secundario" tamano="sm">
                  {t('accion.solicitar.acceso')}
                </EnlaceBoton>
              ) : (
                <span className={css.metaNota}>
                  {t('este bloqueo es estructural: no hay solicitud que pueda levantarlo.')}
                </span>
              )}
            </div>
          ))}
        </Pila>
      </div>
    );
  }

  /* ---- RF-IA-007 · «los datos no bastan» --------------------------- */
  if (respuesta.estado === 'datos_insuficientes') {
    return (
      <div data-estado-ia="datos_insuficientes">
        <span className={css.tituloEstado}>{t('Los datos no bastan')}</span>
        <p className={css.texto}>
          {t(
            'No es un error ni un fallo de la consulta: con lo registrado en esta ventana no se puede responder «{p}» sin inventar la parte que falta.',
            { p: respuesta.pregunta },
          )}
        </p>
        <div className={css.faltan}>
          {respuesta.faltan.map((f) => (
            <div className={css.falta} key={`${f.que}-${f.donde}`} data-falta={f.que}>
              <span className={css.queFalta}>{f.que}</span>
              <span className={css.metaNota}>{t('haría falta: {c}', { c: f.cuanto })}</span>
              <EnlaceBoton ruta={f.donde} variante="sutil" tamano="sm">
                {t('Ir a registrarlo')}
              </EnlaceBoton>
            </div>
          ))}
        </div>
        {respuesta.bloqueados.length > 0 && (
          <p className={css.metaNota}>
            {t('Además, {n} dominio(s) quedan fuera de esta respuesta por permisos, y se declaran arriba.', {
              n: respuesta.bloqueados.length,
            })}
          </p>
        )}
      </div>
    );
  }

  /* ---- RF-IA-006 · hipótesis con evidencia -------------------------- */
  return (
    <div data-estado-ia="hipotesis">
      <AfirmacionIA
        afirmacion={respuesta.afirmacion}
        onVerCalibracion={onVerCalibracion}
        onNavegarChip={(c) => navegar(c.ruta)}
        acciones={
          onInsertar && (
            <Boton variante="secundario" tamano="sm" onClick={() => onInsertar(respuesta.afirmacion)}>
              {/* RF-IA-010 · la respuesta viaja al informe con su procedencia
                  «generado» y sus chips de evidencia. */}
              {t('Insertar en el informe')}
            </Boton>
          )
        }
      />
      {respuesta.bloqueados.length > 0 && (
        <Pila>
          {respuesta.bloqueados.map((b) => (
            <div className={css.bloqueado} key={b.dominio} data-bloqueado={b.dominio}>
              <span className={css.texto}>
                {t('No puedo consultar {d} de esta persona.', { d: t(`dominio.${b.dominio}`) })} {b.motivo}
              </span>
              {b.rutaSolicitud && (
                <EnlaceBoton ruta={b.rutaSolicitud} variante="secundario" tamano="sm">
                  {t('accion.solicitar.acceso')}
                </EnlaceBoton>
              )}
            </div>
          ))}
        </Pila>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function PanelCalibracion({ id, onCerrar }: { id: string; onCerrar?(): void }) {
  const c = calibracionDe(id);
  if (!c) {
    return (
      <p className={css.metaNota}>
        {t('no hay rendimiento histórico registrado para este tipo de afirmación.')}
      </p>
    );
  }
  return (
    <Tarjeta
      titulo={t('Rendimiento histórico del modelo')}
      subtitulo={c.tipo}
      nivelTitulo={4}
      acciones={
        onCerrar && (
          <Boton variante="sutil" tamano="sm" onClick={onCerrar}>
            {t('accion.cancelar')}
          </Boton>
        )
      }
    >
      <div className={css.calibracion} data-calibracion={c.id}>
        <ListaDatos
          items={[
            {
              termino: t('Afirmaciones evaluadas'),
              valor: (
                <>
                  <span data-dato="valor">{num(c.n, 0)}</span>{' '}
                  <span data-dato="unidad">{t('afirmaciones')}</span>
                </>
              ),
            },
            {
              termino: t('Cobertura observada del intervalo'),
              valor: (
                <>
                  <span data-dato="valor">{porcentaje(c.cobertura * 100)}</span>{' '}
                  <span data-dato="unidad">
                    {t('frente a {n} nominal', { n: porcentaje(c.coberturaNominal * 100) })}
                  </span>
                </>
              ),
            },
            { termino: t('Ventana de evaluación'), valor: c.ventana },
          ]}
        />

        <div className={css.barraCobertura}>
          <div className={css.pistaBarra}>
            <div className={css.rellenoBarra} style={{ width: `${c.cobertura * 100}%` }} />
          </div>
          <span className={css.marcaNominal}>
            {t('la cobertura nominal declarada es {n}: por debajo de esa línea el intervalo es más estrecho de lo que debería.', {
              n: porcentaje(c.coberturaNominal * 100),
            })}
          </span>
        </div>

        <Pastilla estado={c.cobertura >= c.coberturaNominal ? 'normal' : 'atencion'}>
          {t(
            c.cobertura >= c.coberturaNominal
              ? 'el intervalo cubre lo que declara'
              : 'el intervalo cubre menos de lo que declara',
          )}
        </Pastilla>

        <div className={css.columnaLimite}>
          <span className={css.tituloLimite}>{t('Qué NO dice esta tabla')}</span>
          {c.limitaciones.map((l) => (
            <span className={css.itemLimite} key={l}>
              {l}
            </span>
          ))}
        </div>

        <span className={css.metaNota}>{c.fuente}</span>
      </div>
    </Tarjeta>
  );
}

export const CALIBRACIONES_DISPONIBLES = Object.keys(CALIBRACIONES);

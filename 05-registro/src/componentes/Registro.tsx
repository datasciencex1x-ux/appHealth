import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Boton,
  Campo,
  CampoSelector,
  ChipEvidencia,
  EncabezadoSeccion,
  Glifo,
  Pastilla,
  Pila,
  RegionAnuncio,
  RegionDato,
  Segmentado,
  Tarjeta,
  almacenConexion,
  horaLegible,
  navegar,
  registrarAuditoria,
  repositorioMediciones,
  soloDia,
  t,
  useAnuncio,
  useConexion,
  useCursorTemporal,
  useMediciones,
  usePermisos,
  useSalvaguarda,
  useSujeto,
  type Medicion,
} from '@ah/kernel';
import { RecordatorioVisibilidad } from '@ah/psicologia';
import {
  BORRADOR_VACIO,
  ESCALAS_PSICOLOGICAS,
  ESCALAS_SESION,
  ESCALA_DOLOR,
  LOCALIZACIONES,
  MOTIVOS_AUSENCIA,
  medicionesDeSesion,
  medicionesPsicologicas,
  validarSesion,
  type BorradorSesion,
  type EscalaRegistro,
} from '../dominio';
import css from './Registro.module.css';

/**
 * Bloque 05 · Registro rapido.
 *
 * Movil primero. Objetivos tactiles de 44 px que NO se encogen con la
 * densidad, entrada numerica con teclado adecuado y alto contraste para
 * usarlo a pleno sol, en pista, con una mano.
 */

type Modo = 'sesion' | 'psicologico';

function EscalaTactil({
  escala,
  valor,
  onCambio,
  error,
}: {
  escala: EscalaRegistro;
  valor: number | null;
  onCambio(v: number): void;
  error?: string;
}) {
  const opciones = useMemo(() => {
    const salida: number[] = [];
    for (let v = escala.min; v <= escala.max; v += escala.paso) salida.push(Number(v.toFixed(1)));
    return salida;
  }, [escala]);

  // Con demasiadas opciones, un campo numerico es mas rapido que una rejilla.
  if (opciones.length > 12) {
    return (
      <div data-campo={escala.clave}>
        <Campo
          etiqueta={escala.etiqueta}
          instrumento={`${escala.instrumento} · ${escala.version}`}
          type="number"
          inputMode="numeric"
          min={escala.min}
          max={escala.max}
          step={escala.paso}
          sufijo={escala.unidad}
          // invariante-ok: un campo de formulario vacio ES la representacion de «aun sin valor»; no sustituye un hueco de dato.
          value={valor ?? ''}
          onChange={(e) => onCambio(Number(e.target.value))}
          pista={escala.ayuda}
          error={error}
        />
      </div>
    );
  }

  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }} data-campo={escala.clave}>
      <legend className={css.tituloPaso}>{escala.etiqueta}</legend>
      <p className={css.instrumento}>
        {escala.instrumento} · {t('versión')} {escala.version}
      </p>
      <p className={css.ayuda}>{escala.ayuda}</p>
      <div className={css.escala} role="group" aria-label={escala.etiqueta}>
        {opciones.map((v) => (
          <button
            key={v}
            type="button"
            className={css.opcion}
            aria-pressed={valor === v}
            data-opcion={v}
            onClick={() => onCambio(v)}
          >
            {v}
          </button>
        ))}
      </div>
      {error && (
        <p className={css.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaRegistro() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const salvaguardaActiva = useSalvaguarda((s) => s.activa);
  const { rolActivo } = usePermisos();
  const enLinea = useConexion((s) => s.enLinea);
  const cola = useConexion((s) => s.cola);

  const [modo, setModo] = useState<Modo>('sesion');
  const [borrador, setBorrador] = useState<BorradorSesion>(BORRADOR_VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardado, setGuardado] = useState<{ hora: string; enCola: boolean; n: number } | null>(null);
  const [animo, setAnimo] = useState<number | null>(null);
  const [energia, setEnergia] = useState<number | null>(null);
  const [anuncio, anunciar] = useAnuncio();
  const [enmendando, setEnmendando] = useState<Medicion | null>(null);
  const [valorEnmienda, setValorEnmienda] = useState('');
  const [motivoEnmienda, setMotivoEnmienda] = useState('');
  const inicio = useRef<number>(Date.now());

  useEffect(() => {
    inicio.current = Date.now();
  }, [modo]);

  const registrosDeHoy = useMediciones({
    sujetoId,
    dominio: 'R',
    nivelRequerido: 'derivado',
  });

  const deHoy = useMemo(
    () =>
      registrosDeHoy.mediciones.filter(
        (m) => soloDia(m.fechaMedicion) === soloDia(fecha) && m.origen === 'manual',
      ),
    [registrosDeHoy.mediciones, fecha],
  );

  const horaLocal = () => {
    const d = new Date();
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  };

  const guardar = (mediciones: Medicion[]) => {
    const hora = mediciones[0]?.fechaMedicion ?? `${fecha}T00:00:00Z`;
    if (enLinea) {
      void Promise.all(mediciones.map((m) => repositorioMediciones.guardar(m))).then(() => {
        registrosDeHoy.recargar();
      });
    } else {
      // RF-REG-004 · cola local que conserva la hora ORIGINAL de la medición.
      for (const m of mediciones) almacenConexion.getState().encolar(m, new Date().toISOString());
    }
    registrarAuditoria({
      titularId: sujetoId ?? '',
      actorId: sujetoId ?? '',
      actorRol: 'atleta',
      tipo: 'consulta',
      detalle: t('registro rápido guardado por el titular'),
      fecha,
    });
    setGuardado({ hora, enCola: !enLinea, n: mediciones.length });
    anunciar(t('accion.guardado'));
  };

  if (!sujetoId) {
    return <RegionDato estado="vacio" titulo={t('Registro rápido')} motivo={t('selecciona un atleta.')} />;
  }

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Registro rápido')}
        descripcion={t('Lo de hoy, en menos de un minuto. Puedes hacerlo sin conexión.')}
      />

      <Segmentado<Modo>
        etiquetaGrupo={t('Qué vas a registrar')}
        valor={modo}
        onCambio={setModo}
        opciones={[
          { valor: 'sesion', etiqueta: t('Sesión de hoy') },
          { valor: 'psicologico', etiqueta: t('Cómo estás') },
        ]}
      />

      {!enLinea && (
        <RegionDato
          estado="sin_conexion"
          enCola={cola.length}
          motivo={t(
            'estás sin conexión. Puedes registrar igual: se guarda aquí con la hora a la que lo registras y se envía cuando vuelva la red.',
          )}
        >
          <span />
        </RegionDato>
      )}

      {/* RF-REG-008 · confirmacion en voz activa; los errores explican que pasa
          y como se arregla, junto al campo que lo causa. */}
      {guardado && (
        <div className={css.confirmacion} role="status" data-componente="confirmacion">
          <span className={css.tituloConfirmacion}>
            <Glifo estado="normal" tamano={13} decorativo /> {t('accion.guardado')}
          </span>
          <span className={css.detalleConfirmacion}>
            {guardado.enCola
              ? t(
                  'Se guardó en este dispositivo con la hora original de las {h} y se enviará al recuperar la conexión.',
                  { h: horaLegible(guardado.hora) },
                )
              : t('Quedó registrado a las {h}.', { h: horaLegible(guardado.hora) })}
          </span>
          <span className={css.cronometro}>
            {t('{n} medición(es) registradas', { n: guardado.n })}
          </span>
          <div className={css.filaAcciones}>
            <Boton variante="secundario" onClick={() => setGuardado(null)}>
              {t('Registrar otra cosa')}
            </Boton>
            <Boton variante="sutil" onClick={() => navegar('/atleta')}>
              {t('Volver a mi inicio')}
            </Boton>
          </div>
        </div>
      )}

      {!guardado && modo === 'sesion' && (
        <form
          className={css.pagina}
          /* RF-REG-001 · sRPE, duracion, bienestar, sueno y dolor con su
             localizacion. El e2e mide que se completa en menos de 60 s. */
          data-componente="formulario-sesion"
          onSubmit={(e) => {
            e.preventDefault();
            const v = validarSesion(borrador);
            setErrores(v.errores);
            if (!v.valido) {
              anunciar(t('faltan datos por completar'));
              return;
            }
            guardar(medicionesDeSesion(borrador, sujetoId, soloDia(fecha), horaLocal()));
            setBorrador(BORRADOR_VACIO);
          }}
        >
          {/* RF-REG-005 · la ausencia declarada es opción de primera clase */}
          <div className={css.ausencia} data-componente="ausencia">
            <span className={css.tituloPaso}>{t('¿Hoy no hubo carga externa medible?')}</span>
            <p className={css.ayuda}>
              {t('Márcalo aquí. Un día así no es un cero: es un día sin dato de carga, y así queda registrado.')}
            </p>
            <CampoSelector
              etiqueta={t('Motivo de la ausencia')}
              value={borrador.ausencia ?? ''}
              onChange={(e) => setBorrador({ ...borrador, ausencia: e.target.value || null })}
            >
              <option value="">{t('no, hubo sesión con carga medible')}</option>
              {MOTIVOS_AUSENCIA.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </CampoSelector>
          </div>

          {borrador.ausencia === null && (
            <>
              {ESCALAS_SESION.map((escala) => (
                <div className={css.paso} key={escala.clave}>
                  <EscalaTactil
                    escala={escala}
                    valor={borrador[escala.clave as keyof BorradorSesion] as number | null}
                    onCambio={(v) => setBorrador({ ...borrador, [escala.clave]: v })}
                    error={errores[escala.clave]}
                  />
                </div>
              ))}

              <div className={css.paso}>
                <EscalaTactil
                  escala={ESCALA_DOLOR}
                  valor={borrador.dolor}
                  onCambio={(v) => setBorrador({ ...borrador, dolor: v })}
                />
                {borrador.dolor !== null && borrador.dolor > 0 && (
                  <CampoSelector
                    etiqueta={t('¿Dónde?')}
                    value={borrador.localizacionDolor ?? ''}
                    onChange={(e) => setBorrador({ ...borrador, localizacionDolor: e.target.value || null })}
                    error={errores['localizacionDolor']}
                  >
                    <option value="">{t('elige la localización')}</option>
                    {LOCALIZACIONES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </CampoSelector>
                )}
              </div>
            </>
          )}

          {/* RF-REG-009 · con salvaguarda activa no se pide peso ni objetivo calórico */}
          {salvaguardaActiva && (
            <p className={css.ayuda} data-componente="salvaguarda-registro">
              <Glifo dominio="P" tamano={11} decorativo />{' '}
              {t(
                'Este formulario no te pide el peso ni ninguna cifra de ingesta objetivo mientras la salvaguarda esté activa.',
              )}
            </p>
          )}

          <div className={css.filaAcciones}>
            <Boton variante="primario" tamano="lg" type="submit" ancho>
              {t('accion.guardar')}
            </Boton>
          </div>
        </form>
      )}

      {!guardado && modo === 'psicologico' && (
        <form
          className={css.pagina}
          data-componente="formulario-psicologico"
          onSubmit={(e) => {
            e.preventDefault();
            if (animo === null || energia === null) {
              setErrores({ animo: t('elige un valor en las dos escalas antes de enviar.') });
              return;
            }
            guardar(medicionesPsicologicas(animo, energia, sujetoId, soloDia(fecha), horaLocal()));
            setAnimo(null);
            setEnergia(null);
          }}
        >
          {/* RF-REG-002 y RF-PSI-007 · el recordatorio va ANTES de enviar */}
          <RecordatorioVisibilidad consentimiento={{ concedido: true, vigenteHasta: null }} />

          {ESCALAS_PSICOLOGICAS.map((escala, i) => (
            <div className={css.paso} key={escala.clave}>
              <EscalaTactil
                escala={escala}
                valor={i === 0 ? animo : energia}
                onCambio={(v) => (i === 0 ? setAnimo(v) : setEnergia(v))}
                error={i === 0 ? errores['animo'] : undefined}
              />
            </div>
          ))}

          <div className={css.filaAcciones}>
            <Boton variante="primario" tamano="lg" type="submit" ancho>
              {t('accion.guardar')}
            </Boton>
          </div>
        </form>
      )}

      {/* RF-REG-006 · corrección como enmienda, con historial consultable */}
      <Tarjeta
        titulo={t('Lo que has registrado hoy')}
        subtitulo={t('Si algo está mal, corrígelo: el valor anterior no se borra, queda como historial.')}
        nivelTitulo={2}
      >
        {deHoy.length === 0 ? (
          <RegionDato estado="vacio" motivo={t('todavía no has registrado nada hoy.')} />
        ) : (
          <Pila>
            {deHoy.map((m) => (
              <div key={m.id} className={css.historial} data-registro={m.id}>
                <span>
                  <strong>{m.variable}</strong>: {m.valor === null ? t('estado.no_medido') : m.valor}{' '}
                  {m.unidad} · {horaLegible(m.fechaMedicion)}
                  {m.enmiendaDe && ` · ${t('med.enmienda')}`}
                </span>
                <span className={css.instrumento}>
                  {t('med.origen.manual')} · {m.metodo.nombre}
                  {m.metodo.version ? ` · ${m.metodo.version}` : ''}
                </span>
                <Boton
                  variante="sutil"
                  tamano="sm"
                  onClick={() => {
                    setEnmendando(m);
                    // invariante-ok: prellenado del campo; el vacio significa «sin valor previo», no cero.
                    setValorEnmienda(m.valor === null ? '' : String(m.valor));
                  }}
                >
                  {t('Corregir')}
                </Boton>
              </div>
            ))}
          </Pila>
        )}

        {enmendando && (
          <div className={css.paso} data-componente="enmienda">
            <span className={css.tituloPaso}>
              {t('Corregir «{v}»', { v: enmendando.variable })}
            </span>
            <p className={css.ayuda}>
              {enmendando.valor === null
                ? t(
                    'El registro anterior no tenía valor y seguirá consultable como tal. Esta corrección se guarda como enmienda, con su motivo.',
                  )
                : t(
                    'El valor anterior ({a} {u}) seguirá consultable. Esta corrección se guarda como enmienda, con su motivo.',
                    { a: String(enmendando.valor), u: enmendando.unidad },
                  )}
            </p>
            <Campo
              etiqueta={t('Valor correcto')}
              type="number"
              inputMode="numeric"
              value={valorEnmienda}
              onChange={(e) => setValorEnmienda(e.target.value)}
              sufijo={enmendando.unidad}
            />
            <Campo
              etiqueta={t('Motivo de la corrección')}
              value={motivoEnmienda}
              onChange={(e) => setMotivoEnmienda(e.target.value)}
              pista={t('queda en el registro; ayuda a entender el histórico')}
            />
            <div className={css.filaAcciones}>
              <Boton
                variante="acento"
                disabled={motivoEnmienda.trim().length < 4}
                onClick={() => {
                  void repositorioMediciones
                    .enmendar(enmendando.id, Number(valorEnmienda), motivoEnmienda, sujetoId)
                    .then(() => {
                      registrarAuditoria({
                        titularId: sujetoId,
                        actorId: sujetoId,
                        actorRol: rolActivo,
                        tipo: 'enmienda',
                        detalle: t('enmienda de {v}: {m}', { v: enmendando.variable, m: motivoEnmienda }),
                        fecha,
                      });
                      setEnmendando(null);
                      setMotivoEnmienda('');
                      registrosDeHoy.recargar();
                      anunciar(t('Corrección guardada como enmienda'));
                    });
                }}
              >
                {t('Guardar la corrección')}
              </Boton>
              <Boton variante="sutil" onClick={() => setEnmendando(null)}>
                {t('accion.cancelar')}
              </Boton>
            </div>
          </div>
        )}
      </Tarjeta>

      <Tarjeta titulo={t('Quién ve lo que registras')} nivelTitulo={2} tono="hundida">
        <Pila>
          <Pastilla estado="normal">{t('el dato manual nunca lo sobrescribe un dispositivo')}</Pastilla>
          <ChipEvidencia chip={{ etiqueta: t('matriz de consentimiento'), ruta: '/consent' }} />
          <ChipEvidencia chip={{ etiqueta: t('mi registro de auditoría'), ruta: '/consent?panel=auditoria' }} />
        </Pila>
      </Tarjeta>

      <RegionAnuncio mensaje={anuncio} />
    </div>
  );
}

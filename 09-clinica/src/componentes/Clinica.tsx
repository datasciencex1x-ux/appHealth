import { useEffect, useMemo, useState } from 'react';
import {
  Boton,
  ChipEvidencia,
  Detalle,
  EjeTiempo,
  EjeValor,
  EncabezadoSeccion,
  EnvoltorioTabla,
  Fila,
  Glifo,
  // RF-CLI-013 · toda serie clinica distingue medido de no medido y no conecta
  // a traves de una ausencia: `Grafico` dibuja segmentos, no una polilinea.
  Grafico,
  ListaDatos,
  MarcaTramada,
  METODOS,
  Pastilla,
  Pestanas,
  Pila,
  RegionDato,
  SerieBarras,
  SerieLinea,
  Tabla,
  Tarjeta,
  antiguedad,
  diasEntre,
  extensionConMargen,
  fechaLegible,
  huecos,
  navegar,
  num,
  registrarAuditoria,
  soloDia,
  t,
  ultimaConValor,
  useCursorTemporal,
  useMediciones,
  usePermisos,
  useSerie,
  useSujeto,
  valoresDe,
  type Medicion,
} from '@ah/kernel';
import { repositorioClinico } from '../datos';
import type {
  AnticoncepcionHormonal,
  AutorizacionUsoTerapeutico,
  Alergia,
  Escalado,
  Lesion,
  Medicamento,
  ProcesoRtp,
  ReconocimientoPreparticipacion,
  RegistroCiclo,
  Vacuna,
} from '../tipos';
import { ValorLaboratorio } from './ValorLaboratorio';
import css from './Clinica.module.css';

/**
 * Bloque 09 · Valoracion clinica.
 *
 * ANTI-REQUISITOS respetados: ninguna funcion de IA emite el apto, diagnostica
 * ni prescribe, y ningun valor de laboratorio se muestra sin la fuente de su
 * rango de referencia.
 */

type Area = 'reconocimiento' | 'analitica' | 'lesiones' | 'rtp' | 'farmacia' | 'salud_femenina';

const AREAS: { id: Area; etiqueta: string }[] = [
  { id: 'reconocimiento', etiqueta: 'Reconocimiento' },
  { id: 'analitica', etiqueta: 'Analítica' },
  { id: 'lesiones', etiqueta: 'Lesiones' },
  { id: 'rtp', etiqueta: 'Retorno al juego' },
  { id: 'farmacia', etiqueta: 'Medicación y vacunas' },
  { id: 'salud_femenina', etiqueta: 'Salud femenina' },
];

const NOMBRE_DICTAMEN: Record<string, string> = {
  apto: 'Apto',
  apto_con_condiciones: 'Apto con condiciones',
  no_apto: 'No apto',
};

const VARIABLES_LAB = ['ferritina', 'hemoglobina', 'vitamina_d', 'ck'] as const;

/* ------------------------------------------------------------------ */

function PanelEscalado({ escalado, onAcusar }: { escalado: Escalado; onAcusar(): void }) {
  return (
    <div className={css.escalado} role="alert" data-componente="escalado" data-escalado={escalado.id}>
      <span className={css.escaladoTitulo}>
        <Glifo estado="riesgo" tamano={14} decorativo /> {t('valor crítico escalado')}
      </span>
      <p className={css.nota}>
        {t(
          '{v} de {valor} {u}, por debajo del umbral crítico de {umbral} {u}. El aviso salió por {canal} a {destinatario} el {fecha}: no depende de que nadie abra la aplicación.',
          {
            v: t(`lab.${escalado.variable}`),
            valor: num(escalado.valor, 0),
            u: escalado.unidad,
            umbral: num(escalado.umbralCritico, 0),
            canal: escalado.canal,
            destinatario: `${escalado.destinatario.nombre} (${escalado.destinatario.rol})`,
            fecha: fechaLegible(escalado.enviadoEn),
          },
        )}
      </p>
      <p className={css.canal}>
        {t('fuente del umbral')}: {escalado.fuenteUmbral}
      </p>
      {escalado.acuse ? (
        <Pastilla estado="normal">
          {t('acuse recibido de {por} el {fecha}', {
            por: escalado.acuse.por,
            fecha: fechaLegible(escalado.acuse.fecha),
          })}
        </Pastilla>
      ) : (
        <Fila>
          <Pastilla estado="riesgo">{t('pendiente de acuse')}</Pastilla>
          <Boton variante="peligro" tamano="sm" onClick={onAcusar}>
            {t('Acusar recibo del escalado')}
          </Boton>
        </Fila>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaClinica() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const sujeto = useSujeto((s) => s.sujeto);
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const { rolActivo, nivel } = usePermisos();
  const [area, setArea] = useState<Area>('reconocimiento');

  const [reconocimiento, setReconocimiento] = useState<ReconocimientoPreparticipacion | null>(null);
  const [lesiones, setLesiones] = useState<Lesion[]>([]);
  const [rtp, setRtp] = useState<ProcesoRtp | null>(null);
  const [medicacion, setMedicacion] = useState<Medicamento[]>([]);
  const [alergias, setAlergias] = useState<Alergia[]>([]);
  const [vacunas, setVacunas] = useState<Vacuna[]>([]);
  const [autorizaciones, setAutorizaciones] = useState<AutorizacionUsoTerapeutico[]>([]);
  const [ciclo, setCiclo] = useState<RegistroCiclo[]>([]);
  const [anticoncepcion, setAnticoncepcion] = useState<AnticoncepcionHormonal | null>(null);
  const [escalados, setEscalados] = useState<Escalado[]>([]);

  const resolucion = nivel('K');

  useEffect(() => {
    if (!sujetoId || resolucion.nivel !== 'crudo') return;
    void repositorioClinico.reconocimiento(sujetoId).then(setReconocimiento);
    void repositorioClinico.lesiones(sujetoId).then(setLesiones);
    void repositorioClinico.rtp(sujetoId).then(setRtp);
    void repositorioClinico.medicacion(sujetoId).then(setMedicacion);
    void repositorioClinico.alergias(sujetoId).then(setAlergias);
    void repositorioClinico.vacunas(sujetoId).then(setVacunas);
    void repositorioClinico.autorizaciones(sujetoId).then(setAutorizaciones);
    void repositorioClinico.anticoncepcion(sujetoId).then(setAnticoncepcion);
    void repositorioClinico.escalados(sujetoId).then(setEscalados);
  }, [sujetoId, resolucion.nivel]);

  useEffect(() => {
    if (!sujetoId || resolucion.nivel !== 'crudo') return;
    void repositorioClinico.ciclo(sujetoId, rango[0], rango[1]).then(setCiclo);
  }, [sujetoId, rango, resolucion.nivel]);

  const analitica = useMediciones({ sujetoId, dominio: 'K' });
  const serieFerritina = useSerie({
    sujetoId,
    dominio: 'K',
    variable: 'ferritina',
    metodo: METODOS.laboratorio,
    pregunta: t('¿Cómo evoluciona la ferritina entre extracciones?'),
  });
  const cargaExterna = useMediciones({
    sujetoId,
    dominio: 'R',
    variable: 'carga_externa',
    nivelRequerido: 'derivado',
  });

  const porVariable = useMemo(() => {
    const mapa = new Map<string, Medicion[]>();
    for (const v of VARIABLES_LAB) {
      const lista = analitica.mediciones
        .filter((m) => m.variable === v && m.valor !== null)
        .sort((a, b) => a.fechaMedicion.localeCompare(b.fechaMedicion));
      mapa.set(v, lista);
    }
    return mapa;
  }, [analitica.mediciones]);

  if (resolucion.nivel !== 'crudo') {
    return (
      <RegionDato
        estado="sin_permiso"
        titulo={t('Valoración clínica')}
        motivo={resolucion.motivo}
        rutaSolicitud={resolucion.rutaSolicitud}
        bloqueoEstructural={resolucion.estructural}
      />
    );
  }
  if (analitica.estado === 'cargando' || reconocimiento === null) {
    return <RegionDato estado="cargando" titulo={t('Valoración clínica')} filas={5} />;
  }

  const diasParaCaducar = diasEntre(fecha, reconocimiento.caduca);
  const vencido = diasParaCaducar < 0;

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Valoración clínica')}
        descripcion={t(
          'Reconocimiento, analítica, lesiones, retorno al juego, farmacia y salud femenina. Cada valor lleva la fuente del rango contra el que se juzga.',
        )}
      />

      <p className={css.avisoIA} role="note" data-componente="limite-ia">
        <Glifo estado="esperable" tamano={13} decorativo />
        <span>
          {t(
            'Ninguna función automática de esta plataforma emite el dictamen de aptitud, ni diagnostica, ni prescribe. El asistente clínico resume el expediente, señala tendencias y prepara borradores; la decisión y la firma son de la persona colegiada.',
          )}
        </span>
      </p>

      {/* El escalado permanece visible tras el acuse: forma parte del registro,
          no es una notificación que se descarta. */}
      {escalados.length > 0 && (
        <Pila>
          {escalados.map((e) => (
            <PanelEscalado
              key={e.id}
              escalado={e}
              onAcusar={() => {
                void repositorioClinico
                  .registrarAcuse(e.id, `usuario-${rolActivo}`, fecha)
                  .then((actualizado) => {
                    setEscalados((prev) => prev.map((x) => (x.id === actualizado.id ? actualizado : x)));
                    registrarAuditoria({
                      titularId: sujetoId ?? '',
                      actorId: `usuario-${rolActivo}`,
                      actorRol: rolActivo,
                      tipo: 'escalado',
                      dominio: 'K',
                      detalle: t('acuse de recibo del escalado de {v}', { v: e.variable }),
                      fecha,
                      acuse: { por: `usuario-${rolActivo}`, fecha },
                    });
                  });
              }}
            />
          ))}
        </Pila>
      )}

      <Pestanas<Area>
        pestanas={AREAS.map((a) => ({ id: a.id, etiqueta: t(a.etiqueta), dominio: 'K' as const }))}
        activa={area}
        onCambio={setArea}
        etiquetaGrupo={t('Áreas de la valoración clínica')}
      >
        {/* ---------------- Reconocimiento ---------------- */}
        {area === 'reconocimiento' && (
          <div className={css.seccion}>
            {/* RF-CLI-002 · dictamen con firma, emision y caducidad; la caducidad
                es parte del dato, no una nota al pie. */}
            <div className={css.dictamen} data-dictamen={reconocimiento.dictamen} data-componente="dictamen">
              <span className={css.tituloDictamen}>
                <Glifo
                  estado={
                    reconocimiento.dictamen === 'apto'
                      ? 'normal'
                      : reconocimiento.dictamen === 'apto_con_condiciones'
                        ? 'atencion'
                        : 'riesgo'
                  }
                  tamano={16}
                />
                {t(NOMBRE_DICTAMEN[reconocimiento.dictamen] ?? '')}
              </span>
              {reconocimiento.condiciones.length > 0 && (
                <ul className={css.condiciones}>
                  {reconocimiento.condiciones.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
              <span className={css.caducidad} data-vencido={vencido ? 'true' : 'false'} data-dato="caducidad">
                {vencido
                  ? t('CADUCADO el {f} ({a})', {
                      f: fechaLegible(reconocimiento.caduca),
                      a: antiguedad(reconocimiento.caduca, fecha),
                    })
                  : t('emitido el {e} · caduca el {c} (quedan {n} días)', {
                      e: fechaLegible(reconocimiento.fecha),
                      c: fechaLegible(reconocimiento.caduca),
                      n: diasParaCaducar,
                    })}
              </span>
              <span className={css.firma}>
                {t('firmado por')} {reconocimiento.firmadoPor.nombre} ·{' '}
                {reconocimiento.firmadoPor.especialidad} · {reconocimiento.firmadoPor.colegiado}
              </span>
            </div>

            <div className={css.rejilla}>
              <Tarjeta titulo={t('Anamnesis')} dominio="K" nivelTitulo={3}>
                <ListaDatos
                  items={reconocimiento.anamnesis.map((a) => ({
                    termino: a.pregunta,
                    valor: (
                      <span>
                        {a.relevante && <Glifo estado="atencion" tamano={9} decorativo />} {a.respuesta}
                      </span>
                    ),
                  }))}
                />
              </Tarjeta>

              <Tarjeta titulo={t('Exploración')} dominio="K" nivelTitulo={3}>
                <ListaDatos
                  items={reconocimiento.exploracion.map((e) => ({
                    termino: e.hallazgo,
                    valor: (
                      <span>
                        <Glifo estado={e.normal ? 'normal' : 'atencion'} tamano={9} />{' '}
                        {e.normal ? t('sem.normal') : t('sem.atencion')}
                      </span>
                    ),
                  }))}
                />
              </Tarjeta>

              <Tarjeta
                titulo={t('Electrocardiograma')}
                subtitulo={t('Interpretado con {c}, versión {v}.', {
                  c: reconocimiento.ecg.criterios,
                  v: reconocimiento.ecg.version,
                })}
                dominio="K"
                nivelTitulo={3}
              >
                <Pila>
                  {reconocimiento.ecg.hallazgos.map((h) => (
                    <span key={h.descripcion} className={css.criterio}>
                      <Glifo
                        estado={h.categoria === 'normal' ? 'esperable' : h.categoria === 'limitrofe' ? 'atencion' : 'riesgo'}
                        tamano={10}
                      />
                      {h.descripcion}
                      <Pastilla estado={h.categoria === 'normal' ? 'esperable' : 'atencion'}>
                        {h.categoria === 'normal'
                          ? t('hallazgo esperable en el deportista')
                          : t(`sem.${h.categoria === 'limitrofe' ? 'atencion' : 'riesgo'}`)}
                      </Pastilla>
                    </span>
                  ))}
                </Pila>
                <p className={css.fuenteLab}>{reconocimiento.ecg.fuente}</p>
              </Tarjeta>

              <Tarjeta titulo={t('Ecocardiografía y espirometría')} dominio="K" nivelTitulo={3}>
                <ListaDatos
                  items={[
                    ...reconocimiento.ecocardiografia.map((e) => ({
                      termino: e.parametro,
                      valor: `${num(e.valor, 1)} ${e.unidad}`,
                    })),
                    ...reconocimiento.espirometria.map((e) => ({
                      termino: e.parametro,
                      valor: `${num(e.valor, 2)} ${e.unidad} · ${e.porcentajePredicho} % del predicho`,
                    })),
                  ]}
                />
                <p className={css.fuenteLab}>
                  {t('referencias de los parámetros de imagen')}: {reconocimiento.ecocardiografia[0]?.referencia}
                </p>
              </Tarjeta>
            </div>
          </div>
        )}

        {/* ---------------- Analítica ---------------- */}
        {area === 'analitica' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Panel analítico seriado')}
              subtitulo={t(
                'Cada valor muestra su rango de referencia con su fuente, y marca cuándo el rango procede de población deportiva.',
              )}
              dominio="K"
              nivelTitulo={3}
            >
              {VARIABLES_LAB.map((v) => {
                const lista = porVariable.get(v) ?? [];
                const actual = lista.at(-1) ?? null;
                const previa = lista.at(-2) ?? null;
                const esperable =
                  v === 'hemoglobina' && actual !== null && sujeto?.deporte === 'Ciclismo'
                    ? {
                        motivo: t(
                          'la expansión del volumen plasmático propia del entrenamiento de resistencia baja la concentración sin que exista déficit de masa de hemoglobina.',
                        ),
                      }
                    : undefined;
                return (
                  <ValorLaboratorio
                    key={v}
                    actual={actual}
                    previa={previa}
                    sexo={sujeto?.sexo}
                    esperable={esperable}
                  />
                );
              })}
            </Tarjeta>

            {serieFerritina.serie && (
              <Tarjeta titulo={t('Serie de ferritina')} dominio="K" nivelTitulo={3}>
                <Grafico
                  pregunta={serieFerritina.serie.pregunta}
                  preguntaEn="How does ferritin change between blood draws?"
                  unidad="ng/mL"
                  dominio="K"
                  metodo={METODOS.laboratorio}
                  nombreInstrumento="Roche cobas 8000"
                  dominioX={rango}
                  dominioY={extensionConMargen(valoresDe(serieFerritina.serie.puntos), 0.25, [0])}
                  alto={190}
                  tabla={{
                    columnas: [
                      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                      { clave: 'valor', titulo: t('Ferritina'), tituloEn: 'Ferritin', numerica: true },
                      { clave: 'enmienda', titulo: t('Enmienda'), tituloEn: 'Amendment' },
                    ],
                    filas: serieFerritina.serie.puntos.map((p) => ({
                      fecha: p.t,
                      valor: p.medicion?.valor ?? null,
                      enmienda: p.medicion?.enmiendaDe ? t('med.enmienda') : '',
                    })),
                  }}
                  notaEscala={t('lineal desde cero')}
                  supuestos={[
                    t('los tramos entre extracciones se dibujan tramados: no hay medición y no se interpola'),
                  ]}
                  nombreArchivo="ah-ferritina-clinica"
                >
                  {() => (
                    <>
                      <EjeValor unidad="ng/mL" />
                      <EjeTiempo />
                      <MarcaTramada huecos={huecos(serieFerritina.serie!.puntos)} />
                      <SerieLinea
                        puntos={serieFerritina.serie!.puntos}
                        variableColor="--dom-K"
                        forma="rombo"
                        radioMarca={3.4}
                      />
                    </>
                  )}
                </Grafico>
              </Tarjeta>
            )}
          </div>
        )}

        {/* ---------------- Lesiones ---------------- */}
        {area === 'lesiones' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Lesiones registradas')}
              /* RF-CLI-007 · codificacion estandar OSTRC-H2 / consenso del COI. */
              subtitulo={t('Codificadas con OSTRC-H2 y el consenso del COI: mecanismo, tejido, gravedad, días perdidos y recidiva.')}
              dominio="K"
              nivelTitulo={3}
            >
              {lesiones.length === 0 ? (
                <RegionDato estado="vacio" motivo={t('sin lesiones registradas en el expediente.')} />
              ) : (
                <Pila>
                  {lesiones.map((l) => (
                    <article
                      className={css.lesion}
                      key={l.id}
                      data-lesion={l.id}
                      data-recidiva={l.recidivaDe ? 'true' : 'false'}
                      data-activa={l.fechaAlta === null ? 'true' : 'false'}
                    >
                      <div className={css.cabeceraLesion}>
                        <span className={css.regionLesion}>
                          {l.region} · {t(`lado.${l.lado}`)}
                        </span>
                        <span className={css.codigoLesion}>
                          {l.codificacion.sistema} {l.codificacion.version} · {l.codificacion.codigo}
                        </span>
                      </div>
                      <p className={css.nota}>{l.descripcion}</p>
                      <div className={css.atributosLesion}>
                        <Pastilla estado="esperable">{t(`mecanismo.${l.mecanismo}`)}</Pastilla>
                        <Pastilla estado="esperable">{t(`tejido.${l.tejido}`)}</Pastilla>
                        <Pastilla
                          estado={l.gravedad === 'leve' ? 'normal' : l.gravedad === 'moderada' ? 'atencion' : 'riesgo'}
                        >
                          {t(`gravedad.${l.gravedad}`)}
                        </Pastilla>
                        <Pastilla estado={l.diasPerdidos === null ? 'no_medido' : 'esperable'}>
                          {l.diasPerdidos === null
                            ? t('días perdidos: aún en curso')
                            : t('{n} días perdidos', { n: l.diasPerdidos })}
                        </Pastilla>
                        {l.recidivaDe && (
                          <Pastilla estado="riesgo">{t('recidiva de una lesión previa')}</Pastilla>
                        )}
                      </div>
                      <span className={css.codigoLesion}>
                        {fechaLegible(l.fechaInicio)} →{' '}
                        {l.fechaAlta ? fechaLegible(l.fechaAlta) : t('sin alta')}
                      </span>
                      <p className={css.fuenteLab}>{l.codificacion.fuente}</p>
                    </article>
                  ))}
                </Pila>
              )}
            </Tarjeta>

            {/* RF-CLI-008 · lesiones cruzadas con la carga en el MISMO eje */}
            <Tarjeta
              titulo={t('Lesiones sobre el eje de la carga de entrenamiento')}
              subtitulo={t('El mismo eje temporal y el mismo cursor que la vista integrada y que rendimiento.')}
              dominio="K"
              nivelTitulo={3}
            >
              {cargaExterna.estado === 'sin_permiso' ? (
                <RegionDato
                  estado="sin_permiso"
                  motivo={cargaExterna.motivo}
                  rutaSolicitud={cargaExterna.rutaSolicitud}
                />
              ) : (
                <Grafico
                  pregunta={t('¿Qué carga de entrenamiento precedió a cada lesión?')}
                  preguntaEn="What training load preceded each injury?"
                  unidad="ua"
                  dominio="R"
                  metodo={METODOS.gps}
                  dominioX={rango}
                  dominioY={extensionConMargen(
                    cargaExterna.mediciones.map((m) => m.valor).filter((v): v is number => v !== null),
                    0.15,
                    [0],
                  )}
                  alto={200}
                  banda
                  tabla={{
                    columnas: [
                      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                      { clave: 'evento', titulo: t('Evento'), tituloEn: 'Event' },
                      { clave: 'codigo', titulo: t('Codificación'), tituloEn: 'Coding' },
                      { clave: 'dias', titulo: t('Días perdidos'), tituloEn: 'Days lost', numerica: true },
                    ],
                    filas: lesiones.map((l) => ({
                      fecha: l.fechaInicio,
                      evento: `${l.region} · ${l.descripcion}`,
                      codigo: `${l.codificacion.sistema} ${l.codificacion.codigo}`,
                      dias: l.diasPerdidos,
                    })),
                  }}
                  notaEscala={t('lineal desde cero; las bandas verticales marcan los episodios de lesión')}
                  supuestos={[
                    t('la coincidencia temporal entre carga y lesión NO establece relación causal'),
                    t('los días sin carga externa medible se marcan como ausencia declarada, nunca como cero'),
                  ]}
                  nombreArchivo="ah-lesiones-carga"
                >
                  {(g) => (
                    <>
                      <EjeValor unidad="ua" />
                      <EjeTiempo />
                      {/* Episodios de lesión como bandas sobre el mismo eje */}
                      {lesiones.map((l) => {
                        const x0 = g.x(l.fechaInicio);
                        const x1 = g.x(l.fechaAlta ?? rango[1]);
                        if (!Number.isFinite(x0)) return null;
                        return (
                          <g key={l.id}>
                            <rect
                              x={Math.min(x0, x1)}
                              y={g.margen.arriba}
                              width={Math.max(2, Math.abs(x1 - x0))}
                              height={g.altoTrazado}
                              style={{
                                fill: l.recidivaDe ? 'var(--sem-riesgo)' : 'var(--dom-K)',
                                opacity: 0.14,
                              }}
                            />
                            <line
                              x1={x0}
                              y1={g.margen.arriba}
                              x2={x0}
                              y2={g.margen.arriba + g.altoTrazado}
                              style={{ stroke: 'var(--dom-K)', strokeWidth: 1.4 }}
                            />
                            <title>{`${l.region}: ${fechaLegible(l.fechaInicio)}`}</title>
                          </g>
                        );
                      })}
                      <SerieBarras
                        puntos={cargaExterna.mediciones
                          .filter((m) => m.valor !== null)
                          .map((m) => ({ t: soloDia(m.fechaMedicion), medicion: m, interpolado: false as const }))}
                        variableColor="--dom-R"
                        opacidad={0.75}
                      />
                      <MarcaTramada
                        huecos={cargaExterna.mediciones
                          .filter((m) => m.valor === null)
                          .map((m) => ({ desde: soloDia(m.fechaMedicion), hasta: soloDia(m.fechaMedicion), n: 1 }))}
                        etiquetar={false}
                        altura="banda"
                      />
                    </>
                  )}
                </Grafico>
              )}
            </Tarjeta>
          </div>
        )}

        {/* ---------------- Retorno al juego ---------------- */}
        {/* RF-CLI-009 · retorno por fases, con criterios cumplidos y pendientes
            y la decision compartida documentada: quien, cuando y con que postura. */}
        {area === 'rtp' && (
          <div className={css.seccion}>
            {rtp === null ? (
              <RegionDato
                estado="vacio"
                titulo={t('Retorno al juego')}
                motivo={t('no hay ningún proceso de retorno abierto: el atleta no tiene lesiones activas.')}
              />
            ) : (
              <>
                <Tarjeta
                  titulo={t('Fases del retorno')}
                  subtitulo={t('Cada criterio declara si está cumplido, pendiente o sin evaluar, y enlaza con el dato que lo sostiene.')}
                  dominio="K"
                  nivelTitulo={3}
                >
                  <Pila>
                    {rtp.fases.map((f) => (
                      <div className={css.fase} key={f.id} data-fase={f.id} data-estado={f.estado}>
                        <div className={css.cabeceraLesion}>
                          <span className={css.regionLesion}>{f.nombre}</span>
                          <Pastilla
                            estado={f.estado === 'completada' ? 'normal' : f.estado === 'en_curso' ? 'atencion' : 'no_medido'}
                          >
                            {t(`fase.${f.estado}`)}
                          </Pastilla>
                        </div>
                        <p className={css.nota}>{f.objetivo}</p>
                        {f.criterios.map((c) => (
                          <span className={css.criterio} key={c.id} data-criterio={c.id} data-cumplido={String(c.cumplido)}>
                            <Glifo
                              estado={c.cumplido === true ? 'normal' : c.cumplido === false ? 'atencion' : 'no_medido'}
                              tamano={11}
                            />
                            {c.descripcion}
                            <Pastilla
                              estado={c.cumplido === true ? 'normal' : c.cumplido === false ? 'atencion' : 'no_medido'}
                            >
                              {c.cumplido === true
                                ? t('cumplido')
                                : c.cumplido === false
                                  ? t('no cumplido')
                                  : t('sin evaluar')}
                            </Pastilla>
                            {c.evidencia && <ChipEvidencia chip={c.evidencia} />}
                          </span>
                        ))}
                      </div>
                    ))}
                  </Pila>
                </Tarjeta>

                <Tarjeta
                  titulo={t('Decisión compartida documentada')}
                  subtitulo={t('Quién decidió, cuándo, con quién y con qué desacuerdos. Los desacuerdos se registran, no se borran.')}
                  dominio="K"
                  nivelTitulo={3}
                >
                  <Pila>
                    {rtp.decisiones.map((d) => (
                      <div className={css.decision} key={d.id} data-decision={d.id}>
                        <span className={css.regionLesion}>{d.decision}</span>
                        <span className={css.codigoLesion}>
                          {fechaLegible(d.fecha)} · {t('documentado por')} {d.documentadoPor}
                        </span>
                        <ListaDatos
                          items={d.participantes.map((p) => ({
                            termino: `${p.nombre} (${p.rol})`,
                            valor: (
                              <span>
                                <Glifo
                                  estado={
                                    p.postura === 'de_acuerdo'
                                      ? 'normal'
                                      : p.postura === 'en_desacuerdo'
                                        ? 'atencion'
                                        : 'insuficiente'
                                  }
                                  tamano={9}
                                />{' '}
                                {t(`postura.${p.postura}`)}
                              </span>
                            ),
                          }))}
                        />
                        {d.desacuerdosRegistrados.map((x) => (
                          <p className={css.desacuerdo} key={x.quien} data-desacuerdo={x.quien}>
                            <strong>{x.quien}</strong>: {x.motivo}
                          </p>
                        ))}
                      </div>
                    ))}
                  </Pila>
                </Tarjeta>
              </>
            )}
          </div>
        )}

        {/* ---------------- Medicación, alergias, vacunas y AUT ---------------- */}
        {/* RF-CLI-010 · medicacion, alergias, vacunas y autorizaciones de uso
            terapeutico, cada una con su vigencia. */}
        {area === 'farmacia' && (
          <div className={css.rejilla}>
            <Tarjeta titulo={t('Medicación')} dominio="K" nivelTitulo={3}>
              <EnvoltorioTabla>
                <Tabla>
                  <caption>{t('Medicación activa y su vigencia.')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('Fármaco')}</th>
                      <th scope="col">{t('Posología')}</th>
                      <th scope="col">{t('Vigencia')}</th>
                      <th scope="col">{t('AUT')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {medicacion.map((m) => (
                      <tr key={m.id} data-medicamento={m.id}>
                        <th scope="row">{m.nombre}</th>
                        <td>{m.posologia}</td>
                        <td>
                          {fechaLegible(m.desde)} → {m.hasta ? fechaLegible(m.hasta) : t('sin fecha de fin')}
                        </td>
                        <td>
                          {m.requiereAut ? (
                            <Pastilla estado="atencion">{t('requiere autorización de uso terapéutico')}</Pastilla>
                          ) : (
                            <Pastilla estado="normal">{t('no requiere')}</Pastilla>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Tabla>
              </EnvoltorioTabla>
            </Tarjeta>

            <Tarjeta titulo={t('Alergias')} dominio="K" nivelTitulo={3}>
              <Pila>
                {alergias.map((a) => (
                  <span className={css.criterio} key={a.id}>
                    <Glifo estado={a.gravedad === 'grave' ? 'riesgo' : 'atencion'} tamano={11} />
                    <strong>{a.agente}</strong> · {a.reaccion} ·{' '}
                    <Pastilla estado={a.gravedad === 'grave' ? 'riesgo' : 'atencion'}>
                      {t(`gravedad.${a.gravedad}`)}
                    </Pastilla>
                    <span className={css.codigoLesion}>
                      {t('confirmada por')} {a.confirmadaPor} · {fechaLegible(a.fecha)}
                    </span>
                  </span>
                ))}
              </Pila>
            </Tarjeta>

            <Tarjeta titulo={t('Vacunas')} dominio="K" nivelTitulo={3}>
              <ListaDatos
                items={vacunas.map((v) => ({
                  termino: `${v.nombre} · ${v.dosis}`,
                  valor: `${fechaLegible(v.fecha)}${v.proximaDosis ? ` → ${t('próxima')} ${fechaLegible(v.proximaDosis)}` : ''}`,
                }))}
              />
            </Tarjeta>

            <Tarjeta titulo={t('Autorizaciones de uso terapéutico')} dominio="K" nivelTitulo={3}>
              <Pila>
                {autorizaciones.map((a) => {
                  const dias = diasEntre(fecha, a.hasta);
                  return (
                    <div className={css.decision} key={a.id} data-aut={a.id}>
                      <span className={css.regionLesion}>{a.sustancia}</span>
                      <p className={css.nota}>{a.motivo}</p>
                      <Pastilla estado={dias < 0 ? 'riesgo' : dias < 90 ? 'atencion' : 'normal'}>
                        {dias < 0
                          ? t('caducada el {f}', { f: fechaLegible(a.hasta) })
                          : t('vigente hasta el {f} (quedan {n} días)', { f: fechaLegible(a.hasta), n: dias })}
                      </Pastilla>
                      <span className={css.codigoLesion}>{a.organismo}</span>
                    </div>
                  );
                })}
              </Pila>
            </Tarjeta>
          </div>
        )}

        {/* ---------------- Salud femenina ---------------- */}
        {area === 'salud_femenina' && (
          <div className={css.seccion}>
            {sujeto?.sexo !== 'femenino' ? (
              <RegionDato
                estado="vacio"
                titulo={t('Salud femenina')}
                motivo={t(
                  'esta sección recoge ciclo menstrual, anticoncepción hormonal y síntomas asociados. No aplica al expediente en contexto.',
                )}
              />
            ) : (
              <>
                <Tarjeta
                  titulo={t('Ciclo menstrual sobre el eje temporal común')}
                  subtitulo={t(
                    'Es un dominio clínico de primer nivel, no una pestaña secundaria: comparte eje y cursor con la carga y con la analítica.',
                  )}
                  dominio="K"
                  nivelTitulo={3}
                >
                  <div className={css.ciclo} data-componente="ciclo" role="img" aria-label={t('Fases del ciclo día a día en la ventana seleccionada')}>
                    {ciclo.map((d) => (
                      <span
                        key={d.fecha}
                        className={css.diaCiclo}
                        data-fase={d.fase}
                        title={`${fechaLegible(d.fecha)}: ${t(`ciclo.${d.fase}`)}${
                          d.sintomas.length > 0 ? ` · ${d.sintomas.join(', ')}` : ''
                        }`}
                      />
                    ))}
                  </div>
                  <p className={css.leyendaCiclo}>
                    {(['menstrual', 'folicular', 'ovulatoria', 'lutea', 'no_registrado'] as const).map((f) => (
                      <span className={css.itemLeyenda} key={f}>
                        <span className={css.diaCiclo} data-fase={f} style={{ height: 12 }} aria-hidden="true" />
                        {t(`ciclo.${f}`)}
                      </span>
                    ))}
                  </p>
                  <p className={css.nota}>
                    {t(
                      'Los días sin registrar se dibujan tramados. Un día sin registro no es un día sin ciclo: es un día del que no hay dato.',
                    )}
                  </p>
                </Tarjeta>

                {anticoncepcion && (
                  <Tarjeta titulo={t('Anticoncepción hormonal')} dominio="K" nivelTitulo={3}>
                    <ListaDatos
                      items={[
                        { termino: t('tipo'), valor: anticoncepcion.tipo },
                        {
                          termino: t('desde'),
                          valor: `${fechaLegible(anticoncepcion.desde)}${anticoncepcion.hasta ? ` → ${fechaLegible(anticoncepcion.hasta)}` : ''}`,
                        },
                      ]}
                    />
                    <p className={css.nota} data-componente="nota-anticoncepcion">
                      <Glifo estado="atencion" tamano={11} decorativo /> {anticoncepcion.nota}
                    </p>
                  </Tarjeta>
                )}

                <Tarjeta titulo={t('Síntomas registrados')} dominio="K" nivelTitulo={3}>
                  <EnvoltorioTabla>
                    <Tabla>
                      <caption>
                        {t('Síntomas declarados por la titular, con su intensidad. Los días sin registro se declaran como tales.')}
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">{t('Fecha')}</th>
                          <th scope="col">{t('Fase')}</th>
                          <th scope="col">{t('Síntomas')}</th>
                          <th scope="col" data-numerico="true">
                            {t('Intensidad')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {ciclo
                          .filter((d) => d.sintomas.length > 0 || d.fase === 'no_registrado')
                          .slice(-14)
                          .map((d) => (
                            <tr key={d.fecha}>
                              <th scope="row">{d.fecha}</th>
                              <td>{t(`ciclo.${d.fase}`)}</td>
                              <td>{d.sintomas.join(', ') || t('estado.no_medido')}</td>
                              <td data-numerico="true">
                                {d.intensidadSintomas === null ? t('estado.no_medido') : `${d.intensidadSintomas}/10`}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </Tabla>
                  </EnvoltorioTabla>
                </Tarjeta>
              </>
            )}
          </div>
        )}
      </Pestanas>

      <Tarjeta titulo={t('Trazabilidad y enmienda')} nivelTitulo={2} tono="hundida">
        <p className={css.nota}>
          {t(
            'Las correcciones no sobrescriben. Cada enmienda apunta a la medición anterior y el valor previo permanece consultable desde la trazabilidad de cada dato.',
          )}
        </p>
        <Detalle resumen={t('mediciones enmendadas en el expediente')}>
          {analitica.mediciones.filter((m) => m.enmiendaDe).length === 0 ? (
            <p className={css.nota}>{t('no hay enmiendas registradas en esta ventana.')}</p>
          ) : (
            <ListaDatos
              items={analitica.mediciones
                .filter((m) => m.enmiendaDe)
                .map((m) => ({
                  termino: `${t(`lab.${m.variable}`)} · ${soloDia(m.fechaMedicion)}`,
                  valor: m.notas ?? t('med.enmienda'),
                }))}
            />
          )}
        </Detalle>
        <Boton variante="sutil" tamano="sm" onClick={() => navegar('/consent?panel=auditoria')}>
          {t('Ver el registro de auditoría del titular')}
        </Boton>
      </Tarjeta>
    </div>
  );
}

export { ultimaConValor };

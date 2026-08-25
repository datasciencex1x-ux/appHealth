import { useMemo, useState } from 'react';
import {
  BandaReferenciaIndividual,
  BarrasIC,
  Boton,
  ChipEvidencia,
  Detalle,
  EjeTiempo,
  EjeValor,
  EncabezadoSeccion,
  EnvoltorioTabla,
  Formula,
  Glifo,
  Grafico,
  GraficoXY,
  ListaDatos,
  MarcaPunto,
  MarcaTramada,
  METODOS,
  Pastilla,
  Pestanas,
  Pila,
  RegionDato,
  SerieLinea,
  Tabla,
  Tarjeta,
  ValorMedido,
  bandaIndividual,
  conSigno,
  extensionConMargen,
  huecos,
  instrumentoPorId,
  intervalo,
  navegar,
  num,
  rangoDias,
  soloDia,
  t,
  ultimaConValor,
  useCursorTemporal,
  useGraficoXY,
  useMediciones,
  useSerie,
  useSujeto,
  valoresDe,
  type Medicion,
  type PuntoSerie,
  type TablaFigura,
} from '@ah/kernel';
import {
  ECUACIONES_RM,
  ETIQUETA_ACWR,
  LIMITACIONES_ACWR,
  PROTOCOLOS,
  ajustarPerfilFv,
  calcularAcwr,
  compararPlan,
  estimarRm,
  evaluarAsimetria,
  monotonia,
  strain,
  type ResultadoCompuesta,
} from '../dominio';
import css from './Rendimiento.module.css';

/**
 * Bloque 08 · Rendimiento y carga.
 *
 * ANTI-REQUISITOS respetados: no hay semaforo de ACWR con umbral fijo
 * presentado como riesgo de lesion, y no hay ninguna prediccion de lesion.
 */

type Area = 'carga' | 'monitorizacion' | 'testing' | 'compuestas';

const AREAS: { id: Area; etiqueta: string }[] = [
  { id: 'carga', etiqueta: 'Carga y planificación' },
  { id: 'monitorizacion', etiqueta: 'Monitorización diaria' },
  { id: 'testing', etiqueta: 'Testing' },
  { id: 'compuestas', etiqueta: 'Métricas compuestas' },
];

/* ------------------------------------------------------------------ */

function CompuestaVista({ titulo, resultado }: { titulo: string; resultado: ResultadoCompuesta }) {
  return (
    <div className={css.bloque} data-compuesta={titulo} data-calculada={resultado.tipo === 'calculada' ? 'true' : 'false'}>
      <span className={css.etiqueta}>{titulo}</span>
      {resultado.tipo === 'calculada' ? (
        <>
          <span className={css.cifra} data-dato="valor">
            {num(resultado.valor, 2)}
            <span className={css.unidad} data-dato="unidad">
              {resultado.unidad || t('sin unidad')}
            </span>
          </span>
          {/* RF-REN-008 · recuento de entradas faltantes y EFECTO de esas ausencias */}
          <span className={css.nota} data-dato="faltantes">
            <Glifo estado={resultado.faltantes > 0 ? 'insuficiente' : 'normal'} tamano={10} decorativo />{' '}
            {t('{n} entrada(s) sin registrar de {total}', {
              n: resultado.faltantes,
              total: resultado.entradas[0]?.esperadas ?? 0,
            })}
          </span>
          <span className={css.nota}>{resultado.efectoDeLasAusencias}</span>
        </>
      ) : (
        <span className={css.nota} data-dato="no-calculable">
          <Glifo estado="insuficiente" tamano={10} decorativo /> {resultado.motivo}
        </span>
      )}
      <Detalle resumen={t('fórmula, entradas y supuestos')}>
        <Formula>{resultado.formula}</Formula>
        <ListaDatos
          items={resultado.entradas.map((e) => ({
            termino: e.etiqueta,
            valor: t('{p} de {e} días con registro', { p: e.presentes, e: e.esperadas }),
          }))}
        />
        {resultado.tipo === 'calculada' && (
          <ul>
            {resultado.supuestos.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}
      </Detalle>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function BarraAsimetria({
  izquierdo,
  derecho,
  errorTest,
  fuenteError,
  etiqueta,
}: {
  izquierdo: number | null;
  derecho: number | null;
  errorTest: number;
  fuenteError: string;
  etiqueta: string;
}) {
  const r = evaluarAsimetria(izquierdo, derecho, errorTest, fuenteError);
  const escala = 25; // ±25 % de asimetría a lo ancho de la barra
  const aPorcentaje = (v: number) => 50 + (v / escala) * 50;

  return (
    <div className={css.asimetria} data-asimetria={etiqueta} data-tipo={r.tipo}>
      <span className={css.etiqueta}>{etiqueta}</span>
      {r.tipo === 'sin_dato' ? (
        <RegionDato estado="no_medido" motivo={t('falta la {f}', { f: r.falta })} />
      ) : (
        <>
          <div className={css.barraAsimetria}>
            {/* La zona del error del test se dibuja SIEMPRE: es la banda dentro
                de la cual una diferencia no significa nada. */}
            <span
              className={css.zonaError}
              style={{ left: `${aPorcentaje(-errorTest)}%`, width: `${(2 * errorTest * 50) / escala}%` }}
              aria-hidden="true"
            />
            <span className={css.centroBarra} style={{ left: '50%' }} aria-hidden="true" />
            <span
              className={css.marcaAsimetria}
              data-hallazgo={r.tipo === 'hallazgo' ? 'true' : 'false'}
              style={{ left: `${aPorcentaje(r.asimetria)}%` }}
              aria-hidden="true"
            />
          </div>
          <div className={css.etiquetasBarra}>
            <span>{t('izquierdo −{n} %', { n: escala })}</span>
            <span>0 %</span>
            <span>{t('derecho +{n} %', { n: escala })}</span>
          </div>
          <span className={css.nota}>
            {r.tipo === 'hallazgo' ? (
              <Glifo estado="atencion" tamano={10} decorativo />
            ) : (
              <Glifo estado="insuficiente" tamano={10} decorativo />
            )}{' '}
            {r.texto}
          </span>
          <span className={css.nota}>
            {t('error del test')}: ±{num(errorTest, 1)} % · {fuenteError}
          </span>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PerfilFuerzaVelocidad({ puntos }: { puntos: { carga: number; velocidad: number; fuerza: number }[] }) {
  const perfil = useMemo(() => ajustarPerfilFv(puntos), [puntos]);

  if (perfil.insuficiente) {
    return (
      <RegionDato
        estado="parcial"
        titulo={t('Perfil fuerza-velocidad')}
        faltan={[t('al menos tres cargas distintas en la misma sesión')]}
        motivo={t('con menos de tres cargas la recta no se ajusta y el perfil no se emite.')}
      />
    );
  }

  const tabla: TablaFigura = {
    columnas: [
      { clave: 'carga', titulo: t('Carga'), tituloEn: 'Load', numerica: true },
      { clave: 'velocidad', titulo: t('Velocidad media'), tituloEn: 'Mean velocity', numerica: true },
      { clave: 'fuerza', titulo: t('Fuerza'), tituloEn: 'Force', numerica: true },
    ],
    filas: puntos.map((p) => ({ carga: p.carga, velocidad: p.velocidad, fuerza: Math.round(p.fuerza) })),
  };

  return (
    <GraficoXY
      pregunta={t('¿Cómo se reparte el perfil entre fuerza y velocidad?')}
      preguntaEn="How does the profile split between force and velocity?"
      unidad="N"
      dominio="R"
      dominioX={[0, Math.max(2.2, perfil.v0 * 1.1)]}
      dominioY={[0, Math.max(...puntos.map((p) => p.fuerza)) * 1.2]}
      etiquetaX={t('velocidad media (m/s)')}
      etiquetaXEn="mean velocity (m/s)"
      etiquetaY={t('fuerza (N)')}
      etiquetaYEn="force (N)"
      alto={300}
      tabla={tabla}
      notaEscala={t('lineal en ambos ejes; recta ajustada por mínimos cuadrados')}
      supuestos={[
        t('el ajuste lineal supone una relación fuerza-velocidad lineal en el rango medido'),
        t('F0 y V0 son extrapolaciones fuera del rango medido: no son valores observados'),
        t('r² = {r}: cuanto más bajo, menos sostiene la recta a los puntos', { r: num(perfil.r2, 3) }),
      ]}
      nombreArchivo="ah-perfil-fv"
    >
      {() => <TrazadoFv perfil={perfil} />}
    </GraficoXY>
  );
}

function TrazadoFv({ perfil }: { perfil: ReturnType<typeof ajustarPerfilFv> }) {
  const g = useGraficoXY();
  return (
    <g data-primitiva="perfil-fv">
      <line
        x1={g.x(0)}
        y1={g.y(perfil.f0)}
        x2={g.x(perfil.v0)}
        y2={g.y(0)}
        style={{ stroke: 'var(--dom-R)', strokeWidth: 1.8, strokeDasharray: '5 3' }}
      />
      {perfil.puntos.map((p) => (
        <circle
          key={p.carga}
          cx={g.x(p.velocidad)}
          cy={g.y(p.fuerza)}
          r={4}
          style={{ fill: 'var(--dom-R)', stroke: 'var(--superficie-0)', strokeWidth: 1.2 }}
        >
          <title>{`${p.carga} kg · ${p.velocidad} m/s · ${Math.round(p.fuerza)} N`}</title>
        </circle>
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaRendimiento() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const [area, setArea] = useState<Area>('carga');
  const [ecuacionRm, setEcuacionRm] = useState(ECUACIONES_RM[0]?.id ?? 'epley');
  const [ventanas, setVentanas] = useState<'7:28' | '7:21' | '3:21'>('7:28');

  const carga = useSerie({
    sujetoId,
    dominio: 'R',
    // RF-REN-001 · carga externa (GPS/LPS) e interna (sRPE, TRIMP, FC), cada
    // una con la frecuencia de muestreo del instrumento que la produce.
    variable: 'carga_externa',
    metodo: METODOS.gps,
    pregunta: t('¿Cuánta carga externa registró cada día?'),
    nivelRequerido: 'derivado',
  });

  const srpe = useSerie({
    sujetoId,
    dominio: 'R',
    variable: 'srpe',
    metodo: METODOS.srpe,
    pregunta: t('¿Cuánta carga interna declaró el atleta cada día?'),
    nivelRequerido: 'derivado',
  });

  const rmssd = useSerie({
    sujetoId,
    dominio: 'R',
    variable: 'rmssd',
    metodo: METODOS.hrvNocturna,
    pregunta: t('¿El RMSSD se mantiene dentro de la banda del propio atleta?'),
    nivelRequerido: 'derivado',
  });

  const fcReposo = useSerie({
    sujetoId,
    dominio: 'R',
    variable: 'fc_reposo',
    metodo: METODOS.hrvNocturna,
    pregunta: t('¿Cómo evoluciona la frecuencia cardiaca de reposo?'),
    nivelRequerido: 'derivado',
  });

  const sueno = useSerie({
    sujetoId,
    dominio: 'R',
    variable: 'sueno',
    metodo: METODOS.cuestionario,
    pregunta: t('¿Cuántas horas durmió cada noche?'),
    nivelRequerido: 'derivado',
  });

  const bienestar = useSerie({
    sujetoId,
    dominio: 'R',
    variable: 'bienestar',
    metodo: METODOS.cuestionario,
    pregunta: t('¿Cómo se ha sentido el atleta cada mañana?'),
    nivelRequerido: 'derivado',
  });

  const cmj = useSerie({
    sujetoId,
    dominio: 'R',
    variable: 'cmj_altura',
    metodo: METODOS.cmj,
    pregunta: t('¿Cómo evoluciona la altura de salto?'),
    nivelRequerido: 'derivado',
  });

  const asimetrias = useMediciones({
    sujetoId,
    dominio: 'R',
    variable: 'asimetria_cmj',
    nivelRequerido: 'derivado',
  });

  /** Banda de referencia INDIVIDUAL del RMSSD (RF-REN-005). */
  const banda = useMemo(
    () => (rmssd.serie ? bandaIndividual(rmssd.serie.puntos, { ventanaDias: 30, k: 1 }) : []),
    [rmssd.serie],
  );

  /** Plan prescrito derivado de la media de la semana previa (dato sintético). */
  const plan = useMemo(() => {
    if (!carga.serie) return [];
    const fechas = rangoDias(rango[0], rango[1]);
    const prescritos: Medicion[] = [];
    carga.serie.puntos.forEach((p, i) => {
      const previos = valoresDe(carga.serie!.puntos.slice(Math.max(0, i - 7), i));
      if (previos.length < 3 || p.medicion === null) return;
      const media = previos.reduce((a, b) => a + b, 0) / previos.length;
      prescritos.push({
        ...p.medicion,
        id: `pre-${p.t}`,
        valor: Math.round(media * 1.05),
        origen: 'manual',
        autorId: 'ent-002',
        notas: 'carga prescrita por el cuerpo técnico',
      });
    });
    const ejecutados = carga.serie.puntos
      .map((p) => p.medicion)
      .filter((m): m is Medicion => m !== null);
    return compararPlan(prescritos, ejecutados, fechas);
  }, [carga.serie, rango]);

  const acwr = useMemo(() => {
    if (!srpe.serie) return [];
    const [a, c] = ventanas.split(':').map(Number) as [number, number];
    return calcularAcwr(srpe.serie.puntos, a, c);
  }, [srpe.serie, ventanas]);

  const ventanaSemanal = useMemo<PuntoSerie[]>(
    () => (srpe.serie ? srpe.serie.puntos.slice(-7) : []),
    [srpe.serie],
  );

  const ultimaAsimetria = ultimaConValor(asimetrias.mediciones);
  const ultimoCmj = cmj.ultima;

  const puntosFv = useMemo(() => {
    if (!ultimoCmj || ultimoCmj.valor === null) return [];
    // Perfil sintético coherente con el salto medido: cuatro cargas.
    const base = ultimoCmj.valor;
    return [30, 50, 70, 90].map((carga) => ({
      carga,
      velocidad: Number((1.35 - carga * 0.0085).toFixed(2)),
      fuerza: Math.round(600 + carga * 7.4 + base * 2),
    }));
  }, [ultimoCmj]);

  if (carga.estado === 'sin_permiso') {
    return (
      <RegionDato
        estado="sin_permiso"
        titulo={t('Rendimiento y carga')}
        motivo={carga.motivo}
        rutaSolicitud={carga.rutaSolicitud}
        bloqueoEstructural={carga.bloqueoEstructural}
      />
    );
  }

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Rendimiento y carga')}
        descripcion={t(
          'Carga externa e interna, planificación frente a ejecución, testing y monitorización diaria. Cada instrumento declara su frecuencia de muestreo y cada test su protocolo.',
        )}
        acciones={
          <Boton variante="secundario" tamano="sm" onClick={() => navegar('/triaje')}>
            {t('Ver el triaje del grupo')}
          </Boton>
        }
      />

      <Pestanas<Area>
        pestanas={AREAS.map((a) => ({ id: a.id, etiqueta: t(a.etiqueta), dominio: 'R' as const }))}
        activa={area}
        onCambio={setArea}
        etiquetaGrupo={t('Áreas de rendimiento y carga')}
      >
        {area === 'carga' && (
          <div className={css.seccion}>
            {/* RF-REN-002 · prescrito / ejecutado / desviación por posición y forma */}
            <Tarjeta
              titulo={t('Planificación frente a ejecución')}
              subtitulo={t(
                'El prescrito, el ejecutado y la desviación se distinguen por posición y por forma, no solo por color.',
              )}
              dominio="R"
              nivelTitulo={3}
            >
              <p className={css.leyendaClases}>
                <span className={css.itemLeyenda}>
                  <span className={css.muestraPrescrito} aria-hidden="true" /> {t('prescrito · barra tramada, a la izquierda')}
                </span>
                <span className={css.itemLeyenda}>
                  <span className={css.muestraEjecutado} aria-hidden="true" /> {t('ejecutado · punto lleno, a la derecha')}
                </span>
                <span className={css.itemLeyenda}>
                  <span className={css.muestraDesviacion} aria-hidden="true" /> {t('desviación · triángulo, centrado')}
                </span>
              </p>

              {carga.serie ? (
                <Grafico
                  pregunta={t('¿Cuánto se desvió la carga ejecutada de la prescrita?')}
                  preguntaEn="How far did completed load deviate from prescribed load?"
                  unidad="ua"
                  dominio="R"
                  metodo={METODOS.gps}
                  nombreInstrumento={`${instrumentoPorId('catapult-vector-s7')?.nombre} · 10 Hz`}
                  dominioX={rango}
                  dominioY={extensionConMargen(
                    plan.flatMap((d) => [d.prescrito, d.ejecutado].filter((v): v is number => v !== null)),
                    0.15,
                    [0],
                  )}
                  alto={220}
                  banda
                  tabla={{
                    columnas: [
                      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                      { clave: 'prescrito', titulo: t('Prescrito'), tituloEn: 'Prescribed', numerica: true },
                      { clave: 'ejecutado', titulo: t('Ejecutado'), tituloEn: 'Completed', numerica: true },
                      { clave: 'desviacion', titulo: t('Desviación'), tituloEn: 'Deviation', numerica: true },
                      { clave: 'ausencia', titulo: t('Ausencia declarada'), tituloEn: 'Declared absence' },
                    ],
                    filas: plan.map((d) => ({
                      fecha: d.fecha,
                      prescrito: d.prescrito,
                      ejecutado: d.ejecutado,
                      desviacion: d.desviacion,
                      ausencia: d.ausenciaDeclarada ?? '',
                    })),
                  }}
                  notaEscala={t('lineal desde cero, unidades arbitrarias del proveedor')}
                  supuestos={[
                    t('los días sin carga externa medible se marcan como ausencia declarada, nunca como cero'),
                    t('la desviación solo existe cuando existen las dos entradas'),
                  ]}
                  nombreArchivo="ah-prescrito-ejecutado"
                >
                  {(g) => (
                    <>
                      <EjeValor unidad="ua" />
                      <EjeTiempo />
                      {/* Prescrito: barra tramada, desplazada a la izquierda */}
                      {plan.map((d) =>
                        d.prescrito === null ? null : (
                          <rect
                            key={`p-${d.fecha}`}
                            x={g.x(d.fecha) - g.anchoDia * 0.45}
                            y={g.y(d.prescrito)}
                            width={Math.max(1.2, g.anchoDia * 0.4)}
                            height={Math.max(0.8, g.y(0) - g.y(d.prescrito))}
                            style={{ fill: 'url(#ah-trama-prescrito)', stroke: 'var(--prescrito)', strokeWidth: 0.8 }}
                          />
                        ),
                      )}
                      {/* Ejecutado: punto lleno, desplazado a la derecha */}
                      {plan.map((d) =>
                        d.ejecutado === null ? null : (
                          <MarcaPunto
                            key={`e-${d.fecha}`}
                            x={g.x(d.fecha) + g.anchoDia * 0.2}
                            y={g.y(d.ejecutado)}
                            forma="circulo"
                            r={2.2}
                            variableColor="--ejecutado"
                          />
                        ),
                      )}
                      {/* Ausencias declaradas: tramado, jamás cero */}
                      <MarcaTramada
                        huecos={plan
                          .filter((d) => d.ejecutado === null)
                          .map((d) => ({ desde: d.fecha, hasta: d.fecha, n: 1 }))}
                        etiquetar={false}
                        altura="banda"
                      />
                    </>
                  )}
                </Grafico>
              ) : (
                <RegionDato
                  estado={carga.estado === 'completo' ? 'parcial' : carga.estado}
                  titulo={t('Carga externa')}
                  motivo={carga.motivo}
                  onReintentar={carga.recargar}
                  filas={3}
                />
              )}

              <EnvoltorioTabla>
                <Tabla>
                  <caption>
                    {t('Microciclo de la semana del cursor: prescrito, ejecutado y desviación día a día.')}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('Fecha')}</th>
                      <th scope="col" data-numerico="true">{t('Prescrito')}</th>
                      <th scope="col" data-numerico="true">{t('Ejecutado')}</th>
                      <th scope="col" data-numerico="true">{t('Desviación')}</th>
                      <th scope="col">{t('Estado')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan
                      .filter((d) => d.fecha >= soloDia(fecha) || d.fecha >= rangoDias(rango[0], rango[1]).slice(-7)[0]!)
                      .slice(-7)
                      .map((d) => (
                        <tr key={d.fecha} data-dia-plan={d.fecha}>
                          <th scope="row">{d.fecha}</th>
                          <td data-numerico="true">{d.prescrito === null ? t('estado.no_medido') : num(d.prescrito, 0)}</td>
                          <td data-numerico="true">{d.ejecutado === null ? t('estado.no_medido') : num(d.ejecutado, 0)}</td>
                          <td data-numerico="true">
                            {d.desviacion === null ? t('estado.no_medido') : conSigno(d.desviacion, 0)}
                          </td>
                          <td>
                            {/* RF-REN-010 · ausencia declarada; nunca cero ni promediada.
                                RF-REN-012 · la tabla alterna y su exportacion viajan
                                en ingles y sobre fondo blanco. */}
                            {d.ausenciaDeclarada ? (
                              <Pastilla estado="no_medido">{d.ausenciaDeclarada}</Pastilla>
                            ) : d.desviacion === null ? (
                              <Pastilla estado="no_medido">{t('estado.no_medido')}</Pastilla>
                            ) : (
                              <Pastilla estado={Math.abs(d.desviacion) > (d.prescrito ?? 1) * 0.2 ? 'atencion' : 'normal'}>
                                {Math.abs(d.desviacion) > (d.prescrito ?? 1) * 0.2
                                  ? t('desviación por encima del 20 %')
                                  : t('dentro del 20 % de lo prescrito')}
                              </Pastilla>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </Tabla>
              </EnvoltorioTabla>
            </Tarjeta>
          </div>
        )}

        {area === 'monitorizacion' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('RMSSD frente a la banda del propio atleta')}
              subtitulo={t(
                'La banda NO es poblacional: sale del histórico de este atleta, y declara cuántos días la sostienen.',
              )}
              dominio="R"
              nivelTitulo={3}
            >
              {rmssd.serie ? (
                <Grafico
                  pregunta={rmssd.serie.pregunta}
                  preguntaEn="Does RMSSD stay within this athlete's own band?"
                  unidad="ms"
                  dominio="R"
                  metodo={METODOS.hrvNocturna}
                  nombreInstrumento={`${instrumentoPorId('polar-h10')?.nombre} · 1 000 Hz`}
                  dominioX={rango}
                  dominioY={extensionConMargen(valoresDe(rmssd.serie.puntos), 0.18)}
                  alto={220}
                  tabla={{
                    columnas: [
                      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                      { clave: 'valor', titulo: 'RMSSD', tituloEn: 'RMSSD', numerica: true },
                      { clave: 'min', titulo: t('Banda mín.'), tituloEn: 'Band min', numerica: true },
                      { clave: 'max', titulo: t('Banda máx.'), tituloEn: 'Band max', numerica: true },
                      { clave: 'ndias', titulo: t('Días que sostienen la banda'), tituloEn: 'Days supporting the band', numerica: true },
                    ],
                    filas: rmssd.serie.puntos.map((p) => {
                      const b = banda.find((x) => x.t === p.t);
                      return {
                        fecha: p.t,
                        valor: p.medicion?.valor ?? null,
                        min: b ? Number(b.min.toFixed(1)) : null,
                        max: b ? Number(b.max.toFixed(1)) : null,
                        ndias: b?.nDias ?? null,
                      };
                    }),
                  }}
                  notaEscala={t('lineal, sin truncar')}
                  supuestos={[
                    t('banda de ±1 desviación típica sobre una ventana móvil de 30 días del propio sujeto'),
                    t('cuando no hay suficientes noches medidas, la banda no se dibuja: no se extrapola'),
                  ]}
                  nombreArchivo="ah-rmssd"
                >
                  {() => (
                    <>
                      <EjeValor unidad="ms" />
                      <EjeTiempo />
                      <BandaReferenciaIndividual
                        banda={banda}
                        etiqueta={t('banda individual de ±1 DT sobre 30 días del propio atleta')}
                      />
                      <MarcaTramada huecos={huecos(rmssd.serie!.puntos)} etiquetar={false} />
                      <SerieLinea puntos={rmssd.serie!.puntos} variableColor="--dom-R" forma="cuadrado" radioMarca={2} />
                    </>
                  )}
                </Grafico>
              ) : (
                <RegionDato
                  estado={rmssd.estado === 'completo' ? 'parcial' : rmssd.estado}
                  titulo="RMSSD"
                  motivo={rmssd.motivo}
                  onReintentar={rmssd.recargar}
                />
              )}
              <p className={css.nota} data-componente="dias-banda">
                {banda.length === 0
                  ? t('no hay noches suficientes para sostener una banda individual.')
                  : t('la banda vigente se sostiene sobre {n} noches medidas de las últimas 30.', {
                      n: banda.at(-1)?.nDias ?? 0,
                    })}
              </p>
            </Tarjeta>

            {/* RF-REN-006 · FC de reposo, sueño y bienestar en el MISMO eje */}
            <Tarjeta
              titulo={t('Frecuencia cardiaca de reposo, sueño y bienestar')}
              subtitulo={t('Las tres series comparten el eje temporal del cursor.')}
              dominio="R"
              nivelTitulo={3}
            >
              {[
                { r: fcReposo, unidad: 'lpm', en: 'Resting heart rate', forma: 'circulo' as const },
                { r: sueno, unidad: 'h', en: 'Sleep', forma: 'cuadrado' as const },
                { r: bienestar, unidad: 'puntos', en: 'Wellness', forma: 'triangulo' as const },
              ].map(({ r, unidad, en, forma }) =>
                r.serie ? (
                  <Grafico
                    key={r.serie.variable}
                    pregunta={r.serie.pregunta}
                    preguntaEn={en}
                    unidad={unidad}
                    dominio="R"
                    metodo={r.serie.metodo}
                    dominioX={rango}
                    dominioY={extensionConMargen(valoresDe(r.serie.puntos), 0.18)}
                    alto={130}
                    sinEjeX
                    tabla={{
                      columnas: [
                        { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                        { clave: 'valor', titulo: en, tituloEn: en, numerica: true },
                      ],
                      filas: r.serie.puntos.map((p) => ({ fecha: p.t, valor: p.medicion?.valor ?? null })),
                    }}
                    notaEscala={t('lineal, sin truncar')}
                    nombreArchivo={`ah-${r.serie.variable}`}
                  >
                    {() => (
                      <>
                        <EjeValor unidad={unidad} />
                        <EjeTiempo soloLinea />
                        <MarcaTramada huecos={huecos(r.serie!.puntos)} etiquetar={false} />
                        <SerieLinea puntos={r.serie!.puntos} variableColor="--dom-R" forma={forma} radioMarca={1.9} />
                      </>
                    )}
                  </Grafico>
                ) : null,
              )}
            </Tarjeta>
          </div>
        )}

        {area === 'testing' && (
          <div className={css.seccion}>
            <Tarjeta
              titulo={t('Protocolos de test')}
              subtitulo={t('Cada test declara su protocolo, su versión y el instrumento con el que se mide.')}
              dominio="R"
              nivelTitulo={3}
            >
              <div className={css.protocolos}>
                {PROTOCOLOS.map((p) => (
                  <div className={css.protocolo} key={p.id} data-protocolo={p.id}>
                    <span className={css.nombreProtocolo}>{p.nombre}</span>
                    <span className={css.versionProtocolo}>
                      {t('versión')} {p.version} · {instrumentoPorId(p.instrumentoId)?.nombre}
                    </span>
                    <span className={css.nota}>{p.descripcion}</span>
                    <span className={css.versionProtocolo}>{p.fuente}</span>
                  </div>
                ))}
              </div>
            </Tarjeta>

            <div className={css.rejilla}>
              <Tarjeta titulo={t('1RM estimado')} dominio="R" nivelTitulo={3}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--e2)', fontSize: 'var(--texto-xs)' }}>
                  {t('ecuación')}
                  <select
                    value={ecuacionRm}
                    onChange={(e) => setEcuacionRm(e.target.value)}
                    aria-label={t('Ecuación de estimación del 1RM')}
                    style={{
                      minHeight: 'var(--alto-control)',
                      border: '1px solid var(--linea-fuerte)',
                      borderRadius: 'var(--radio-control)',
                      background: 'var(--superficie-0)',
                      color: 'var(--texto-1)',
                      padding: '0 var(--e3)',
                    }}
                  >
                    {ECUACIONES_RM.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                {(() => {
                  const ecuacion = ECUACIONES_RM.find((e) => e.id === ecuacionRm) ?? ECUACIONES_RM[0]!;
                  const r = estimarRm(102, 5, ecuacion);
                  if (r.tipo === 'fuera_de_rango') {
                    return <RegionDato estado="parcial" motivo={r.motivo} faltan={[t('una serie de 1 a 10 repeticiones')]} />;
                  }
                  return (
                    <div className={css.bloque} data-rm={ecuacion.id}>
                      <span className={css.etiqueta}>{t('sentadilla · 102 kg × 5 repeticiones')}</span>
                      <span className={css.cifra} data-dato="valor">
                        {num(r.magnitud.valor, 1)}
                        <span className={css.unidad} data-dato="unidad">
                          kg
                        </span>
                      </span>
                      <span className={css.nota} data-dato="ic95">
                        {t('IC 95 %')}{' '}
                        {intervalo([r.magnitud.valor - 1.96 * r.magnitud.u, r.magnitud.valor + 1.96 * r.magnitud.u], 1)} kg
                      </span>
                      <Detalle resumen={t('ecuación, error y supuestos')}>
                        <Formula>{ecuacion.formula}</Formula>
                        <ul>
                          {r.supuestos.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      </Detalle>
                    </div>
                  );
                })()}
              </Tarjeta>

              <Tarjeta titulo={t('Altura de salto (CMJ)')} dominio="R" nivelTitulo={3}>
                <ValorMedido
                  medicion={ultimoCmj}
                  tamano="lg"
                  hoy={fecha}
                  umbralCaducidadDias={21}
                  nombreInstrumento={instrumentoPorId('vald-forcedecks')?.nombre}
                />
                {cmj.serie && (
                  <Grafico
                    pregunta={cmj.serie.pregunta}
                    preguntaEn="How does jump height change over time?"
                    unidad="cm"
                    dominio="R"
                    metodo={METODOS.cmj}
                    dominioX={rango}
                    dominioY={extensionConMargen(valoresDe(cmj.serie.puntos), 0.2)}
                    alto={140}
                    tabla={{
                      columnas: [
                        { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                        { clave: 'valor', titulo: t('Altura de salto'), tituloEn: 'Jump height', numerica: true },
                        { clave: 'etm', titulo: t('ETM'), tituloEn: 'TEM', numerica: true },
                      ],
                      filas: cmj.serie.puntos.map((p) => ({
                        fecha: p.t,
                        valor: p.medicion?.valor ?? null,
                        etm: p.medicion?.incertidumbre?.etm ?? null,
                      })),
                    }}
                    notaEscala={t('lineal, sin truncar')}
                    nombreArchivo="ah-cmj"
                  >
                    {() => (
                      <>
                        <EjeValor unidad="cm" />
                        <EjeTiempo />
                        <MarcaTramada huecos={huecos(cmj.serie!.puntos)} etiquetar={false} />
                        <BarrasIC puntos={cmj.serie!.puntos} variableColor="--dom-R" />
                        <SerieLinea puntos={cmj.serie!.puntos} variableColor="--dom-R" forma="cuadrado" radioMarca={2.6} />
                      </>
                    )}
                  </Grafico>
                )}
              </Tarjeta>
            </div>

            <Tarjeta
              titulo={t('Asimetría bilateral')}
              subtitulo={t(
                'La banda gris es el error del test. Una diferencia dentro de ella no se presenta como hallazgo ni se colorea como alarma.',
              )}
              dominio="R"
              nivelTitulo={3}
            >
              {ultimaAsimetria && ultimaAsimetria.valor !== null ? (
                <Pila>
                  <BarraAsimetria
                    izquierdo={100}
                    derecho={100 + ultimaAsimetria.valor}
                    errorTest={ultimaAsimetria.incertidumbre?.etm ?? 3.2}
                    fuenteError={ultimaAsimetria.incertidumbre?.fuenteEtm ?? t('ETM del test')}
                    etiqueta={t('impulso concéntrico en CMJ')}
                  />
                  <BarraAsimetria
                    izquierdo={100}
                    derecho={101.4}
                    errorTest={3.2}
                    fuenteError={t('ETM del test de asimetría bilateral, 20 pares')}
                    etiqueta={t('fuerza máxima isométrica de cadera')}
                  />
                </Pila>
              ) : (
                <RegionDato estado="no_medido" titulo={t('Asimetría bilateral')} />
              )}
            </Tarjeta>

            <Tarjeta titulo={t('Perfil fuerza-velocidad')} dominio="R" nivelTitulo={3}>
              <PerfilFuerzaVelocidad puntos={puntosFv} />
            </Tarjeta>
          </div>
        )}

        {area === 'compuestas' && (
          <div className={css.seccion}>
            {/* RF-REN-009 · ACWR con sus limitaciones EN LA PROPIA INTERFAZ */}
            <Tarjeta
              titulo={t('Cociente carga aguda / carga crónica (ACWR)')}
              dominio="R"
              nivelTitulo={3}
              acciones={
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--e2)', fontSize: 'var(--texto-xs)' }}>
                  {t('ventanas')}
                  <select
                    value={ventanas}
                    onChange={(e) => setVentanas(e.target.value as typeof ventanas)}
                    aria-label={t('Ventanas del cociente')}
                    style={{
                      minHeight: 'var(--alto-control)',
                      border: '1px solid var(--linea-fuerte)',
                      borderRadius: 'var(--radio-control)',
                      background: 'var(--superficie-0)',
                      color: 'var(--texto-1)',
                      padding: '0 var(--e3)',
                    }}
                  >
                    <option value="7:28">7 : 28</option>
                    <option value="7:21">7 : 21</option>
                    <option value="3:21">3 : 21</option>
                  </select>
                </label>
              }
            >
              <div className={css.limitaciones} data-componente="limitaciones-acwr">
                <span className={css.tituloLimitaciones}>
                  <Glifo estado="atencion" tamano={12} decorativo /> {t('qué NO dice este cociente')}
                </span>
                <span className={css.etiquetaNoUmbral}>
                  <Glifo estado="riesgo" tamano={9} decorativo /> {t(ETIQUETA_ACWR)}
                </span>
                <ul className={css.listaLimitaciones}>
                  {LIMITACIONES_ACWR.map((l) => (
                    <li key={l}>{t(l)}</li>
                  ))}
                </ul>
                <p className={css.nota}>
                  {t(
                    'Cambia las ventanas en el selector de arriba y observa cómo cambia la serie: es la demostración más directa de su sensibilidad metodológica.',
                  )}
                </p>
              </div>

              {acwr.length > 0 && srpe.serie ? (
                <Grafico
                  pregunta={t('¿Cómo se relaciona la carga de esta semana con la de las últimas semanas?')}
                  preguntaEn="How does this week's load compare with the preceding weeks?"
                  unidad=""
                  dominio="R"
                  metodo={METODOS.srpe}
                  dominioX={rango}
                  dominioY={[0, 2.2]}
                  alto={190}
                  tabla={{
                    columnas: [
                      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                      { clave: 'valor', titulo: 'ACWR', tituloEn: 'ACWR', numerica: true },
                      { clave: 'agudaN', titulo: t('Días medidos en la ventana aguda'), tituloEn: 'Measured days, acute window', numerica: true },
                      { clave: 'cronicaN', titulo: t('Días medidos en la ventana crónica'), tituloEn: 'Measured days, chronic window', numerica: true },
                    ],
                    filas: acwr.map((a) => ({
                      fecha: a.fecha,
                      valor: a.valor === null ? null : Number(a.valor.toFixed(2)),
                      agudaN: a.agudaN,
                      cronicaN: a.cronicaN,
                    })),
                  }}
                  notaEscala={t('lineal, 0–2,2; ventanas {v}', { v: ventanas })}
                  supuestos={[
                    t('el cociente se calcula solo sobre días con registro; los días sin registro no valen cero'),
                    t('cuando la cobertura de la ventana crónica cae por debajo del 60 %, el valor no se emite'),
                    ...LIMITACIONES_ACWR.map((l) => t(l)),
                  ]}
                  nombreArchivo={`ah-acwr-${ventanas.replace(':', '-')}`}
                >
                  {() => {
                    const puntos: PuntoSerie[] = acwr.map((a) => ({
                      t: a.fecha,
                      medicion:
                        a.valor === null
                          ? null
                          : {
                              ...(srpe.serie!.puntos.find((p) => p.t === a.fecha)?.medicion ?? srpe.ultima!),
                              id: `acwr-${a.fecha}`,
                              variable: 'acwr',
                              unidad: '',
                              valor: a.valor,
                            },
                      interpolado: false as const,
                    }));
                    return (
                      <>
                        <EjeValor unidad="" decimales={1} />
                        <EjeTiempo />
                        <MarcaTramada
                          huecos={acwr
                            .filter((a) => a.valor === null)
                            .map((a) => ({ desde: a.fecha, hasta: a.fecha, n: 1 }))}
                          etiquetar={false}
                          altura="banda"
                        />
                        <SerieLinea puntos={puntos} variableColor="--dom-R" forma="circulo" radioMarca={1.6} />
                      </>
                    );
                  }}
                </Grafico>
              ) : (
                <RegionDato
                  estado="parcial"
                  titulo="ACWR"
                  faltan={[t('días con registro de carga interna suficientes para sostener la ventana crónica')]}
                />
              )}
            </Tarjeta>

            <Tarjeta
              titulo={t('Monotonía y strain de la última semana')}
              subtitulo={t('Cada métrica muestra su fórmula, sus entradas, cuántas faltan y qué efecto tiene esa ausencia.')}
              dominio="R"
              nivelTitulo={3}
            >
              <div className={css.rejilla}>
                <CompuestaVista titulo={t('Monotonía')} resultado={monotonia(ventanaSemanal)} />
                <CompuestaVista titulo={t('Strain')} resultado={strain(ventanaSemanal)} />
              </div>
              <ChipEvidencia
                chip={{ etiqueta: t('carga interna diaria'), ruta: `/rend?v=srpe&t=${fecha}`, dominio: 'R' }}
              />
            </Tarjeta>
          </div>
        )}
      </Pestanas>
    </div>
  );
}

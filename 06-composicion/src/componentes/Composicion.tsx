import { useMemo, useState } from 'react';
import {
  Boton,
  ChipEvidencia,
  DeltaSeguro,
  Detalle,
  EjeTiempo,
  EjeValor,
  EncabezadoSeccion,
  Formula,
  Glifo,
  Grafico,
  ListaDatos,
  METODOS,
  MarcaTramada,
  Pastilla,
  Pila,
  RegionDato,
  SerieLinea,
  Tarjeta,
  ValorMedido,
  antiguedad,
  claveMetodo,
  huecos,
  instrumentoPorId,
  num,
  rangoDe,
  soloDia,
  t,
  ultimaConValor,
  unidadLegible,
  useCursorTemporal,
  useMediciones,
  useSalvaguarda,
  useSerie,
  useSujeto,
  valoresDe,
  extensionConMargen,
  type Medicion,
  type Metodo,
  type TablaFigura,
} from '@ah/kernel';
import {
  ENTRADAS_KERR_ROSS,
  ENTRADAS_POORTMANS,
  calcularFfmi,
  calcularFmi,
  calcularIct,
  construirBiva,
  construirSomatotipos,
  evaluarFraccionamiento,
  gerCunningham,
  poblacionBiva,
  type ResultadoDerivado,
} from '../dominio';
import { Biva } from './Biva';
import { Somatocarta } from './Somatocarta';
import css from './Composicion.module.css';

/**
 * Bloque 06 · Composicion corporal.
 *
 * La regla que ordena todo el modulo: DXA, bioimpedancia y pliegues NO son
 * el mismo dato. Sus series estan separadas por codigo, el conmutador de
 * metodo no las funde y la comparacion entre metodos esta bloqueada.
 */

const METODOS_FFM: { metodo: Metodo; instrumentoId: string; etiqueta: string }[] = [
  { metodo: METODOS.dxa, instrumentoId: 'hologic-horizon-a', etiqueta: 'DXA' },
  { metodo: METODOS.bia, instrumentoId: 'inbody-770', etiqueta: 'Bioimpedancia' },
  // RF-CMP-001 · antropometria ISAK, perfil restringido y completo, con su
  // evaluador, su nivel ISAK y el ETM del evaluador almacenado y mostrado.
  { metodo: METODOS.isakRestringido, instrumentoId: 'cineantropometria-isak', etiqueta: 'Pliegues ISAK' },
];

/* ------------------------------------------------------------------ */

function TarjetaDerivado({
  titulo,
  resultado,
  decimales = 2,
}: {
  titulo: string;
  resultado: ResultadoDerivado;
  decimales?: number;
}) {
  return (
    <div
      className={css.indice}
      data-derivado={titulo}
      data-calculado={resultado.tipo === 'calculado' ? 'true' : 'false'}
    >
      <span className={css.tituloIndice}>{titulo}</span>
      {resultado.tipo === 'calculado' ? (
        <>
          <span className={css.valorIndice} data-dato="valor">
            {num(resultado.magnitud.valor, decimales)}
            <span className={css.unidadIndice} data-dato="unidad">
              {unidadLegible(resultado.magnitud.unidad)}
            </span>
          </span>
          <span className={css.tituloIndice}>
            {t('IC 95 %')} {num(resultado.magnitud.valor - 1.96 * resultado.magnitud.u, decimales)}–
            {num(resultado.magnitud.valor + 1.96 * resultado.magnitud.u, decimales)}
          </span>
        </>
      ) : (
        <>
          {/* No se estima en silencio: se declara lo que falta y cuánto falta. */}
          <span className={css.recuento} data-dato="faltantes">
            <Glifo estado="insuficiente" tamano={10} decorativo />
            {t('faltan {n} de {total} entradas: no se calcula', {
              n: resultado.faltan.length,
              total: resultado.entradas.length,
            })}
          </span>
          <ul className={css.faltantes}>
            {resultado.faltan.map((f) => (
              <li key={f.clave}>
                {f.etiqueta} ({unidadLegible(f.unidad)})
              </li>
            ))}
          </ul>
        </>
      )}

      <Detalle resumen={t('fórmula, entradas y supuestos')}>
        <Formula>{resultado.formula}</Formula>
        <ListaDatos
          items={resultado.entradas.map((e) => ({
            termino: e.etiqueta,
            valor:
              e.medicion && e.medicion.valor !== null ? (
                <ValorMedido
                  medicion={e.medicion}
                  tamano="sm"
                  mostrarMetodo={false}
                  mostrarIncertidumbre={false}
                />
              ) : (
                <ValorMedido medicion={null} tamano="sm" mostrarMetodo={false} mostrarIncertidumbre={false} />
              ),
          }))}
        />
        <ul className={css.faltantes}>
          {resultado.supuestos.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Detalle>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function SerieMetodo({
  metodo,
  instrumentoId,
  etiqueta,
  sujetoId,
}: {
  metodo: Metodo;
  instrumentoId: string;
  etiqueta: string;
  sujetoId: string | null;
}) {
  const fecha = useCursorTemporal((s) => s.fecha);
  const serie = useSerie({
    sujetoId,
    dominio: 'C',
    variable: 'ffm',
    metodo,
    pregunta: t('¿Cómo evoluciona la masa libre de grasa medida por {m}?', { m: etiqueta }),
  });
  const instrumento = instrumentoPorId(instrumentoId);

  const tabla: TablaFigura = useMemo(
    () => ({
      columnas: [
        { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
        { clave: 'valor', titulo: t('Masa libre de grasa'), tituloEn: 'Fat-free mass', numerica: true },
        { clave: 'etm', titulo: t('ETM'), tituloEn: 'TEM', numerica: true },
        { clave: 'metodo', titulo: t('Método'), tituloEn: 'Method' },
        { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
      ],
      filas: (serie.serie?.puntos ?? []).map((p) => ({
        fecha: p.t,
        valor: p.medicion?.valor ?? null,
        etm: p.medicion?.incertidumbre?.etm ?? null,
        metodo: metodo.nombre,
        estado: p.medicion === null ? t('estado.no_medido') : t('sem.normal'),
      })),
    }),
    [serie.serie, metodo],
  );

  if (!serie.serie) {
    return (
      <Tarjeta titulo={etiqueta} dominio="C" nivelTitulo={3}>
        <RegionDato
          estado={serie.estado === 'completo' ? 'parcial' : serie.estado}
          titulo={etiqueta}
          motivo={serie.motivo}
          remedio={serie.remedio}
          rutaSolicitud={serie.rutaSolicitud}
          bloqueoEstructural={serie.bloqueoEstructural}
          onReintentar={serie.recargar}
          accion={{ texto: t('Registrar la primera medición'), ruta: '/registro' }}
          queSeMide={t('la masa libre de grasa es la fracción del peso que no es tejido adiposo.')}
          paraQue={[
            t('calcular el gasto energético en reposo sobre una masa medida, no estimada'),
            t('seguir la trayectoria del atleta sin mezclar métodos'),
          ]}
          filas={2}
        />
      </Tarjeta>
    );
  }

  const ultima = serie.ultima;
  const anterior = serie.serie.puntos.filter((p) => p.medicion?.valor != null).at(-2)?.medicion ?? null;

  return (
    <Tarjeta dominio="C" nivelTitulo={3} className={css.indice}>
      <div className={css.cabeceraMetodo}>
        <span className={css.nombreMetodo}>{etiqueta}</span>
        <span className={css.metaMetodo}>
          {instrumento?.nombre}
          {instrumento?.calibracion && (
            <>
              {' · '}
              {t('calibrado el {f}, vence el {v}', {
                f: instrumento.calibracion.ultima,
                v: instrumento.calibracion.vence,
              })}
            </>
          )}
        </span>
      </div>

      <Grafico
        pregunta={serie.serie.pregunta}
        preguntaEn={`How does fat-free mass measured by ${etiqueta} change over time?`}
        unidad="kg"
        dominio="C"
        metodo={metodo}
        nombreInstrumento={instrumento?.nombre}
        dominioX={[serie.serie.puntos[0]?.t ?? fecha, serie.serie.puntos.at(-1)?.t ?? fecha]}
        dominioY={extensionConMargen(valoresDe(serie.serie.puntos), 0.2)}
        alto={150}
        tabla={tabla}
        notaEscala={t('lineal, sin truncar')}
        supuestos={[
          t('serie exclusiva del método {m}: no se combina con ningún otro', { m: metodo.nombre }),
          t('los puntos de baja confianza se muestran aparte y no entran en el trazo'),
        ]}
        nombreArchivo={`ah-ffm-${metodo.id}`}
      >
        {() => (
          <>
            <EjeValor unidad="kg" />
            <EjeTiempo />
            <MarcaTramada huecos={huecos(serie.serie!.puntos)} etiquetar={false} />
            <SerieLinea puntos={serie.serie!.puntos} variableColor="--dom-C" forma="circulo" radioMarca={3} />
          </>
        )}
      </Grafico>

      <Pila>
        <ValorMedido
          medicion={ultima}
          etiqueta={t('última medición')}
          tamano="lg"
          hoy={fecha}
          umbralCaducidadDias={90}
          nombreInstrumento={instrumento?.nombre}
        />
        {/* RF-CMP-008 · si la diferencia no supera el ETM, no es un cambio. */}
        <DeltaSeguro antes={anterior} despues={ultima} />
      </Pila>

      {serie.bajaConfianza.length > 0 && (
        <RegionDato
          estado="baja_confianza"
          motivo={t(
            '{n} medición(es) marcadas de baja confianza: se muestran, pero no forman parte de la serie longitudinal',
            { n: serie.bajaConfianza.length },
          )}
        >
          <Pila>
            {serie.bajaConfianza.map((m) => (
              <div key={m.id}>
                <ValorMedido medicion={m} tamano="sm" hoy={fecha} umbralCaducidadDias={90} />
                {m.notas && <p className={css.metaMetodo}>{m.notas}</p>}
              </div>
            ))}
          </Pila>
        </RegionDato>
      )}
    </Tarjeta>
  );
}

/* ------------------------------------------------------------------ */

function Trazabilidad({ medicion }: { medicion: Medicion | null }) {
  const fecha = useCursorTemporal((s) => s.fecha);
  if (!medicion) {
    return <RegionDato estado="no_medido" motivo={t('no hay medición seleccionada que trazar')} />;
  }
  const instrumento = medicion.instrumentoId ? instrumentoPorId(medicion.instrumentoId) : undefined;
  return (
    <div className={css.trazabilidad} data-componente="trazabilidad">
      {[
        { e: t('med.evaluador'), v: medicion.autorId },
        { e: t('med.instrumento'), v: instrumento?.nombre ?? t('estado.no_medido') },
        { e: t('med.metodo'), v: `${medicion.metodo.nombre}${medicion.metodo.version ? ` · ${medicion.metodo.version}` : ''}` },
        { e: t('fecha de medición'), v: `${soloDia(medicion.fechaMedicion)} (${antiguedad(medicion.fechaMedicion, fecha)})` },
        { e: t('fecha de registro'), v: soloDia(medicion.fechaRegistro) },
        { e: t('versión de esquema'), v: medicion.versionEsquema },
        { e: t('origen'), v: t(`med.origen.${medicion.origen}`) },
        {
          e: t('calibración del instrumento'),
          v: instrumento?.calibracion
            ? t('{f} → vence {v}', { f: instrumento.calibracion.ultima, v: instrumento.calibracion.vence })
            : t('estado.no_medido'),
        },
      ].map((c) => (
        <div className={css.trazaCampo} key={c.e}>
          <span className={css.trazaEtiqueta}>{c.e}</span>
          <span className={css.trazaValor}>{c.v}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaComposicion() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const sujeto = useSujeto((s) => s.sujeto);
  const fecha = useCursorTemporal((s) => s.fecha);
  const salvaguardaActiva = useSalvaguarda((s) => s.activa);
  const via = useSalvaguarda((s) => s.via);
  const [metodoActivo, setMetodoActivo] = useState<string>(claveMetodo(METODOS.dxa));

  const todas = useMediciones({ sujetoId, dominio: 'C', todoElHistorico: false });

  const de = (variable: string, metodo?: Metodo): Medicion[] =>
    todas.mediciones.filter(
      (m) => m.variable === variable && (metodo === undefined || claveMetodo(m.metodo) === claveMetodo(metodo)),
    );

  const talla = ultimaConValor(de('talla'));
  const peso = ultimaConValor(de('peso'));
  const cintura = ultimaConValor(de('perimetro_cintura'));
  const ffmDelMetodo = ultimaConValor(
    todas.mediciones.filter((m) => m.variable === 'ffm' && claveMetodo(m.metodo) === metodoActivo),
  );

  const somatotipos = useMemo(
    () => construirSomatotipos(de('endomorfia'), de('mesomorfia'), de('ectomorfia')),
    [todas.mediciones],
  );
  const biva = useMemo(() => construirBiva(de('r_h'), de('xc_h')), [todas.mediciones]);
  const poblacion = poblacionBiva(sujeto?.sexo ?? 'femenino');

  const disponibles = useMemo(
    () => new Set(todas.mediciones.filter((m) => m.valor !== null).map((m) => m.variable)),
    [todas.mediciones],
  );
  const kerrRoss = evaluarFraccionamiento('Kerr-Ross', disponibles);
  const poortmans = evaluarFraccionamiento('Poortmans', disponibles);

  const dmo = useSerie({
    sujetoId,
    dominio: 'C',
    variable: 'dmo',
    metodo: METODOS.dxa,
    pregunta: t('¿Cómo evoluciona la densidad mineral ósea?'),
    rangoReferencia: rangoDe('dmo'),
  });
  const zScore = ultimaConValor(de('dmo_zscore', METODOS.dxa));
  const masaGrasa = ultimaConValor(de('masa_grasa_pct', METODOS.dxa));

  if (todas.estado === 'sin_permiso' || todas.estado === 'cargando' || todas.estado === 'error') {
    return (
      <RegionDato
        estado={todas.estado}
        titulo={t('Composición corporal')}
        motivo={todas.motivo}
        rutaSolicitud={todas.rutaSolicitud}
        bloqueoEstructural={todas.bloqueoEstructural}
        onReintentar={todas.recargar}
        filas={4}
      />
    );
  }

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Composición corporal')}
        descripcion={t(
          'Antropometría ISAK, bioimpedancia y DXA. Tres métodos, tres series separadas: sus valores no son intercambiables y la plataforma no los mezcla.',
        )}
      />

      {/* RF-CMP-010 · salvaguarda: ningún objetivo numérico mientras esté activa */}
      {salvaguardaActiva && (
        <div className={css.salvaguarda} data-componente="salvaguarda-composicion">
          <span className={css.salvaguardaTitulo}>
            <Glifo dominio="P" tamano={13} decorativo /> {t('salv.activa')}
          </span>
          <p>
            {t(
              'Este módulo no muestra objetivos de peso ni de grasa corporal, ni presenta ningún valor como meta a alcanzar. Los datos siguen visibles para el seguimiento clínico; lo que desaparece es el objetivo.',
            )}
          </p>
          <p>
            <strong>{t('salv.derivacion')}:</strong> {via.titulo} · {via.telefono} ({via.entidad},{' '}
            {via.horario})
          </p>
        </div>
      )}

      {/* RF-CMP-007 · comparación entre métodos bloqueada por código */}
      <Tarjeta
        titulo={t('Masa libre de grasa por método')}
        subtitulo={t(
          'Tres series separadas. El conmutador elige cuál se usa para los derivados; no funde las series ni permite restarlas entre sí.',
        )}
        nivelTitulo={2}
        dominio="C"
      >
        <p className={css.avisoMetodos} role="note">
          <Glifo estado="riesgo" tamano={13} decorativo />
          <span>
            {t(
              'DXA, bioimpedancia y pliegues estiman la misma magnitud con supuestos distintos. Una diferencia entre dos de ellos no es un cambio del atleta: es la diferencia entre dos métodos. La plataforma bloquea por código el cálculo de esa diferencia.',
            )}
          </span>
        </p>

        <div className={css.rejillaMetodos}>
          {METODOS_FFM.map((m) => (
            <SerieMetodo key={claveMetodo(m.metodo)} {...m} sujetoId={sujetoId} />
          ))}
        </div>

        <Detalle resumen={t('¿por qué no puedo comparar DXA con bioimpedancia?')}>
          <p>
            {t(
              'Cada método parte de un modelo distinto del cuerpo. DXA separa tres compartimentos por atenuación de rayos X; la bioimpedancia estima el agua corporal a partir de la conductividad y la convierte en masa libre de grasa con una ecuación de población; los pliegues estiman la densidad corporal a partir del tejido adiposo subcutáneo. Sus errores no son intercambiables ni tienen el mismo signo.',
            )}
          </p>
          <DeltaSeguro
            antes={ultimaConValor(de('ffm', METODOS.dxa))}
            despues={ultimaConValor(de('ffm', METODOS.bia))}
          />
        </Detalle>
      </Tarjeta>

      {/* RF-CMP-006 · índices derivados con fórmula y entradas a un clic */}
      <Tarjeta
        titulo={t('Índices derivados')}
        subtitulo={t(
          'Cada índice declara su fórmula, sus entradas y el recuento de las que faltan. Si falta una entrada, el índice no se estima: se declara que no puede calcularse.',
        )}
        nivelTitulo={2}
        dominio="C"
        acciones={
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--e2)', fontSize: 'var(--texto-xs)' }}>
            {t('método de la FFM')}
            <select
              value={metodoActivo}
              onChange={(e) => setMetodoActivo(e.target.value)}
              aria-label={t('Método de la masa libre de grasa usado en los derivados')}
              style={{
                minHeight: 'var(--alto-control)',
                border: '1px solid var(--linea)',
                borderRadius: 'var(--radio-control)',
                background: 'var(--superficie-0)',
                color: 'var(--texto-1)',
                padding: '0 var(--e3)',
              }}
            >
              {METODOS_FFM.map((m) => (
                <option key={claveMetodo(m.metodo)} value={claveMetodo(m.metodo)}>
                  {m.etiqueta}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <div className={css.indices}>
          <TarjetaDerivado titulo="FFMI" resultado={calcularFfmi(ffmDelMetodo, talla)} />
          <TarjetaDerivado titulo="FMI" resultado={calcularFmi(peso, ffmDelMetodo, talla)} />
          <TarjetaDerivado titulo="ICT" resultado={calcularIct(cintura, talla)} />
          <TarjetaDerivado titulo={t('GER · Cunningham')} resultado={gerCunningham(ffmDelMetodo)} decimales={0} />
        </div>
      </Tarjeta>

      {/* RF-CMP-004 · fraccionamiento con su ecuación y sus supuestos */}
      <Tarjeta
        titulo={t('Fraccionamiento en masas')}
        subtitulo={t(
          'Kerr-Ross exige el perfil ISAK completo; Poortmans, siete medidas. La plataforma comprueba las entradas antes de calcular y nunca completa las que faltan.',
        )}
        nivelTitulo={2}
        dominio="C"
      >
        <div className={css.indices}>
          {[kerrRoss, poortmans].map((f) => (
            <div key={f.ecuacion} className={css.indice} data-fraccionamiento={f.ecuacion}>
              <span className={css.tituloIndice}>{f.ecuacion}</span>
              {f.puedeCalcular ? (
                <Pastilla estado="normal">{t('entradas completas')}</Pastilla>
              ) : (
                <span className={css.recuento} data-dato="faltantes">
                  <Glifo estado="insuficiente" tamano={10} decorativo />
                  {t('{n} de {total} medidas ISAK sin registrar: no se calcula', {
                    n: f.faltantes.length,
                    total: f.requeridas.length,
                  })}
                </span>
              )}
              <Detalle resumen={t('ecuación, entradas y supuestos')}>
                <Formula>{f.formula}</Formula>
                <p>
                  <strong>{t('presentes')}:</strong> {f.presentes.join(', ') || t('ninguna')}
                </p>
                <p>
                  <strong>{t('faltan')}:</strong> {f.faltantes.join(', ') || t('ninguna')}
                </p>
                <ul className={css.faltantes}>
                  {f.supuestos.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </Detalle>
            </div>
          ))}
        </div>
        <p className={css.metaMetodo}>
          {t(
            'El perfil ISAK completo consta de {n} medidas; el restringido, de las que este centro registra de forma rutinaria.',
            { n: ENTRADAS_KERR_ROSS.length },
          )}{' '}
          {t('Poortmans exige {n}.', { n: ENTRADAS_POORTMANS.length })}
        </p>
      </Tarjeta>

      {/* RF-CMP-005 · somatotipo */}
      {somatotipos.length > 0 ? (
        <Tarjeta titulo={t('Somatotipo de Heath-Carter')} nivelTitulo={2} dominio="C">
          <Somatocarta puntos={somatotipos} />
        </Tarjeta>
      ) : (
        <RegionDato
          estado="primera_vez"
          titulo={t('Somatotipo de Heath-Carter')}
          queSeMide={t('el somatotipo describe la forma corporal en tres componentes.')}
          paraQue={[t('situar la morfología frente a la referencia del propio deporte')]}
          accion={{ texto: t('Registrar el perfil ISAK'), ruta: '/registro' }}
        />
      )}

      {/* RF-CMP-002 · BIVA */}
      {biva.length > 0 ? (
        <Tarjeta titulo={t('Vector de bioimpedancia (BIVA)')} nivelTitulo={2} dominio="C">
          <Biva puntos={biva} poblacion={poblacion} />
        </Tarjeta>
      ) : (
        <RegionDato estado="vacio" titulo={t('Vector de bioimpedancia (BIVA)')} />
      )}

      {/* RF-CMP-003 · DXA */}
      <Tarjeta
        titulo={t('DXA · masa grasa, masa magra y densidad mineral ósea')}
        subtitulo={t('En menores de 50 años la DMO se interpreta con Z-score frente a población de igual edad y sexo, no con T-score.')}
        nivelTitulo={2}
        dominio="C"
      >
        <div className={css.indices}>
          <div className={css.indice}>
            <span className={css.tituloIndice}>{t('Masa grasa')}</span>
            <ValorMedido
              medicion={masaGrasa}
              tamano="lg"
              hoy={fecha}
              umbralCaducidadDias={200}
              nombreInstrumento="Hologic Horizon A"
            />
          </div>
          <div className={css.indice}>
            <span className={css.tituloIndice}>{t('Z-score de DMO')}</span>
            <ValorMedido
              medicion={zScore}
              rango={{ min: -2, max: 2, fuente: 'PENDIENTE_VERIFICAR · criterio de Z-score en población joven', poblacion: 'general' }}
              tamano="lg"
              hoy={fecha}
              umbralCaducidadDias={200}
            />
          </div>
        </div>

        {dmo.serie && (
          <Grafico
            pregunta={dmo.serie.pregunta}
            preguntaEn="How does bone mineral density change over time?"
            unidad="g/cm2"
            dominio="C"
            metodo={METODOS.dxa}
            nombreInstrumento="Hologic Horizon A"
            dominioX={[dmo.serie.puntos[0]?.t ?? fecha, dmo.serie.puntos.at(-1)?.t ?? fecha]}
            dominioY={extensionConMargen(valoresDe(dmo.serie.puntos), 0.25)}
            alto={160}
            /* RF-CMP-012 · alternativa tabular siempre en el DOM; la exportacion
               sale con fondo blanco y etiquetas en ingles. */
            tabla={{
              columnas: [
                { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                { clave: 'valor', titulo: t('Densidad mineral ósea'), tituloEn: 'Bone mineral density', numerica: true },
                { clave: 'instrumento', titulo: t('Instrumento'), tituloEn: 'Instrument' },
              ],
              filas: dmo.serie.puntos.map((p) => ({
                fecha: p.t,
                valor: p.medicion?.valor ?? null,
                instrumento: 'Hologic Horizon A',
              })),
            }}
            notaEscala={t('lineal, sin truncar')}
            supuestos={[t('las tres exploraciones proceden del mismo densitómetro y del mismo protocolo')]}
            nombreArchivo="ah-dmo"
          >
            {() => (
              <>
                <EjeValor unidad="g/cm2" decimales={3} />
                <EjeTiempo />
                <MarcaTramada huecos={huecos(dmo.serie!.puntos)} etiquetar={false} />
                <SerieLinea puntos={dmo.serie!.puntos} variableColor="--dom-C" forma="rombo" radioMarca={3.4} />
              </>
            )}
          </Grafico>
        )}
      </Tarjeta>

      {/* RF-CMP-011 · trazabilidad completa por medición */}
      <Tarjeta
        titulo={t('Trazabilidad de la última medición')}
        subtitulo={t('Evaluador, instrumento, fecha y versión de protocolo. Las correcciones se registran como enmienda: el valor anterior permanece consultable.')}
        nivelTitulo={2}
        dominio="C"
        acciones={
          <ChipEvidencia chip={{ etiqueta: t('registro de auditoría'), ruta: '/consent?panel=auditoria', dominio: 'C' }} />
        }
      >
        <Trazabilidad medicion={ffmDelMetodo} />
        {todas.mediciones.some((m) => m.enmiendaDe) && (
          <div className={css.historialEnmienda}>
            <strong>{t('med.enmienda')}</strong>
            {todas.mediciones
              .filter((m) => m.enmiendaDe)
              .map((m) => (
                <span key={m.id}>
                  {t('{v} enmendada el {f}: {motivo}', {
                    v: m.variable,
                    f: soloDia(m.fechaRegistro),
                    motivo: m.notas ?? '',
                  })}
                </span>
              ))}
          </div>
        )}
      </Tarjeta>

      <Tarjeta titulo={t('Cómo se lee este módulo')} nivelTitulo={2} tono="hundida">
        <ListaDatos
          items={[
            { termino: t('métodos'), valor: t('DXA, bioimpedancia y pliegues, en series separadas por código') },
            { termino: t('cambio'), valor: t('solo se presenta como cambio lo que supera el ETM del evaluador') },
            { termino: t('huecos'), valor: t('los tramos sin medición se dibujan tramados y nunca se interpolan') },
            { termino: t('baja confianza'), valor: t('visible y marcada, fuera de la serie longitudinal') },
            {
              termino: t('objetivos'),
              valor: salvaguardaActiva
                ? t('ocultos mientras la salvaguarda esté activa')
                : t('este módulo no presenta metas de peso ni de grasa como logro'),
            },
          ]}
        />
        <Boton variante="sutil" tamano="sm" onClick={() => window.print()}>
          {t('Imprimir con fondo blanco')}
        </Boton>
      </Tarjeta>
    </div>
  );
}

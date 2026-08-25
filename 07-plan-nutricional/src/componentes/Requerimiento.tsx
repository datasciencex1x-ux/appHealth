import {
  Detalle,
  Formula,
  Glifo,
  ListaDatos,
  RegionDato,
  Tarjeta,
  ValorMedido,
  intervalo,
  num,
  t,
  unidadLegible,
  useSalvaguarda,
  type Medicion,
} from '@ah/kernel';
import {
  REGLA_MACROS_DEFECTO,
  calcularRequerimiento,
  distribuirMacros,
  type EntradaGastoSesion,
  type ReglaMacros,
} from '../dominio';
import css from './Plan.module.css';

/**
 * 07 · a · Requerimiento (RF-NUT-001 a RF-NUT-005).
 *
 * El aviso de que el GET NO es un objetivo de ingesta es permanente y no
 * descartable: es la diferencia entre una estimacion de gasto y una meta.
 */
export function Requerimiento({
  ffm,
  peso,
  entrada,
  regla = REGLA_MACROS_DEFECTO,
  cargaExterna,
  onCambiarRegla,
}: {
  ffm: Medicion | null;
  peso: Medicion | null;
  entrada: EntradaGastoSesion;
  regla?: ReglaMacros;
  cargaExterna: number | null;
  onCambiarRegla?(r: ReglaMacros): void;
}) {
  const req = calcularRequerimiento(ffm, entrada);

  return (
    <div className={css.seccion}>
      {/* RF-NUT-005 · aviso permanente */}
      <p className={css.avisoGet} role="note" data-componente="aviso-get">
        <Glifo estado="atencion" tamano={13} decorativo />
        <span>
          <strong>{t('el GET no es un objetivo de ingesta.')}</strong>{' '}
          {t(
            'Es una estimación del gasto, con su propio error. La disponibilidad energética se calcula sobre la ingesta REGISTRADA, nunca sobre el plan.',
          )}
        </span>
      </p>

      {req.tipo === 'sin_ffm_medida' ? (
        <RegionDato
          estado="parcial"
          titulo={t('Requerimiento energético')}
          faltan={[req.queHaceFalta]}
          motivo={req.motivo}
        >
          <p className={css.aviso} data-componente="sin-ffm">
            {t(
              'La ecuación de Cunningham exige masa libre de grasa medida. Estimarla a partir del peso convertiría el resultado en otra cosa sin avisar, así que el módulo no la calcula.',
            )}
          </p>
        </RegionDato>
      ) : (
        <>
          <Tarjeta
            titulo={t('Gasto energético del día')}
            subtitulo={t('El intervalo hereda el error de la FFM medida, del factor de actividad y del gasto de sesión.')}
            dominio="C"
            nivelTitulo={3}
          >
            <div className={css.tarjetasRequerimiento}>
              <div className={css.bloqueValor} data-bloque="ger">
                <span className={css.etiquetaBloque}>{t('GER · Cunningham')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(req.ger.valor, 0)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    {unidadLegible('kcal')}
                  </span>
                </span>
                <span className={css.intervaloBloque}>± {num(req.ger.u, 0)} kcal</span>
              </div>
              <div className={css.bloqueValor} data-bloque="factor">
                <span className={css.etiquetaBloque}>{t('factor de actividad')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(req.factorActividad.valor, 2)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    ×
                  </span>
                </span>
                <span className={css.intervaloBloque}>± {num(req.factorActividad.u, 2)}</span>
              </div>
              <div className={css.bloqueValor} data-bloque="sesion">
                <span className={css.etiquetaBloque}>{t('gasto de la sesión')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(req.gastoSesion.valor, 0)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    {unidadLegible('kcal')}
                  </span>
                </span>
                <span className={css.intervaloBloque}>{req.metodoGasto}</span>
              </div>
              <div className={css.bloqueValor} data-bloque="get">
                <span className={css.etiquetaBloque}>{t('GET estimado')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(req.get.valor, 0)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    {unidadLegible('kcal')}
                  </span>
                </span>
                <span className={css.intervaloBloque} data-dato="ic95">
                  {t('IC 95 %')} {intervalo(req.ic, 0)} kcal
                </span>
              </div>
            </div>

            <Detalle resumen={t('fórmula, entradas y propagación del error')}>
              <Formula>{req.formula}</Formula>
              <ListaDatos
                items={[
                  {
                    termino: t('FFM medida'),
                    valor: <ValorMedido medicion={ffm} tamano="sm" mostrarIncertidumbre={false} />,
                  },
                  {
                    termino: t('masa corporal'),
                    valor: <ValorMedido medicion={peso} tamano="sm" mostrarIncertidumbre={false} mostrarMetodo={false} />,
                  },
                  { termino: t('duración de la sesión'), valor: entrada.duracionMin === null ? t('estado.no_medido') : `${entrada.duracionMin} min` },
                  { termino: t('FC media de la sesión'), valor: entrada.fcMedia === null ? t('estado.no_medido') : `${entrada.fcMedia} lpm` },
                  { termino: t('carga externa del día'), valor: cargaExterna === null ? t('estado.no_medido') : `${num(cargaExterna, 0)} u.a.` },
                ]}
              />
              <ul>
                {req.supuestos.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Detalle>
          </Tarjeta>

          <DistribucionMacrosVista
            getKcal={req.get.valor}
            pesoKg={peso?.valor ?? null}
            cargaExterna={cargaExterna}
            regla={regla}
            onCambiarRegla={onCambiarRegla}
          />
        </>
      )}
    </div>
  );
}

function DistribucionMacrosVista({
  getKcal,
  pesoKg,
  cargaExterna,
  regla,
  onCambiarRegla,
}: {
  getKcal: number;
  pesoKg: number | null;
  cargaExterna: number | null;
  regla: ReglaMacros;
  onCambiarRegla?(r: ReglaMacros): void;
}) {
  const salvaguardaActiva = useSalvaguarda((s) => s.activa);
  const via = useSalvaguarda((s) => s.via);

  /**
   * §5 · La distribucion de macronutrientes ES un objetivo numerico. Con la
   * salvaguarda activa desaparece por completo: no se atenua, no se colapsa,
   * no queda «a un clic». La regla sigue consultable porque es metodologia,
   * no una meta.
   */
  if (salvaguardaActiva) {
    return (
      <Tarjeta
        titulo={t('Distribución de macronutrientes')}
        dominio="C"
        nivelTitulo={3}
      >
        <p className={css.avisoGet} role="status" data-componente="macros-ocultos">
          <Glifo dominio="P" tamano={13} decorativo />
          <span>
            <strong>{t('objetivos numéricos retirados.')}</strong>{' '}
            {t(
              'Mientras la salvaguarda esté activa, esta plataforma no muestra gramos objetivo ni kilocalorías objetivo en ninguna vista, tampoco en la del profesional. El seguimiento continúa; la meta numérica no.',
            )}{' '}
            <strong>
              {via.titulo} · {via.telefono}
            </strong>{' '}
            ({via.entidad}, {via.horario})
          </span>
        </p>
        <Detalle resumen={t('regla de asignación (metodología, sin cifras del atleta)')}>
          <ListaDatos
            items={[
              ...regla.choPorCarga.map((tr) => ({
                termino: `${t('carga ≥')} ${tr.cargaMinima} u.a.`,
                valor: `${tr.gPorKg} g/kg · ${tr.etiqueta}`,
              })),
              { termino: t('proteína'), valor: `${regla.proteinaGPorKg} g/kg constante` },
              { termino: t('grasa'), valor: t('por resto del GET') },
              { termino: t('autoría de la regla'), valor: `${regla.autorId} · ${regla.fecha}` },
            ]}
          />
        </Detalle>
      </Tarjeta>
    );
  }

  if (pesoKg === null) {
    return (
      <RegionDato
        estado="parcial"
        titulo={t('Distribución de macronutrientes')}
        faltan={[t('masa corporal medida')]}
        motivo={t('la asignación por gramos por kilo exige una masa corporal medida.')}
      />
    );
  }

  const d = distribuirMacros(getKcal, pesoKg, cargaExterna, regla);

  return (
    <Tarjeta
      titulo={t('Distribución de macronutrientes frente a la carga real del día')}
      subtitulo={t('La regla de asignación es visible y editable por el nutricionista.')}
      dominio="C"
      nivelTitulo={3}
      acciones={
        onCambiarRegla && (
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--e2)', fontSize: 'var(--texto-xs)' }}>
            {t('proteína g/kg')}
            <input
              type="number"
              step="0.1"
              min="1"
              max="3"
              value={regla.proteinaGPorKg}
              aria-label={t('Proteína en gramos por kilo de masa corporal')}
              onChange={(e) =>
                onCambiarRegla({ ...regla, proteinaGPorKg: Number(e.target.value) })
              }
              style={{
                width: 80,
                minHeight: 'var(--alto-control)',
                border: '1px solid var(--linea-fuerte)',
                borderRadius: 'var(--radio-control)',
                background: 'var(--superficie-0)',
                color: 'var(--texto-1)',
                padding: '0 var(--e3)',
                fontFamily: 'var(--fuente-datos)',
              }}
            />
          </label>
        )
      }
    >
      <div className={css.macros} data-componente="macros">
        <div className={css.macro} data-macro="cho">
          <span className={css.etiquetaBloque}>{t('hidrato de carbono')}</span>
          <span className={css.cifraBloque} data-dato="valor">
            {num(d.cho.gramos, 0)}
            <span className={css.unidadBloque} data-dato="unidad">
              g
            </span>
          </span>
          <span className={css.intervaloBloque}>
            {num(d.cho.gPorKg, 1)} g/kg · {num(d.cho.kcal, 0)} kcal
          </span>
          <span className={css.reglaMacro}>{d.cho.regla}</span>
        </div>

        <div className={css.macro} data-macro="proteina">
          <span className={css.etiquetaBloque}>{t('proteína')}</span>
          <span className={css.cifraBloque} data-dato="valor">
            {num(d.proteina.gramos, 0)}
            <span className={css.unidadBloque} data-dato="unidad">
              g
            </span>
          </span>
          <span className={css.intervaloBloque}>
            {num(d.proteina.gPorKg, 1)} g/kg · {num(d.proteina.kcal, 0)} kcal
          </span>
          <span className={css.reglaMacro}>{d.proteina.regla}</span>
        </div>

        <div className={css.macro} data-macro="grasa">
          <span className={css.etiquetaBloque}>{t('grasa')}</span>
          {'imposible' in d.grasa ? (
            <>
              <span className={css.declaracion}>
                <Glifo estado="riesgo" tamano={10} decorativo /> {t('la regla no deja resto')}
              </span>
              <span className={css.reglaMacro}>{d.grasa.imposible}</span>
            </>
          ) : (
            <>
              <span className={css.cifraBloque} data-dato="valor">
                {num(d.grasa.gramos, 0)}
                <span className={css.unidadBloque} data-dato="unidad">
                  g
                </span>
              </span>
              <span className={css.intervaloBloque}>{num(d.grasa.kcal, 0)} kcal</span>
              <span className={css.reglaMacro}>{d.grasa.regla}</span>
            </>
          )}
        </div>
      </div>

      <Detalle resumen={t('regla de asignación completa')}>
        <ListaDatos
          items={[
            ...regla.choPorCarga.map((tr) => ({
              termino: `${t('carga ≥')} ${tr.cargaMinima} u.a.`,
              valor: `${tr.gPorKg} g/kg · ${tr.etiqueta}`,
            })),
            { termino: t('proteína'), valor: `${regla.proteinaGPorKg} g/kg constante` },
            { termino: t('grasa'), valor: t('por resto del GET') },
            { termino: t('autoría de la regla'), valor: `${regla.autorId} · ${regla.fecha}` },
          ]}
        />
      </Detalle>
    </Tarjeta>
  );
}

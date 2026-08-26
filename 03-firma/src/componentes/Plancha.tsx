import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BarrasIC,
  Boton,
  ChipEvidencia,
  CursorGrafico,
  DeltaSeguro,
  EjeTiempo,
  EnvoltorioTabla,
  EjeValor,
  EncabezadoSeccion,
  EtiquetaDirecta,
  Glifo,
  Grafico,
  Interruptor,
  MARGEN_DEFECTO,
  MarcaTramada,
  METODOS,
  Pastilla,
  RegionAnuncio,
  RegionDato,
  SerieBarras,
  SerieLinea,
  Tabla,
  Tarjeta,
  UMBRAL_DISPONIBILIDAD_ENERGETICA,
  ValorMedido,
  clasificar,
  descargarCsv,
  extensionConMargen,
  fechaLegible,
  huecos,
  num,
  prepararSvgCompuesto,
  rangoDe,
  serializarSvg,
  soloDia,
  t,
  tFig,
  unidadLegible,
  valoresDe,
  useAnuncio,
  useCursorTemporal,
  useGrafico,
  useMediciones,
  useSerie,
  useSujeto,
  type EstadoSemantico,
  type Medicion,
  type PuntoSerie,
  type TablaFigura,
} from '@ah/kernel';
import {
  METODO_CARGA_SEMANAL,
  agregarPorSemana,
  detectarVinculos,
  senalesNotables,
  serieSemanal,
  type ClavePlancha,
  type SenalNotable,
  type VinculoEvidencia,
} from '../dominio';
import css from './Plancha.module.css';

/**
 * Bloque 03 · «La plancha».
 *
 * Cuatro dominios sobre UN eje temporal. La alineacion al pixel no se ajusta
 * a mano: las cuatro planchas comparten margen y dominio X, de modo que la
 * unica escala de tiempo posible es la misma para todas.
 *
 * El cursor NO es una copia del estado global: es el estado global. Moverlo
 * aqui mueve el resto de la plataforma.
 */

const ALTOS: Record<ClavePlancha, number> = {
  carga: 130,
  energia: 150,
  ferritina: 140,
  psico: 74,
};

/** Eje desde cero hasta el maximo medido, sin sustituir huecos por cero. */
const desdeCero = (puntos: readonly PuntoSerie[], minimo: number): [number, number] => {
  const vs = valoresDe(puntos);
  return [0, Math.max(minimo, vs.length ? Math.max(...vs) * 1.15 : minimo)];
};

const NIVEL_PSICO: Record<number, { clave: 'verde' | 'ambar' | 'rojo'; estado: EstadoSemantico; letra: string }> = {
  1: { clave: 'verde', estado: 'normal', letra: 'V' },
  2: { clave: 'ambar', estado: 'atencion', letra: 'A' },
  3: { clave: 'rojo', estado: 'riesgo', letra: 'R' },
};

/* ------------------------------------------------------------------ */
/* Plancha psicologica: bandas del derivado consentido                 */
/* ------------------------------------------------------------------ */

function BandasPsico({ puntos }: { puntos: readonly PuntoSerie[] }) {
  const { geometria: g } = useGrafico();
  return (
    <g data-primitiva="bandas-psico">
      {puntos.map((p) => {
        const v = p.medicion?.valor;
        if (v === null || v === undefined) return null;
        const nivel = NIVEL_PSICO[v];
        if (!nivel) return null;
        const variable =
          nivel.estado === 'normal'
            ? '--sem-normal'
            : nivel.estado === 'atencion'
              ? '--sem-atencion'
              : '--sem-riesgo';
        const x = g.x(p.t) - g.anchoDia / 2;
        const ancho = Math.max(2, g.anchoDia);
        const y = g.margen.arriba + 4;
        const alto = g.altoTrazado - 8;
        return (
          <g key={p.t}>
            <rect
              x={x}
              y={y}
              width={ancho}
              height={alto}
              rx={2}
              style={{ fill: `var(${variable})`, opacity: 0.6 }}
              data-nivel={nivel.clave}
            />
            {/* La letra es el canal redundante: el color nunca informa solo. */}
            {ancho > 13 && (
              <text
                className={css.etiquetaPsico}
                x={x + ancho / 2}
                y={y + alto / 2 + 3.4}
                textAnchor="middle"
                style={{ fill: 'var(--texto-invertido)', fontWeight: 700 }}
                data-fig-en={nivel.letra}
              >
                {nivel.letra}
              </text>
            )}
            <title>{`${p.t}: ${nivel.clave}`}</title>
          </g>
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */

export function PaginaFirma() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const sujeto = useSujeto((s) => s.sujeto);
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const setFecha = useCursorTemporal((s) => s.setFecha);
  const desplazar = useCursorTemporal((s) => s.desplazar);
  const [mostrarVinculos, setMostrarVinculos] = useState(true);
  const [anuncio, anunciar] = useAnuncio();
  const refPila = useRef<HTMLDivElement>(null);

  /* ---- Datos de las cuatro planchas ------------------------------- */
  const cargaDiaria = useMediciones({
    sujetoId,
    dominio: 'R',
    variable: 'carga_externa',
    nivelRequerido: 'derivado',
  });

  const energia = useSerie({
    sujetoId,
    dominio: 'C',
    variable: 'disponibilidad_energetica',
    metodo: METODOS.registroIngesta,
    pregunta: t('¿La disponibilidad energética se mantiene por encima del umbral declarado?'),
    rangoReferencia: rangoDe('disponibilidad_energetica', { preferirDeportiva: true }),
  });

  const ferritina = useSerie({
    sujetoId,
    dominio: 'K',
    variable: 'ferritina',
    metodo: METODOS.laboratorio,
    pregunta: t('¿Cómo evolucionan las reservas de hierro entre extracciones?'),
    rangoReferencia: rangoDe('ferritina', { sexo: sujeto?.sexo, preferirDeportiva: true }),
  });

  const psico = useSerie({
    sujetoId,
    dominio: 'P',
    variable: 'disponibilidad_psicologica',
    metodo: METODOS.derivadoPsico,
    pregunta: t('¿Qué disponibilidad psicológica ha declarado el titular cada semana?'),
    rejilla: 'semana',
    nivelRequerido: 'derivado',
  });

  /* ---- Agregacion semanal de carga -------------------------------- */
  const { serieCarga, porSemana, fechasSemana } = useMemo(() => {
    const semanas = agregarPorSemana(cargaDiaria.mediciones);
    const fechas = psico.serie?.puntos.map((p) => p.t) ?? semanas.map((s) => s.semana);
    const { serie, porSemana: mapa } = serieSemanal(semanas, fechas, {
      sujetoId: sujetoId ?? '',
      metodo: METODO_CARGA_SEMANAL,
      pregunta: t('¿Cuánta carga externa acumuló cada semana?'),
    });
    return { serieCarga: serie, porSemana: mapa, fechasSemana: fechas };
  }, [cargaDiaria.mediciones, psico.serie, sujetoId]);

  const estadoCarga = useMemo(() => {
    if (cargaDiaria.estado === 'sin_permiso' || cargaDiaria.estado === 'cargando' || cargaDiaria.estado === 'error') {
      return cargaDiaria.estado;
    }
    if (serieCarga.puntos.every((p) => p.medicion === null)) return 'no_medido' as const;
    return 'completo' as const;
  }, [cargaDiaria.estado, serieCarga]);

  /* ---- Vinculos de evidencia -------------------------------------- */
  // RF-FIR-005 · los vinculos se conmutan y cada extremo navega al dato
  // original, con la fecha ya fijada en la ruta.
  const vinculos = useMemo<VinculoEvidencia[]>(() => {
    const senales: SenalNotable[] = [];
    const umbralEa = UMBRAL_DISPONIBILIDAD_ENERGETICA.valor;
    const rangoFerritina = rangoDe('ferritina', { sexo: sujeto?.sexo, preferirDeportiva: true });

    if (energia.serie) {
      senales.push(
        ...senalesNotables(
          energia.serie.puntos,
          'energia',
          (v) => (v < umbralEa ? t('disponibilidad energética por debajo del umbral declarado') : null),
          'kcal/kg FFM',
          `/comp?v=disponibilidad_energetica&t=${fecha}`,
          'C',
        ),
      );
    }
    if (ferritina.serie && rangoFerritina) {
      senales.push(
        ...senalesNotables(
          ferritina.serie.puntos,
          'ferritina',
          (v) => (v < rangoFerritina.min ? t('ferritina por debajo del rango de referencia') : null),
          'ng/mL',
          `/clin?v=ferritina&t=${fecha}`,
          'K',
        ),
      );
    }
    const valoresCarga = serieCarga.puntos
      .map((p) => p.medicion?.valor)
      .filter((v): v is number => typeof v === 'number');
    const media = valoresCarga.length
      ? valoresCarga.reduce((a, b) => a + b, 0) / valoresCarga.length
      : 0;
    senales.push(
      ...senalesNotables(
        serieCarga.puntos,
        'carga',
        (v) => (media > 0 && v > media * 1.3 ? t('semana de carga externa muy por encima de su propia media') : null),
        'ua',
        `/rend?v=carga_externa&t=${fecha}`,
        'R',
      ),
    );
    if (psico.serie) {
      senales.push(
        ...senalesNotables(
          psico.serie.puntos,
          'psico',
          (v) => (v >= 3 ? t('disponibilidad psicológica declarada en rojo') : null),
          'nivel',
          `/psi?t=${fecha}`,
          'P',
        ),
      );
    }
    return detectarVinculos(senales);
  }, [energia.serie, ferritina.serie, serieCarga, psico.serie, sujeto?.sexo, fecha]);

  const vinculosCercanos = useMemo(
    () =>
      vinculos.filter(
        (v) =>
          Math.abs(
            (new Date(`${v.a.fecha}T00:00:00Z`).getTime() -
              new Date(`${fecha}T00:00:00Z`).getTime()) /
              86_400_000,
          ) <= 12 ||
          Math.abs(
            (new Date(`${v.b.fecha}T00:00:00Z`).getTime() -
              new Date(`${fecha}T00:00:00Z`).getTime()) /
              86_400_000,
          ) <= 12,
      ),
    [vinculos, fecha],
  );

  /* ---- Posiciones de los vinculos, medidas del DOM real ----------- */
  const [trazos, setTrazos] = useState<{ id: string; d: string; puntos: [number, number][] }[]>([]);

  const recalcular = useCallback(() => {
    const contenedor = refPila.current;
    if (!contenedor || !mostrarVinculos) {
      setTrazos([]);
      return;
    }
    const cajaPila = contenedor.getBoundingClientRect();
    const posicion = (s: SenalNotable): [number, number] | null => {
      const nodo = contenedor.querySelector<SVGSVGElement>(`[data-plancha="${s.plancha}"] svg`);
      if (!nodo) return null;
      const caja = nodo.getBoundingClientRect();
      const ancho = Number(nodo.getAttribute('width') ?? caja.width);
      const alto = Number(nodo.getAttribute('height') ?? caja.height);
      const izq = MARGEN_DEFECTO.izquierda;
      const der = ancho - MARGEN_DEFECTO.derecha;
      const dias =
        (new Date(`${rango[1]}T00:00:00Z`).getTime() - new Date(`${rango[0]}T00:00:00Z`).getTime()) /
        86_400_000;
      const t0 =
        (new Date(`${s.fecha}T00:00:00Z`).getTime() - new Date(`${rango[0]}T00:00:00Z`).getTime()) /
        86_400_000;
      const x = izq + ((der - izq) * t0) / Math.max(1, dias);
      return [x, caja.top - cajaPila.top + alto / 2];
    };

    const salida: { id: string; d: string; puntos: [number, number][] }[] = [];
    for (const v of vinculosCercanos.slice(0, 12)) {
      const a = posicion(v.a);
      const b = posicion(v.b);
      if (!a || !b) continue;
      const [x1, y1] = a;
      const [x2, y2] = b;
      const control = Math.max(28, Math.abs(y2 - y1) * 0.45);
      salida.push({
        id: v.id,
        d: `M ${x1} ${y1} C ${x1 + control} ${y1}, ${x2 + control} ${y2}, ${x2} ${y2}`,
        puntos: [a, b],
      });
    }
    setTrazos(salida);
  }, [vinculosCercanos, mostrarVinculos, rango]);

  useLayoutEffect(() => {
    // El trazo clinico ya esta pintado cuando esto corre: los vinculos son
    // decoracion y JAMAS retrasan la lectura del dato (RF-FIR-012).
    const id = requestAnimationFrame(recalcular);
    return () => cancelAnimationFrame(id);
  }, [recalcular]);

  useEffect(() => {
    const alRedimensionar = () => recalcular();
    window.addEventListener('resize', alRedimensionar);
    return () => window.removeEventListener('resize', alRedimensionar);
  }, [recalcular]);

  /* ---- Lectura numerica bajo el cursor ---------------------------- */
  const enCursor = useCallback(
    (puntos: readonly PuntoSerie[] | undefined): Medicion | null => {
      if (!puntos) return null;
      const dia = soloDia(fecha);
      const exacto = puntos.find((p) => p.t === dia);
      if (exacto) return exacto.medicion;
      // Rejilla semanal: el punto de la semana que contiene la fecha.
      const anteriores = puntos.filter((p) => p.t <= dia);
      const ultimo = anteriores[anteriores.length - 1];
      const siguiente = puntos.find((p) => p.t > dia);
      if (!ultimo) return null;
      if (siguiente && siguiente.t <= dia) return null;
      return ultimo.medicion;
    },
    [fecha],
  );

  /* ---- Teclado (RF-FIR-011) --------------------------------------- */
  const alTeclado = (e: React.KeyboardEvent) => {
    const paso = e.shiftKey ? 7 : 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      desplazar(-paso);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      desplazar(paso);
    }
  };

  useEffect(() => {
    const partes: string[] = [fechaLegible(fecha)];
    const c = enCursor(serieCarga.puntos);
    const en = enCursor(energia.serie?.puntos);
    const fe = enCursor(ferritina.serie?.puntos);
    const ps = enCursor(psico.serie?.puntos);
    partes.push(
      c?.valor != null
        ? `${t('carga externa')} ${num(c.valor)} ${unidadLegible('ua')}`
        : `${t('carga externa')} ${t('estado.no_medido')}`,
    );
    partes.push(
      en?.valor != null
        ? `${t('disponibilidad energética')} ${num(en.valor)} kcal/kg FFM`
        : `${t('disponibilidad energética')} ${t('estado.no_medido')}`,
    );
    partes.push(
      fe?.valor != null
        ? `${t('ferritina')} ${num(fe.valor)} ng/mL`
        : `${t('ferritina')} ${t('estado.no_medido')}`,
    );
    partes.push(
      ps?.valor != null
        ? `${t('psi.derivado')} ${t(`psi.derivado.${NIVEL_PSICO[ps.valor]?.clave ?? 'verde'}`)}`
        : `${t('psi.derivado')} ${t('estado.no_medido')}`,
    );
    anunciar(partes.join('. '));
  }, [fecha, serieCarga, energia.serie, ferritina.serie, psico.serie, enCursor, anunciar]);

  /* ---- Exportacion conjunta (RF-FIR-010) --------------------------- */
  const exportarConjunto = () => {
    const contenedor = refPila.current;
    if (!contenedor) return;
    const svgs = [...contenedor.querySelectorAll<SVGSVGElement>('[data-plancha] svg')];
    if (svgs.length === 0) return;
    const compuesto = prepararSvgCompuesto(svgs, {
      titulo: `Integrated view · ${sujeto?.nombre ?? ''} · ${rango[0]} to ${rango[1]}`,
      subtitulos: [
        'External load (a.u.) · weekly sum of measured days',
        `Energy availability (kcal/kg FFM) · threshold ${UMBRAL_DISPONIBILIDAD_ENERGETICA.valor}`,
        'Ferritin (ng/mL) · laboratory',
        'Psychological availability · consented derivative',
      ],
      pie: [
        `${tFig('supuesto')}: ${UMBRAL_DISPONIBILIDAD_ENERGETICA.supuestoEn}`,
        `${tFig('supuesto')}: weekly external load sums only measured days; unmeasured days are hatched, never zero`,
        `${tFig('supuesto')}: ferritin points are not interpolated between draws`,
        'Source: PENDIENTE_VERIFICAR (see DECISIONES.md)',
      ],
    });
    const markup = serializarSvg(compuesto);
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ah-plancha-${sujeto?.id ?? 'sujeto'}-${rango[0]}_${rango[1]}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  /* ---- Alternativa tabular conjunta (RF-FIR-009) ------------------- */
  const tablaConjunta = useMemo<TablaFigura>(() => {
    const fechas = new Set<string>();
    for (const p of serieCarga.puntos) fechas.add(p.t);
    for (const p of energia.serie?.puntos ?? []) fechas.add(p.t);
    for (const p of ferritina.serie?.puntos ?? []) fechas.add(p.t);
    for (const p of psico.serie?.puntos ?? []) fechas.add(p.t);
    const ordenadas = [...fechas].sort();
    const valorDe = (puntos: readonly PuntoSerie[] | undefined, f: string): string => {
      const p = puntos?.find((x) => x.t === f);
      if (!p) return '—';
      if (p.medicion === null) return t('estado.no_medido');
      // RF-FIR-007 · un dia sin carga externa medible es ausencia declarada,
      // nunca un cero ni un hueco anonimo.
      if (p.medicion.ausenciaDeclarada) return t('med.ausencia');
      return p.medicion.valor === null ? t('estado.no_medido') : num(p.medicion.valor);
    };
    return {
      columnas: [
        { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
        { clave: 'carga', titulo: t('Carga externa'), tituloEn: 'External load', numerica: true },
        { clave: 'energia', titulo: t('Disponibilidad energética'), tituloEn: 'Energy availability', numerica: true },
        { clave: 'ferritina', titulo: t('Ferritina'), tituloEn: 'Ferritin', numerica: true },
        { clave: 'psico', titulo: t('Disponibilidad psicológica'), tituloEn: 'Psychological availability' },
        { clave: 'metodo', titulo: t('Método'), tituloEn: 'Method' },
      ],
      filas: ordenadas.map((f) => {
        const ps = psico.serie?.puntos.find((x) => x.t === f)?.medicion?.valor;
        return {
          fecha: f,
          carga: valorDe(serieCarga.puntos, f),
          energia: valorDe(energia.serie?.puntos, f),
          ferritina: valorDe(ferritina.serie?.puntos, f),
          psico:
            psico.estado === 'sin_permiso'
              ? t('estado.sin_permiso')
              : ps == null
                ? t('estado.no_medido')
                : t(`psi.derivado.${NIVEL_PSICO[ps]?.clave ?? 'verde'}`),
          metodo: `${METODO_CARGA_SEMANAL.nombre} · ${METODOS.registroIngesta.nombre} · ${METODOS.laboratorio.nombre} · ${METODOS.derivadoPsico.nombre}`,
        };
      }),
    };
  }, [serieCarga, energia.serie, ferritina.serie, psico.serie, psico.estado]);

  const dominioX: [string, string] = rango;
  const umbral = UMBRAL_DISPONIBILIDAD_ENERGETICA;

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Vista integrada')}
        descripcion={t(
          'Cuatro dominios sobre un solo eje temporal. El cursor es el mismo que el del resto de la plataforma: moverlo aquí mueve todo lo demás.',
        )}
        acciones={
          <>
            <Interruptor
              etiqueta={t('vínculos de evidencia')}
              activo={mostrarVinculos}
              onCambio={setMostrarVinculos}
            />
            <Boton variante="secundario" tamano="sm" onClick={exportarConjunto}>
              {t('Exportar la plancha')}
            </Boton>
          </>
        }
      />

      <div className={css.barraCursor} onKeyDown={alTeclado} tabIndex={0} role="group" aria-label={t('Cursor de la plancha')}>
        <span className={css.fechaCursor}>{fechaLegible(fecha)}</span>
        <span className={css.advertenciaVinculo}>
          {t(
            'flechas: un día · mayúsculas y flechas: una semana · el gráfico también responde al arrastre y al clic',
          )}
        </span>
      </div>

      <div className={css.pila} ref={refPila} data-componente="plancha">
        {/* ---------- 1 · Carga externa ---------- */}
        <div className={css.plancha} data-plancha="carga" data-dominio="R">
          {estadoCarga === 'completo' ? (
            <Grafico
              /* RF-FIR-008 · la pregunta en lenguaje natural ES el titulo de la
                 plancha, y el metodo y el instrumento van a la vista. */
              pregunta={t('¿Cuánta carga externa acumuló cada semana?')}
              preguntaEn="How much external load was accumulated each week?"
              unidad="ua"
              dominio="R"
              metodo={METODO_CARGA_SEMANAL}
              nombreInstrumento="Catapult Vector S7"
              dominioX={dominioX}
              dominioY={desdeCero(serieCarga.puntos, 100)}
              alto={ALTOS.carga}
              banda
              sinEjeX
              tabla={{
                columnas: [
                  { clave: 'semana', titulo: t('Semana'), tituloEn: 'Week' },
                  { clave: 'suma', titulo: t('Carga externa'), tituloEn: 'External load', numerica: true },
                  { clave: 'dias', titulo: t('Días medidos'), tituloEn: 'Measured days', numerica: true },
                  { clave: 'ausencias', titulo: t('Ausencias declaradas'), tituloEn: 'Declared absences', numerica: true },
                ],
                filas: fechasSemana.map((f) => {
                  const s = porSemana.get(f);
                  return {
                    semana: f,
                    suma: s?.suma ?? null,
                    dias: s?.diasMedidos ?? 0,
                    ausencias: s?.diasAusenciaDeclarada ?? 0,
                  };
                }),
              }}
              notaEscala={t('lineal desde cero, unidades arbitrarias del proveedor')}
              supuestos={[
                t(
                  'la suma semanal incluye solo los días medidos; los días sin dato no se rellenan y las sesiones de piscina se marcan como ausencia declarada, no como cero',
                ),
              ]}
            >
              {() => (
                <>
                  <EjeValor unidad="ua" />
                  <EjeTiempo soloLinea />
                  <SerieBarras puntos={serieCarga.puntos} variableColor="--dom-R" anchoEnDias={5} />
                  <MarcaTramada huecos={huecos(serieCarga.puntos)} etiquetar={false} />
                  {/* RF-FIR-002 · el cursor se arrastra y se clica, y su valor ES el
                      estado global del kernel: no hay copia local que sincronizar. */}
                  <CursorGrafico fecha={fecha} onFecha={setFecha} />
                </>
              )}
            </Grafico>
          ) : (
            <RegionDato
              estado={estadoCarga}
              titulo={t('Carga externa')}
              motivo={cargaDiaria.motivo}
              rutaSolicitud={cargaDiaria.rutaSolicitud}
              bloqueoEstructural={cargaDiaria.bloqueoEstructural}
              onReintentar={cargaDiaria.recargar}
              filas={2}
            />
          )}
        </div>

        {/* ---------- 2 · Disponibilidad energética ---------- */}
        <div className={css.plancha} data-plancha="energia" data-dominio="C">
          {energia.serie ? (
            <Grafico
              pregunta={energia.serie.pregunta}
              preguntaEn="Does energy availability stay above the declared threshold?"
              unidad="kcal/kg FFM"
              dominio="C"
              metodo={METODOS.registroIngesta}
              dominioX={dominioX}
              dominioY={extensionConMargen(valoresDe(energia.serie.puntos), 0.14, [umbral.valor])}
              alto={ALTOS.energia}
              sinEjeX
              tabla={{
                columnas: [
                  { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                  { clave: 'valor', titulo: t('Disponibilidad energética'), tituloEn: 'Energy availability', numerica: true },
                  { clave: 'ic', titulo: t('IC 95 %'), tituloEn: '95 % CI' },
                  { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
                ],
                filas: energia.serie.puntos.map((p) => ({
                  fecha: p.t,
                  valor: p.medicion?.valor ?? null,
                  ic: p.medicion?.incertidumbre?.ic95
                    ? `${num(p.medicion.incertidumbre.ic95[0])}–${num(p.medicion.incertidumbre.ic95[1])}`
                    : t('estado.no_medido'),
                  estado:
                    p.medicion?.valor == null
                      ? t('estado.no_medido')
                      : p.medicion.valor < umbral.valor
                        ? t('sem.riesgo')
                        : t('sem.normal'),
                })),
              }}
              notaEscala={t('lineal, sin truncar por debajo del umbral')}
              supuestos={[umbral.supuesto, t('la disponibilidad energética se calcula sobre la ingesta registrada, no sobre el plan')]}
            >
              {(g) => (
                <>
                  <EjeValor unidad="kcal/kg FFM" />
                  <EjeTiempo soloLinea />
                  {/* Huecos densos y cortos: se marcan en banda inferior para
                      que el trazo siga siendo legible sin dejar de declararlos. */}
                  <MarcaTramada huecos={huecos(energia.serie!.puntos)} etiquetar={false} altura="banda" />
                  {/* Serie dispersa: el IC va en bigotes, no en banda: una banda
                      entre dos puntos aislados sugiere continuidad inexistente. */}
                  <BarrasIC puntos={energia.serie!.puntos} variableColor="--dom-C" />
                  <UmbralConSupuesto valor={umbral.valor} />
                  <SerieLinea puntos={energia.serie!.puntos} variableColor="--dom-C" forma="circulo" radioMarca={2.1} />
                  <EtiquetaDirecta
                    x={g.margen.izquierda + g.anchoTrazado}
                    y={g.y(umbral.valor)}
                    texto={t('umbral {v} kcal/kg FFM', { v: umbral.valor })}
                    textoEn={`threshold ${umbral.valor} kcal/kg FFM`}
                    variableColor="--sem-atencion"
                    anclaje="end"
                    desplazamiento={[-4, -6]}
                  />
                  <CursorGrafico fecha={fecha} onFecha={setFecha} />
                </>
              )}
            </Grafico>
          ) : (
            <RegionDato
              estado={energia.estado === 'completo' ? 'parcial' : energia.estado}
              titulo={t('Disponibilidad energética')}
              motivo={energia.motivo}
              remedio={energia.remedio}
              rutaSolicitud={energia.rutaSolicitud}
              bloqueoEstructural={energia.bloqueoEstructural}
              onReintentar={energia.recargar}
              filas={2}
            />
          )}
        </div>

        {/* ---------- 3 · Ferritina ---------- */}
        <div className={css.plancha} data-plancha="ferritina" data-dominio="K">
          {ferritina.serie ? (
            <Grafico
              pregunta={ferritina.serie.pregunta}
              preguntaEn="How do iron stores change between blood draws?"
              unidad="ng/mL"
              dominio="K"
              metodo={METODOS.laboratorio}
              nombreInstrumento="Roche cobas 8000"
              dominioX={dominioX}
              dominioY={desdeCero(ferritina.serie.puntos, 60)}
              alto={ALTOS.ferritina}
              sinEjeX
              tabla={{
                columnas: [
                  { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                  { clave: 'valor', titulo: t('Ferritina'), tituloEn: 'Ferritin', numerica: true },
                  { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
                  { clave: 'metodo', titulo: t('Método'), tituloEn: 'Method' },
                ],
                filas: ferritina.serie.puntos.map((p) => ({
                  fecha: p.t,
                  valor: p.medicion?.valor ?? null,
                  estado:
                    p.medicion?.valor == null
                      ? t('estado.no_medido')
                      : t(`sem.${clasificar(p.medicion.valor, ferritina.serie?.rangoReferencia)}`),
                  metodo: METODOS.laboratorio.nombre,
                })),
              }}
              notaEscala={t('lineal desde cero')}
              supuestos={[
                t('los tramos entre extracciones se dibujan tramados: no hay medición y no se interpola'),
                t('la ferritina es reactante de fase aguda; una inflamación intercurrente puede elevarla'),
              ]}
            >
              {() => (
                <>
                  <EjeValor unidad="ng/mL" />
                  <EjeTiempo soloLinea />
                  {/* El hueco es la norma entre extracciones: se dibuja como hueco. */}
                  <MarcaTramada huecos={huecos(ferritina.serie!.puntos)} />
                  {ferritina.serie!.rangoReferencia && (
                    <UmbralConSupuesto valor={ferritina.serie!.rangoReferencia.min} variable="--sem-riesgo" />
                  )}
                  <SerieLinea
                    puntos={ferritina.serie!.puntos}
                    variableColor="--dom-K"
                    forma="rombo"
                    radioMarca={3.4}
                  />
                  <CursorGrafico fecha={fecha} onFecha={setFecha} />
                </>
              )}
            </Grafico>
          ) : (
            <RegionDato
              estado={ferritina.estado === 'completo' ? 'parcial' : ferritina.estado}
              titulo={t('Ferritina')}
              motivo={ferritina.motivo}
              remedio={ferritina.remedio}
              rutaSolicitud={ferritina.rutaSolicitud}
              bloqueoEstructural={ferritina.bloqueoEstructural}
              onReintentar={ferritina.recargar}
              filas={2}
            />
          )}
        </div>

        {/* ---------- 4 · Disponibilidad psicológica ---------- */}
        <div className={css.plancha} data-plancha="psico" data-dominio="P">
          {psico.estado === 'sin_permiso' ? (
            /* RF-FIR-006 · el carril se dibuja y DECLARA el bloqueo. No desaparece. */
            <RegionDato
              estado="sin_permiso"
              titulo={t('Disponibilidad psicológica')}
              motivo={psico.motivo}
              bloqueoEstructural={psico.bloqueoEstructural}
              rutaSolicitud={psico.rutaSolicitud ?? '/consent?dominio=P'}
            />
          ) : psico.serie ? (
            <Grafico
              pregunta={psico.serie.pregunta}
              preguntaEn="What psychological availability has the data subject consented to share each week?"
              unidad="nivel"
              dominio="P"
              metodo={METODOS.derivadoPsico}
              dominioX={dominioX}
              dominioY={[0, 1]}
              alto={ALTOS.psico}
              margen={{ arriba: 6, abajo: 26 }}
              tabla={{
                columnas: [
                  { clave: 'semana', titulo: t('Semana'), tituloEn: 'Week' },
                  { clave: 'nivel', titulo: t('Disponibilidad psicológica'), tituloEn: 'Psychological availability' },
                ],
                filas: psico.serie.puntos.map((p) => ({
                  semana: p.t,
                  nivel:
                    p.medicion?.valor == null
                      ? t('estado.no_medido')
                      : t(`psi.derivado.${NIVEL_PSICO[p.medicion.valor]?.clave ?? 'verde'}`),
                })),
              }}
              notaEscala={t('derivado consentido en tres niveles; no es una puntuación')}
              supuestos={[
                t(
                  'el único dato psicológico exportable fuera del dominio es este derivado de tres niveles; ni ítems, ni puntuaciones, ni notas de sesión',
                ),
              ]}
            >
              {() => (
                <>
                  <EjeTiempo titulo={t('Fecha')} marcarFinDeSemana={false} />
                  <BandasPsico puntos={psico.serie!.puntos} />
                  <MarcaTramada huecos={huecos(psico.serie!.puntos)} etiquetar={false} altura="banda" />
                  <CursorGrafico fecha={fecha} onFecha={setFecha} />
                </>
              )}
            </Grafico>
          ) : (
            <RegionDato
              estado={psico.estado === 'completo' ? 'parcial' : psico.estado}
              titulo={t('Disponibilidad psicológica')}
              motivo={psico.motivo}
              onReintentar={psico.recargar}
              filas={1}
            />
          )}
        </div>

        {/* Capa de vínculos: se pinta encima, no intercepta el puntero */}
        {mostrarVinculos && trazos.length > 0 && (
          <svg className={css.capaVinculos} aria-hidden="true" focusable="false">
            {trazos.map((tr) => (
              <g key={tr.id}>
                <path className={css.vinculo} d={tr.d} />
                {tr.puntos.map(([x, y], i) => (
                  <circle key={i} className={css.nodoVinculo} cx={x} cy={y} r={3.2} />
                ))}
              </g>
            ))}
          </svg>
        )}
      </div>

      {/* ---------- Lectura numérica bajo el cursor (RF-FIR-003) ---------- */}
      <div className={css.lectura} data-componente="lectura-cursor">
        <LecturaDominio
          titulo={t('Carga externa')}
          dominio="R"
          medicion={enCursor(serieCarga.puntos)}
          ruta={`/rend?v=carga_externa&t=${fecha}`}
        />
        <LecturaDominio
          titulo={t('Disponibilidad energética')}
          dominio="C"
          medicion={enCursor(energia.serie?.puntos)}
          ruta={`/comp?v=disponibilidad_energetica&t=${fecha}`}
          estadoForzado={(m) =>
            m?.valor != null && m.valor < umbral.valor ? 'riesgo' : undefined
          }
        />
        <LecturaDominio
          titulo={t('Ferritina')}
          dominio="K"
          medicion={enCursor(ferritina.serie?.puntos)}
          ruta={`/clin?v=ferritina&t=${fecha}`}
          rango={ferritina.serie?.rangoReferencia}
        />
        <div className={css.lecturaCelda}>
          <span className={css.lecturaTitulo}>
            <Glifo dominio="P" tamano={10} decorativo /> {t('Disponibilidad psicológica')}
          </span>
          {psico.estado === 'sin_permiso' ? (
            <Pastilla estado="insuficiente">{t('estado.sin_permiso')}</Pastilla>
          ) : (
            (() => {
              const m = enCursor(psico.serie?.puntos);
              if (m?.valor == null) {
                return <ValorMedido medicion={null} mostrarMetodo={false} mostrarIncertidumbre={false} />;
              }
              const nivel = NIVEL_PSICO[m.valor];
              return (
                <>
                  <Pastilla estado={nivel?.estado ?? 'insuficiente'}>
                    {t(`psi.derivado.${nivel?.clave ?? 'verde'}`)}
                  </Pastilla>
                  <ChipEvidencia chip={{ etiqueta: t('derivado consentido'), ruta: `/psi?t=${fecha}`, dominio: 'P' }} />
                </>
              );
            })()
          )}
        </div>
      </div>

      {/* ---------- Vínculos: cada extremo navega al dato original ---------- */}
      <Tarjeta
        titulo={t('Señales que coinciden en el tiempo cerca del cursor')}
        subtitulo={t(
          'Coincidencia temporal, no explicación causal. Cada extremo lleva al dato que lo sostiene, con la fecha ya fijada.',
        )}
        nivelTitulo={2}
      >
        {vinculosCercanos.length === 0 ? (
          <RegionDato
            estado="vacio"
            motivo={t(
              'no hay señales notables que coincidan en el tiempo alrededor de esta fecha. Mueve el cursor para explorar otras ventanas.',
            )}
          />
        ) : (
          <div className={css.listaVinculos}>
            {vinculosCercanos.slice(0, 8).map((v) => (
              <div key={v.id} className={css.vinculoFila}>
                <Glifo dominio={v.a.dominio} tamano={11} decorativo />
                <span>{v.a.motivo}</span>
                <ChipEvidencia
                  chip={{
                    etiqueta: `${num(v.a.valor)} ${unidadLegible(v.a.unidad)} · ${fechaLegible(v.a.fecha, false)}`,
                    ruta: v.a.ruta,
                    dominio: v.a.dominio,
                  }}
                />
                <span aria-hidden="true">↔</span>
                <Glifo dominio={v.b.dominio} tamano={11} decorativo />
                <span>{v.b.motivo}</span>
                <ChipEvidencia
                  chip={{
                    etiqueta: `${num(v.b.valor)} ${unidadLegible(v.b.unidad)} · ${fechaLegible(v.b.fecha, false)}`,
                    ruta: v.b.ruta,
                    dominio: v.b.dominio,
                  }}
                />
              </div>
            ))}
          </div>
        )}
        <p className={css.advertenciaVinculo}>
          {t(
            'Un vínculo indica que dos señales notables ocurren en una ventana de diez días. No indica que una explique la otra, ni que exista relación causal alguna.',
          )}
        </p>
      </Tarjeta>

      {/* ---------- Alternativa tabular conjunta (RF-FIR-009) ---------- */}
      <Tarjeta
        titulo={t('Tabla conjunta de la plancha')}
        subtitulo={t(
          'Una fila por fecha y una columna por dominio, con su estado y su método. Es la misma información de las cuatro planchas, sin ninguna síntesis añadida.',
        )}
        nivelTitulo={2}
        acciones={
          <Boton
            variante="secundario"
            tamano="sm"
            onClick={() =>
              descargarCsv(
                `ah-plancha-${sujeto?.id ?? 'sujeto'}`,
                tablaConjunta.columnas,
                tablaConjunta.filas,
              )
            }
          >
            {t('Exportar CSV')}
          </Boton>
        }
      >
        <EnvoltorioTabla className={css.tablaConjunta}>
          <Tabla>
            <caption>
              {t('Valores de los cuatro dominios entre {a} y {b}. Las celdas sin medición dicen «no medido»; nunca cero.', {
                a: fechaLegible(rango[0]),
                b: fechaLegible(rango[1]),
              })}
            </caption>
            <thead>
              <tr>
                {tablaConjunta.columnas.map((c) => (
                  <th key={c.clave} scope="col" data-numerico={c.numerica ? 'true' : undefined}>
                    {c.titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tablaConjunta.filas.slice(0, 400).map((f) => (
                <tr key={String(f['fecha'])}>
                  {tablaConjunta.columnas.map((c, i) =>
                    i === 0 ? (
                      <th key={c.clave} scope="row">
                        {String(f[c.clave] ?? '')}
                      </th>
                    ) : (
                      <td key={c.clave} data-numerico={c.numerica ? 'true' : undefined}>
                        {String(f[c.clave] ?? '')}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </Tabla>
        </EnvoltorioTabla>
        {tablaConjunta.filas.length > 400 && (
          <p className={css.advertenciaVinculo}>
            {t(
              'se muestran las primeras 400 fechas de {n}; la exportación CSV contiene todas',
              { n: tablaConjunta.filas.length },
            )}
          </p>
        )}
      </Tarjeta>

      <Tarjeta titulo={t('Comparación entre las dos últimas extracciones')} nivelTitulo={2} dominio="K">
        <DeltaSeguro
          antes={ferritina.serie?.puntos.filter((p) => p.medicion?.valor != null).at(-2)?.medicion ?? null}
          despues={ferritina.ultima}
        />
      </Tarjeta>

      <RegionAnuncio mensaje={anuncio} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function UmbralConSupuesto({ valor, variable = '--sem-atencion' }: { valor: number; variable?: string }) {
  const { geometria: g } = useGrafico();
  const y = g.y(valor);
  if (!Number.isFinite(y)) return null;
  return (
    <line
      x1={g.margen.izquierda}
      y1={y}
      x2={g.margen.izquierda + g.anchoTrazado}
      y2={y}
      style={{ stroke: `var(${variable})`, strokeWidth: 1.4, strokeDasharray: '6 3' }}
    />
  );
}

function LecturaDominio({
  titulo,
  dominio,
  medicion,
  ruta,
  rango,
  estadoForzado,
}: {
  titulo: string;
  dominio: 'C' | 'R' | 'K' | 'P';
  medicion: Medicion | null;
  ruta: string;
  rango?: { min: number; max: number; fuente: string; poblacion: 'general' | 'deportiva' };
  estadoForzado?(m: Medicion | null): EstadoSemantico | undefined;
}) {
  return (
    <div className={css.lecturaCelda}>
      <span className={css.lecturaTitulo}>
        <Glifo dominio={dominio} tamano={10} decorativo /> {titulo}
      </span>
      <ValorMedido
        medicion={medicion}
        rango={rango}
        estado={estadoForzado?.(medicion)}
        tamano="lg"
        mostrarMetodo
      />
      {medicion && <ChipEvidencia chip={{ etiqueta: t('accion.ver.fuente'), ruta, dominio }} />}
    </div>
  );
}

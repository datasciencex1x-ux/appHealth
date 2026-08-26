import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { line } from 'd3-shape';
import type { BandaReferenciaIndividual as TipoBandaRef, PuntoSerie } from '../../tipos';
import { segmentos, valorDe } from '../../dominio/series';
import { num, numEn, unidadLegible } from '../../dominio/formato';
import { fechaLegible } from '../../dominio/fechas';
import { t } from '../../i18n';
import type { FormaGlifo } from '../../dominio/semantica';
import { useGrafico } from './contexto';
import type { Geometria } from './escalas';
import css from './primitivas.module.css';

const color = (v: string): string => `var(${v})`;

/* ================================================================== */
/* RF-KRN-009 · EjeTiempo — nunca truncado, escala declarada           */
/* ================================================================== */

export interface PropsEjeTiempo {
  /** Etiqueta del eje, visible. En exportacion se sustituye por `Date`. */
  titulo?: string;
  /** Oculta las etiquetas cuando varias planchas comparten un unico eje. */
  soloLinea?: boolean;
  /** Marca los fines de semana con un sombreado tenue. */
  marcarFinDeSemana?: boolean;
}

export function EjeTiempo({ titulo, soloLinea = false, marcarFinDeSemana = false }: PropsEjeTiempo) {
  const { geometria: g } = useGrafico();
  const yBase = g.margen.arriba + g.altoTrazado;

  return (
    <g data-primitiva="eje-tiempo" aria-hidden="true">
      {marcarFinDeSemana &&
        g.marcasX.map((m) => {
          const d = new Date(`${m.t}T00:00:00Z`).getUTCDay();
          if (d !== 0 && d !== 6) return null;
          return (
            <rect
              key={`fs-${m.t}`}
              x={g.x(m.t) - g.anchoDia / 2}
              y={g.margen.arriba}
              width={g.anchoDia}
              height={g.altoTrazado}
              style={{ fill: color('--superficie-1') }}
            />
          );
        })}

      <line
        className={css.eje}
        x1={g.margen.izquierda}
        y1={yBase}
        x2={g.margen.izquierda + g.anchoTrazado}
        y2={yBase}
        style={{ stroke: color('--dato-eje') }}
      />

      {g.marcasX.map((m) => (
        <Fragment key={m.t}>
          <line
            className={css.eje}
            x1={g.x(m.t)}
            y1={yBase}
            x2={g.x(m.t)}
            y2={yBase + 3.5}
            style={{ stroke: color('--dato-eje') }}
          />
          {!soloLinea && (
            <text
              className={css.etiquetaEje}
              x={g.x(m.t)}
              y={yBase + 15}
              textAnchor="middle"
              style={{ fill: color('--texto-3') }}
              data-fig-en={m.etiquetaEn}
            >
              {m.etiqueta}
            </text>
          )}
        </Fragment>
      ))}

      {titulo && !soloLinea && (
        <text
          className={css.tituloEje}
          x={g.margen.izquierda + g.anchoTrazado}
          y={yBase + 15}
          textAnchor="end"
          style={{ fill: color('--texto-2') }}
          data-fig-en="Date"
        >
          {titulo}
        </text>
      )}
    </g>
  );
}

/* ================================================================== */
/* EjeValor — escala declarada, sin truncamiento silencioso            */
/* ================================================================== */

export interface PropsEjeValor {
  unidad: string;
  unidadEn?: string;
  decimales?: number;
  /** Dibuja la reticula horizontal. Minima: solo donde hay marca. */
  reticula?: boolean;
  /**
   * Repite la unidad sobre el eje. Por defecto NO: la cabecera de <Grafico> ya
   * la declara, y repetirla sobre el trazado invita al solapamiento.
   */
  mostrarUnidad?: boolean;
}

export function EjeValor({ unidad, unidadEn, decimales, reticula = true, mostrarUnidad = false }: PropsEjeValor) {
  const { geometria: g } = useGrafico();
  return (
    <g data-primitiva="eje-valor" aria-hidden="true">
      {g.marcasY.map((m) => {
        const y = g.y(m.v);
        if (!Number.isFinite(y)) return null;
        return (
          <Fragment key={m.v}>
            {reticula && (
              <line
                className={css.reticula}
                x1={g.margen.izquierda}
                y1={y}
                x2={g.margen.izquierda + g.anchoTrazado}
                y2={y}
                style={{ stroke: color('--dato-reticula') }}
              />
            )}
            <text
              className={css.etiquetaEje}
              x={g.margen.izquierda - 7}
              y={y + 3.2}
              textAnchor="end"
              style={{ fill: color('--texto-3') }}
              data-fig-en={numEn(m.v, decimales)}
            >
              {num(m.v, decimales)}
            </text>
          </Fragment>
        );
      })}
      {mostrarUnidad && (
        <text
          className={css.tituloEje}
          x={g.margen.izquierda - 7}
          y={g.margen.arriba + 8}
          textAnchor="end"
          style={{ fill: color('--texto-2') }}
          data-fig-en={unidadEn ?? unidad}
        >
          {unidadLegible(unidad)}
        </text>
      )}
    </g>
  );
}

/* ================================================================== */
/* RF-KRN-009 · SerieLinea — ROMPE el trazo en `valor === null`        */
/* ================================================================== */

export interface PropsSerieLinea {
  puntos: readonly PuntoSerie[];
  /** Variable CSS del color de la serie (dominio o semantica). */
  variableColor?: string;
  forma?: FormaGlifo;
  /** Dibuja las marcas de punto medido. */
  marcas?: boolean;
  radioMarca?: number;
  grosor?: number;
  /** Discontinuo para series prescritas (RF-REN-002). */
  discontinuo?: boolean;
  etiqueta?: string;
}

/**
 * Un `null` intermedio produce DOS `<path>` y no uno. Es la garantia
 * estructural de que un hueco jamas se interpola (§2.3).
 */
export function SerieLinea({
  puntos,
  variableColor = '--dom-R',
  forma = 'circulo',
  marcas = true,
  radioMarca = 2.6,
  grosor = 1.9,
  discontinuo = false,
  etiqueta,
}: PropsSerieLinea) {
  const { geometria: g } = useGrafico();
  const tramos = segmentos(puntos);

  const generador = line<PuntoSerie>()
    .x((p) => g.x(p.t))
    .y((p) => g.y(valorDe(p)));

  return (
    <g data-primitiva="serie-linea" data-tramos={tramos.length} aria-hidden="true">
      {tramos.map((tramo, i) => {
        // Un tramo de un solo punto no es una linea: se representa por su marca.
        if (tramo.length < 2) return null;
        const d = generador(tramo);
        return d ? (
          <path
            key={`tramo-${i}-${tramo[0]?.t ?? i}`}
            className={css.trazo}
            d={d}
            style={{ stroke: color(variableColor), strokeWidth: grosor }}
            strokeDasharray={discontinuo ? '5 3' : undefined}
            data-tramo={i}
          />
        ) : null;
      })}

      {marcas &&
        puntos.map((p) =>
          p.medicion?.valor === null || p.medicion === null ? null : (
            <MarcaPunto
              key={`m-${p.t}`}
              x={g.x(p.t)}
              y={g.y(p.medicion.valor)}
              forma={forma}
              r={radioMarca}
              variableColor={variableColor}
              hueca={p.medicion.confianza === 'baja'}
            />
          ),
        )}
      {etiqueta && <title>{etiqueta}</title>}
    </g>
  );
}

/* ================================================================== */
/* Marca de punto — la forma es canal informativo, no adorno           */
/* ================================================================== */

export function MarcaPunto({
  x,
  y,
  forma,
  r,
  variableColor,
  hueca = false,
}: {
  x: number;
  y: number;
  forma: FormaGlifo;
  r: number;
  variableColor: string;
  hueca?: boolean;
}) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const estilo: CSSProperties = hueca
    ? { fill: color('--superficie-0'), stroke: color(variableColor), strokeWidth: 1.8 }
    : { fill: color(variableColor), stroke: color('--superficie-0'), strokeWidth: 1.1 };
  const clase = hueca ? css.marcaHueca : css.marca;

  switch (forma) {
    case 'cuadrado':
      return <rect className={clase} x={x - r} y={y - r} width={r * 2} height={r * 2} style={estilo} />;
    case 'rombo':
      return (
        <polygon
          className={clase}
          points={`${x},${y - r * 1.3} ${x + r * 1.3},${y} ${x},${y + r * 1.3} ${x - r * 1.3},${y}`}
          style={estilo}
        />
      );
    case 'triangulo':
      return (
        <polygon
          className={clase}
          points={`${x},${y - r * 1.35} ${x + r * 1.25},${y + r} ${x - r * 1.25},${y + r}`}
          style={estilo}
        />
      );
    case 'anillo':
      return (
        <circle
          className={css.marcaHueca}
          cx={x}
          cy={y}
          r={r}
          style={{ fill: color('--superficie-0'), stroke: color(variableColor), strokeWidth: 1.8 }}
        />
      );
    case 'circulo':
    default:
      return <circle className={clase} cx={x} cy={y} r={r} style={estilo} />;
  }
}

/* ================================================================== */
/* RF-KRN-009 · SerieBarras                                            */
/* ================================================================== */

export interface PropsSerieBarras {
  puntos: readonly PuntoSerie[];
  variableColor?: string;
  /** Ancho de la barra en dias (una semana = 7). */
  anchoEnDias?: number;
  /** Barra de referencia (prescrito) tras la de ejecutado. */
  fondo?: boolean;
  opacidad?: number;
}

export function SerieBarras({
  puntos,
  variableColor = '--dom-R',
  anchoEnDias = 1,
  fondo = false,
  opacidad = 1,
}: PropsSerieBarras) {
  const { geometria: g } = useGrafico();
  const base = g.y(Math.max(g.dominioY[0], 0));
  const ancho = Math.max(1.5, g.anchoDia * anchoEnDias - 1.5);

  return (
    <g data-primitiva="serie-barras" aria-hidden="true">
      {puntos.map((p) => {
        const v = p.medicion?.valor;
        if (v === null || v === undefined) return null;
        const y = g.y(v);
        const alto = Math.max(0.8, Math.abs(base - y));
        return (
          <rect
            key={`b-${p.t}`}
            className={css.barra}
            x={g.x(p.t) - ancho / 2}
            y={Math.min(base, y)}
            width={ancho}
            height={alto}
            rx={1}
            style={
              fondo
                ? {
                    fill: 'url(#ah-trama-prescrito)',
                    stroke: color('--prescrito'),
                    strokeWidth: 1,
                    opacity: opacidad,
                  }
                : { fill: color(variableColor), opacity: opacidad }
            }
            data-fecha={p.t}
          />
        );
      })}
    </g>
  );
}

/* ================================================================== */
/* RF-KRN-009 · BandaIC — el intervalo es parte del grafico            */
/* ================================================================== */

export function BandaIC({
  puntos,
  variableColor = '--dato-banda-ic',
}: {
  puntos: readonly PuntoSerie[];
  variableColor?: string;
}) {
  const { geometria: g } = useGrafico();
  const tramos = segmentos(puntos).filter((tr) =>
    tr.some((p) => p.medicion?.incertidumbre?.ic95 !== undefined),
  );

  return (
    <g data-primitiva="banda-ic" aria-hidden="true">
      {tramos.map((tramo, i) => {
        const arriba = tramo.map((p) => {
          const ic = p.medicion?.incertidumbre?.ic95;
          return `${g.x(p.t)},${g.y(ic ? ic[1] : valorDe(p))}`;
        });
        const abajo = [...tramo].reverse().map((p) => {
          const ic = p.medicion?.incertidumbre?.ic95;
          return `${g.x(p.t)},${g.y(ic ? ic[0] : valorDe(p))}`;
        });
        if (arriba.length < 2) return null;
        return (
          <polygon
            key={`ic-${i}-${tramo[0]?.t ?? i}`}
            className={css.bandaIc}
            points={[...arriba, ...abajo].join(' ')}
            style={{ fill: color(variableColor) }}
          />
        );
      })}
    </g>
  );
}

/**
 * Intervalo de confianza como bigotes verticales. Es la forma correcta cuando
 * la serie es dispersa: una banda entre dos puntos aislados sugiere una
 * continuidad que no existe.
 */
export function BarrasIC({
  puntos,
  variableColor = '--texto-3',
  ancho = 3,
}: {
  puntos: readonly PuntoSerie[];
  variableColor?: string;
  ancho?: number;
}) {
  const { geometria: g } = useGrafico();
  return (
    <g data-primitiva="barras-ic" aria-hidden="true">
      {puntos.map((p) => {
        const ic = p.medicion?.incertidumbre?.ic95;
        if (!ic || p.medicion?.valor === null || p.medicion === null) return null;
        const x = g.x(p.t);
        const y0 = g.y(ic[0]);
        const y1 = g.y(ic[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y0) || !Number.isFinite(y1)) return null;
        return (
          <g key={`ic-${p.t}`} style={{ stroke: color(variableColor), strokeWidth: 1 }}>
            <line x1={x} y1={y0} x2={x} y2={y1} />
            <line x1={x - ancho} y1={y0} x2={x + ancho} y2={y0} />
            <line x1={x - ancho} y1={y1} x2={x + ancho} y2={y1} />
          </g>
        );
      })}
    </g>
  );
}

/* ================================================================== */
/* RF-KRN-009 · BandaReferenciaIndividual                              */
/* ================================================================== */

export function BandaReferenciaIndividual({
  banda,
  variableColor = '--dato-banda-ref',
  variableBorde = '--sem-normal',
  etiqueta,
}: {
  banda: readonly TipoBandaRef[];
  variableColor?: string;
  variableBorde?: string;
  etiqueta?: string;
}) {
  const { geometria: g } = useGrafico();
  if (banda.length < 2) return null;

  const arriba = banda.map((b) => `${g.x(b.t)},${g.y(b.max)}`);
  const abajo = [...banda].reverse().map((b) => `${g.x(b.t)},${g.y(b.min)}`);
  const primero = banda[0];
  const nDias = primero?.nDias;

  return (
    <g data-primitiva="banda-referencia-individual">
      <polygon
        className={css.bandaRef}
        points={[...arriba, ...abajo].join(' ')}
        style={{ fill: color(variableColor) }}
      />
      <polyline
        className={css.bordeBandaRef}
        points={arriba.join(' ')}
        style={{ stroke: color(variableBorde) }}
      />
      <polyline
        className={css.bordeBandaRef}
        points={[...abajo].reverse().join(' ')}
        style={{ stroke: color(variableBorde) }}
      />
      <title>
        {etiqueta ??
          t('banda de referencia individual del propio sujeto{n}', {
            n: nDias ? t(', sostenida por {d} días de histórico', { d: nDias }) : '',
          })}
      </title>
    </g>
  );
}

/* ================================================================== */
/* RF-KRN-009 · MarcaTramada — el hueco se dibuja como hueco           */
/* ================================================================== */

export interface PropsMarcaTramada {
  /** Tramos sin medicion. Se pintan tramados, NUNCA interpolados. */
  huecos: readonly { desde: string; hasta: string; n: number }[];
  /** Etiqueta el hueco cuando es lo bastante ancho. */
  etiquetar?: boolean;
  /**
   * `auto` (por defecto) pinta el hueco a toda altura salvo cuando el hueco es
   * la norma —series de valoracion espaciada, donde tramar todo el trazado no
   * anade informacion y tapa los puntos—; en ese caso lo marca en banda
   * inferior. El hueco se declara siempre; lo que se ajusta es su peso visual.
   */
  altura?: 'completa' | 'banda' | 'auto';
}

export function MarcaTramada({ huecos, etiquetar = true, altura = 'auto' }: PropsMarcaTramada) {
  const { geometria: g } = useGrafico();
  const anchoHuecos = huecos.reduce(
    (s, h) => s + Math.max(1.5, g.x(h.hasta) + g.anchoDia / 2 - (g.x(h.desde) - g.anchoDia / 2)),
    0,
  );
  const proporcion = g.anchoTrazado > 0 ? anchoHuecos / g.anchoTrazado : 0;
  const modo = altura === 'auto' ? (proporcion > 0.7 ? 'banda' : 'completa') : altura;
  const y = modo === 'completa' ? g.margen.arriba : g.margen.arriba + g.altoTrazado - 12;
  const alto = modo === 'completa' ? g.altoTrazado : 12;

  return (
    <g data-primitiva="marca-tramada" data-huecos={huecos.length}>
      {huecos.map((h) => {
        const x0 = g.x(h.desde) - g.anchoDia / 2;
        const x1 = g.x(h.hasta) + g.anchoDia / 2;
        const ancho = Math.max(1.5, x1 - x0);
        return (
          <g key={`h-${h.desde}`}>
            <rect
              className={css.tramaHueco}
              x={x0}
              y={y}
              width={ancho}
              height={alto}
              style={{ fill: 'url(#ah-trama-no-medido)', stroke: color('--linea') }}
              data-hueco-desde={h.desde}
              data-hueco-hasta={h.hasta}
            />
            {etiquetar && ancho > 58 && modo === 'completa' && (
              <text
                className={css.etiquetaEje}
                x={x0 + ancho / 2}
                y={y + alto / 2 + 3}
                textAnchor="middle"
                style={{ fill: color('--texto-3') }}
                data-fig-en={`not measured · ${h.n} d`}
              >
                {t('estado.no_medido')} · {h.n} d
              </text>
            )}
            <title>
              {t('sin medición entre {a} y {b} · {n} días', {
                a: fechaLegible(h.desde),
                b: fechaLegible(h.hasta),
                n: h.n,
              })}
            </title>
          </g>
        );
      })}
    </g>
  );
}

/* ================================================================== */
/* RF-KRN-009 · EtiquetaDirecta — etiquetar sobre la serie, sin leyenda */
/* ================================================================== */

export function EtiquetaDirecta({
  x,
  y,
  texto,
  textoEn,
  variableColor = '--texto-1',
  anclaje = 'start',
  desplazamiento = [6, 3],
}: {
  x: number;
  y: number;
  texto: string;
  textoEn?: string;
  variableColor?: string;
  anclaje?: 'start' | 'middle' | 'end';
  desplazamiento?: [number, number];
}) {
  const { geometria: g } = useGrafico();
  // Nunca se sale del trazado: si no cabe a la derecha, se ancla a la izquierda.
  const cabeDerecha = x + 70 < g.margen.izquierda + g.anchoTrazado;
  const ancla = anclaje === 'start' && !cabeDerecha ? 'end' : anclaje;
  const dx = ancla === 'end' ? -Math.abs(desplazamiento[0]) : desplazamiento[0];

  return (
    <text
      className={css.etiquetaDirecta}
      x={x + dx}
      y={Math.max(g.margen.arriba + 8, Math.min(y + desplazamiento[1], g.margen.arriba + g.altoTrazado - 2))}
      textAnchor={ancla}
      style={{ fill: color(variableColor), stroke: color('--superficie-0') }}
      data-fig-en={textoEn ?? texto}
      data-primitiva="etiqueta-directa"
    >
      {texto}
    </text>
  );
}

/* ================================================================== */
/* UmbralDeclarado — un umbral NUNCA aparece sin su supuesto           */
/* ================================================================== */

export function UmbralDeclarado({
  valor,
  etiqueta,
  etiquetaEn,
  variableColor = '--sem-atencion',
}: {
  valor: number;
  etiqueta: string;
  etiquetaEn?: string;
  variableColor?: string;
}) {
  const { geometria: g } = useGrafico();
  const y = g.y(valor);
  if (!Number.isFinite(y)) return null;
  return (
    <g data-primitiva="umbral-declarado">
      <line
        className={css.umbral}
        x1={g.margen.izquierda}
        y1={y}
        x2={g.margen.izquierda + g.anchoTrazado}
        y2={y}
        style={{ stroke: color(variableColor) }}
      />
      <text
        className={css.etiquetaUmbral}
        x={g.margen.izquierda + 4}
        y={y - 4}
        style={{ fill: color(variableColor) }}
        data-fig-en={etiquetaEn ?? etiqueta}
      >
        {etiqueta}
      </text>
    </g>
  );
}

/* ================================================================== */
/* CursorGrafico — un unico cursor, arrastrable y navegable por teclado */
/* ================================================================== */

export interface PropsCursorGrafico {
  fecha: string;
  onFecha?(t: string): void;
  /** Contenido opcional en la cabeza del cursor. */
  cabeza?: ReactNode;
  interactivo?: boolean;
}

export function CursorGrafico({ fecha, onFecha, cabeza, interactivo = true }: PropsCursorGrafico) {
  const { geometria: g } = useGrafico();
  const x = g.x(fecha);
  if (!Number.isFinite(x)) return null;

  const alPuntero = (e: React.PointerEvent<SVGRectElement>) => {
    if (!onFecha) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const caja = svg.getBoundingClientRect();
    const px = ((e.clientX - caja.left) / caja.width) * g.ancho;
    onFecha(g.xInversa(Math.max(g.margen.izquierda, Math.min(px, g.margen.izquierda + g.anchoTrazado))));
  };

  return (
    <g data-primitiva="cursor-grafico">
      {interactivo && onFecha && (
        <rect
          className={css.zonaCaptura}
          x={g.margen.izquierda}
          y={g.margen.arriba}
          width={g.anchoTrazado}
          height={g.altoTrazado}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            alPuntero(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) alPuntero(e);
          }}
          onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
        />
      )}
      <line
        className={css.cursor}
        x1={x}
        y1={g.margen.arriba}
        x2={x}
        y2={g.margen.arriba + g.altoTrazado}
        style={{ stroke: color('--dato-cursor') }}
      />
      <polygon
        className={css.cursorAsa}
        points={`${x - 4},${g.margen.arriba} ${x + 4},${g.margen.arriba} ${x},${g.margen.arriba + 5}`}
        style={{ fill: color('--dato-cursor') }}
      />
      {cabeza}
    </g>
  );
}

/** Utilidad: rectangulo de fondo del trazado, para delimitarlo sin marco pesado. */
export function FondoTrazado({ g }: { g: Geometria }) {
  return (
    <rect
      x={g.margen.izquierda}
      y={g.margen.arriba}
      width={g.anchoTrazado}
      height={g.altoTrazado}
      style={{ fill: 'none', stroke: color('--linea-sutil'), strokeWidth: 1 }}
      aria-hidden="true"
    />
  );
}

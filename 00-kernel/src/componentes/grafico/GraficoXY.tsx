import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { scaleLinear } from 'd3-scale';
import type { Dominio, Metodo } from '../../tipos';
import { num, numEn } from '../../dominio/formato';
import { MARGEN_DEFECTO, type Margen } from './escalas';
import { MarcoFigura, type TablaFigura } from './MarcoFigura';
import css from './primitivas.module.css';

/**
 * Figura de dos ejes numericos: somatocarta, BIVA, perfil fuerza-velocidad,
 * asimetria bilateral. Comparte el contrato de `<Grafico>`: pregunta en
 * lenguaje natural, escala declarada y alternativa tabular obligatoria.
 */

export interface GeometriaXY {
  ancho: number;
  alto: number;
  margen: Margen;
  anchoTrazado: number;
  altoTrazado: number;
  x(v: number): number;
  y(v: number): number;
  dominioX: [number, number];
  dominioY: [number, number];
  marcasX: number[];
  marcasY: number[];
}

const CtxXY = createContext<GeometriaXY | null>(null);

export function useGraficoXY(): GeometriaXY {
  const c = useContext(CtxXY);
  if (!c) throw new Error('Las primitivas XY solo pueden usarse dentro de <GraficoXY>');
  return c;
}

export interface PropsGraficoXY {
  pregunta: string;
  preguntaEn: string;
  unidad: string;
  dominioX: [number, number];
  dominioY: [number, number];
  tabla: TablaFigura;
  children(g: GeometriaXY): ReactNode;
  etiquetaX: string;
  etiquetaXEn: string;
  etiquetaY: string;
  etiquetaYEn: string;
  metodo?: Metodo;
  dominio?: Dominio;
  nombreInstrumento?: string;
  alto?: number;
  margen?: Partial<Margen>;
  notaEscala?: string;
  supuestos?: string[];
  acciones?: ReactNode;
  nombreArchivo?: string;
  className?: string;
  decimales?: number;
  /** Invierte el eje Y (BIVA dibuja la reactancia hacia arriba). */
  yInvertido?: boolean;
}

export function GraficoXY({
  pregunta,
  preguntaEn,
  unidad,
  dominioX,
  dominioY,
  tabla,
  children,
  etiquetaX,
  etiquetaXEn,
  etiquetaY,
  etiquetaYEn,
  metodo,
  dominio,
  nombreInstrumento,
  alto = 300,
  margen,
  notaEscala,
  supuestos,
  acciones,
  nombreArchivo,
  className,
  decimales,
  yInvertido = false,
}: PropsGraficoXY) {
  return (
    <MarcoFigura
      pregunta={pregunta}
      preguntaEn={preguntaEn}
      unidad={unidad}
      tabla={tabla}
      alto={alto}
      metodo={metodo}
      dominio={dominio}
      nombreInstrumento={nombreInstrumento}
      notaEscala={notaEscala}
      supuestos={supuestos}
      acciones={acciones}
      nombreArchivo={nombreArchivo}
      className={className}
    >
      {(ancho) => (
        <CuerpoXY
          ancho={ancho}
          alto={alto}
          dominioX={dominioX}
          dominioY={dominioY}
          margen={margen}
          etiquetaX={etiquetaX}
          etiquetaXEn={etiquetaXEn}
          etiquetaY={etiquetaY}
          etiquetaYEn={etiquetaYEn}
          decimales={decimales}
          yInvertido={yInvertido}
        >
          {children}
        </CuerpoXY>
      )}
    </MarcoFigura>
  );
}

function CuerpoXY({
  ancho,
  alto,
  dominioX,
  dominioY,
  margen,
  etiquetaX,
  etiquetaXEn,
  etiquetaY,
  etiquetaYEn,
  decimales,
  yInvertido,
  children,
}: {
  ancho: number;
  alto: number;
  dominioX: [number, number];
  dominioY: [number, number];
  margen?: Partial<Margen>;
  etiquetaX: string;
  etiquetaXEn: string;
  etiquetaY: string;
  etiquetaYEn: string;
  decimales?: number;
  yInvertido: boolean;
  children(g: GeometriaXY): ReactNode;
}) {
  const g = useMemo<GeometriaXY>(() => {
    const m: Margen = { ...MARGEN_DEFECTO, abajo: 38, izquierda: 56, ...margen };
    const anchoTrazado = Math.max(1, ancho - m.izquierda - m.derecha);
    const altoTrazado = Math.max(1, alto - m.arriba - m.abajo);
    const ex = scaleLinear().domain(dominioX).range([m.izquierda, m.izquierda + anchoTrazado]);
    const ey = scaleLinear()
      .domain(dominioY)
      .range(yInvertido ? [m.arriba, m.arriba + altoTrazado] : [m.arriba + altoTrazado, m.arriba]);
    return {
      ancho,
      alto,
      margen: m,
      anchoTrazado,
      altoTrazado,
      x: (v) => ex(v),
      y: (v) => ey(v),
      dominioX,
      dominioY,
      marcasX: ex.ticks(Math.max(2, Math.floor(anchoTrazado / 70))),
      marcasY: ey.ticks(Math.max(2, Math.floor(altoTrazado / 42))),
    };
  }, [ancho, alto, dominioX, dominioY, margen, yInvertido]);

  const color = (v: string) => `var(${v})`;
  const yBase = g.margen.arriba + g.altoTrazado;

  return (
    <CtxXY.Provider value={g}>
      <g data-margen-izquierda={g.margen.izquierda} aria-hidden="true">
        {g.marcasY.map((v) => (
          <g key={`y${v}`}>
            <line
              className={css.reticula}
              x1={g.margen.izquierda}
              y1={g.y(v)}
              x2={g.margen.izquierda + g.anchoTrazado}
              y2={g.y(v)}
              style={{ stroke: color('--dato-reticula') }}
            />
            <text
              className={css.etiquetaEje}
              x={g.margen.izquierda - 7}
              y={g.y(v) + 3.2}
              textAnchor="end"
              style={{ fill: color('--texto-3') }}
              data-fig-en={numEn(v, decimales)}
            >
              {num(v, decimales)}
            </text>
          </g>
        ))}
        {g.marcasX.map((v) => (
          <g key={`x${v}`}>
            <line
              className={css.reticula}
              x1={g.x(v)}
              y1={g.margen.arriba}
              x2={g.x(v)}
              y2={yBase}
              style={{ stroke: color('--dato-reticula') }}
            />
            <text
              className={css.etiquetaEje}
              x={g.x(v)}
              y={yBase + 15}
              textAnchor="middle"
              style={{ fill: color('--texto-3') }}
              data-fig-en={numEn(v, decimales)}
            >
              {num(v, decimales)}
            </text>
          </g>
        ))}
        <line
          className={css.eje}
          x1={g.margen.izquierda}
          y1={yBase}
          x2={g.margen.izquierda + g.anchoTrazado}
          y2={yBase}
          style={{ stroke: color('--dato-eje') }}
        />
        <line
          className={css.eje}
          x1={g.margen.izquierda}
          y1={g.margen.arriba}
          x2={g.margen.izquierda}
          y2={yBase}
          style={{ stroke: color('--dato-eje') }}
        />
        <text
          className={css.tituloEje}
          x={g.margen.izquierda + g.anchoTrazado}
          y={yBase + 30}
          textAnchor="end"
          style={{ fill: color('--texto-2') }}
          data-fig-en={etiquetaXEn}
        >
          {etiquetaX}
        </text>
        <text
          className={css.tituloEje}
          x={-(g.margen.arriba + 4)}
          y={13}
          transform="rotate(-90)"
          textAnchor="end"
          style={{ fill: color('--texto-2') }}
          data-fig-en={etiquetaYEn}
        >
          {etiquetaY}
        </text>
      </g>
      {children(g)}
    </CtxXY.Provider>
  );
}

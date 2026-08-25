import { createContext, useContext } from 'react';
import type { Geometria } from './escalas';

export interface ContextoGrafico {
  geometria: Geometria;
  /** Identificador de la figura, para enlazar marcas y celdas de la tabla. */
  idFigura: string;
  /** `true` mientras se prepara la figura para exportacion. */
  exportando: boolean;
}

export const CtxGrafico = createContext<ContextoGrafico | null>(null);

export function useGrafico(): ContextoGrafico {
  const c = useContext(CtxGrafico);
  if (!c) {
    throw new Error(
      'Las primitivas de grafico solo pueden usarse dentro de <Grafico>: es <Grafico> quien garantiza la alternativa tabular.',
    );
  }
  return c;
}

/**
 * Eje temporal compartido entre planchas apiladas (RF-FIR-001).
 * Cuando existe, todas las planchas del grupo usan EXACTAMENTE el mismo
 * margen izquierdo y el mismo dominio X: la alineacion es al pixel por
 * construccion, no por ajuste manual.
 */
export interface ContextoEjeCompartido {
  dominioX: [string, string];
  margenIzquierda: number;
  margenDerecha: number;
  /** Fecha bajo el cursor, en pixeles, para dibujar la guia vertical. */
  fechaCursor: string;
  setFechaCursor(t: string): void;
}

export const CtxEjeCompartido = createContext<ContextoEjeCompartido | null>(null);
export const useEjeCompartido = (): ContextoEjeCompartido | null => useContext(CtxEjeCompartido);

import type { Medicion, Metodo } from '../tipos';
import { mismosMetodos } from '../tipos';

/**
 * RF-KRN-008 · Comparacion segura de dos mediciones.
 * Una diferencia por debajo del ETM NO se presenta como cambio.
 * Dos metodos distintos NO se restan: se declara la incomparabilidad.
 */
export type ResultadoDelta =
  | { tipo: 'incomparable'; metodoA: Metodo; metodoB: Metodo }
  | { tipo: 'sin_dato'; falta: 'antes' | 'despues' | 'ambos' }
  | {
      tipo: 'sin_cambio_detectable';
      delta: number;
      umbral: number;
      fuenteUmbral: string;
      unidad: string;
    }
  | {
      tipo: 'cambio';
      delta: number;
      deltaPorcentual: number | null;
      umbral: number | null;
      fuenteUmbral: string | null;
      unidad: string;
      direccion: 'sube' | 'baja';
    };

/**
 * Umbral de deteccion. Se prefiere el ETM del evaluador; si no existe se usa
 * el CV tecnico del instrumento; si no hay ninguno, no hay umbral y el cambio
 * se muestra SIN afirmar que supera el error de medida.
 */
export function umbralDeteccion(
  a: Medicion,
  b: Medicion,
): { umbral: number | null; fuente: string | null } {
  const etm = b.incertidumbre?.etm ?? a.incertidumbre?.etm;
  if (etm !== undefined) {
    return { umbral: etm, fuente: b.incertidumbre?.fuenteEtm ?? a.incertidumbre?.fuenteEtm ?? 'med.etm' };
  }
  const cv = b.incertidumbre?.cvPorcentual ?? a.incertidumbre?.cvPorcentual;
  if (cv !== undefined && typeof b.valor === 'number') {
    return { umbral: Math.abs(b.valor) * (cv / 100), fuente: 'CV técnico del instrumento' };
  }
  return { umbral: null, fuente: null };
}

export function compararMediciones(
  antes: Medicion | null,
  despues: Medicion | null,
): ResultadoDelta {
  if (!antes && !despues) return { tipo: 'sin_dato', falta: 'ambos' };
  if (!antes) return { tipo: 'sin_dato', falta: 'antes' };
  if (!despues) return { tipo: 'sin_dato', falta: 'despues' };

  // Bloqueo por codigo: metodos distintos no se comparan. Jamas.
  if (!mismosMetodos(antes.metodo, despues.metodo)) {
    return { tipo: 'incomparable', metodoA: antes.metodo, metodoB: despues.metodo };
  }
  if (antes.valor === null || despues.valor === null) {
    return { tipo: 'sin_dato', falta: antes.valor === null ? 'antes' : 'despues' };
  }

  const delta = despues.valor - antes.valor;
  const { umbral, fuente } = umbralDeteccion(antes, despues);

  if (umbral !== null && Math.abs(delta) < umbral) {
    return {
      tipo: 'sin_cambio_detectable',
      delta,
      umbral,
      fuenteUmbral: fuente ?? 'med.etm',
      unidad: despues.unidad,
    };
  }

  return {
    tipo: 'cambio',
    delta,
    deltaPorcentual: antes.valor !== 0 ? (delta / Math.abs(antes.valor)) * 100 : null,
    umbral,
    fuenteUmbral: fuente,
    unidad: despues.unidad,
    direccion: delta > 0 ? 'sube' : 'baja',
  };
}

/* ------------------------------------------------------------------ */
/* Propagacion de incertidumbre (RF-NUT-003)                           */
/* ------------------------------------------------------------------ */

export interface Magnitud {
  valor: number;
  /** Incertidumbre estandar (1 sigma), en las mismas unidades. */
  u: number;
  unidad: string;
  etiqueta: string;
}

/** Suma de magnitudes independientes: las incertidumbres se suman en cuadratura. */
export function sumar(...ms: Magnitud[]): Magnitud {
  const valor = ms.reduce((s, m) => s + m.valor, 0);
  const u = Math.sqrt(ms.reduce((s, m) => s + m.u * m.u, 0));
  return { valor, u, unidad: ms[0]?.unidad ?? '', etiqueta: ms.map((m) => m.etiqueta).join(' + ') };
}

/** Producto por escalar exacto. */
export function escalar(m: Magnitud, k: number, etiqueta = m.etiqueta): Magnitud {
  return { valor: m.valor * k, u: Math.abs(m.u * k), unidad: m.unidad, etiqueta };
}

/** Producto de dos magnitudes: incertidumbres relativas en cuadratura. */
export function multiplicar(a: Magnitud, b: Magnitud, unidad: string, etiqueta: string): Magnitud {
  const valor = a.valor * b.valor;
  const relA = a.valor !== 0 ? a.u / Math.abs(a.valor) : 0;
  const relB = b.valor !== 0 ? b.u / Math.abs(b.valor) : 0;
  return { valor, u: Math.abs(valor) * Math.sqrt(relA * relA + relB * relB), unidad, etiqueta };
}

/** Cociente de dos magnitudes. */
export function dividir(a: Magnitud, b: Magnitud, unidad: string, etiqueta: string): Magnitud {
  if (b.valor === 0) return { valor: NaN, u: NaN, unidad, etiqueta };
  const valor = a.valor / b.valor;
  const relA = a.valor !== 0 ? a.u / Math.abs(a.valor) : 0;
  const relB = b.u / Math.abs(b.valor);
  return { valor, u: Math.abs(valor) * Math.sqrt(relA * relA + relB * relB), unidad, etiqueta };
}

/** Funcion lineal y = m*x + n con incertidumbre solo en x. */
export function lineal(x: Magnitud, m: number, n: number, unidad: string, etiqueta: string): Magnitud {
  return { valor: m * x.valor + n, u: Math.abs(m * x.u), unidad, etiqueta };
}

/** Intervalo de confianza al 95 % (aprox. normal, k = 1,96). */
export const ic95 = (m: Magnitud): [number, number] => [
  m.valor - 1.96 * m.u,
  m.valor + 1.96 * m.u,
];

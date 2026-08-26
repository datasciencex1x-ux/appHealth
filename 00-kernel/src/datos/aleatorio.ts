/**
 * Generador pseudoaleatorio determinista (RF-KRN-017).
 * Semilla fija 42: la misma fixture en cada ejecucion, en cada maquina.
 * mulberry32 — 32 bits, periodo 2^32, suficiente para datos de demostracion.
 */
export const SEMILLA = 42;

export function crearAleatorio(semilla: number = SEMILLA): () => number {
  let a = semilla >>> 0;
  return function siguiente(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Dado {
  /** Real uniforme en [min, max). */
  entre(min: number, max: number): number;
  /** Entero uniforme en [min, max]. */
  entero(min: number, max: number): number;
  /** Normal por Box-Muller, truncada a +-4 sigma. */
  normal(media: number, desviacion: number): number;
  /** `true` con probabilidad p. */
  suerte(p: number): boolean;
  /** Un elemento de la lista. */
  uno<T>(lista: readonly T[]): T;
  /** Paseo aleatorio con reversion a la media (para series fisiologicas). */
  paseo(inicio: number, pasos: number, sigma: number, reversion?: number): number[];
}

export function crearDado(semilla: number = SEMILLA): Dado {
  const r = crearAleatorio(semilla);
  const dado: Dado = {
    entre: (min, max) => min + r() * (max - min),
    entero: (min, max) => Math.floor(min + r() * (max - min + 1)),
    normal(media, desviacion) {
      let u = 0;
      let v = 0;
      while (u === 0) u = r();
      while (v === 0) v = r();
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      return media + desviacion * Math.max(-4, Math.min(4, z));
    },
    suerte: (p) => r() < p,
    uno<T>(lista: readonly T[]): T {
      const i = Math.floor(r() * lista.length);
      const v = lista[Math.min(i, lista.length - 1)];
      if (v === undefined) throw new Error('lista vacia en Dado.uno');
      return v;
    },
    paseo(inicio, pasos, sigma, reversion = 0.06) {
      const salida: number[] = [];
      let x = inicio;
      for (let i = 0; i < pasos; i += 1) {
        x += dado.normal(0, sigma) + reversion * (inicio - x);
        salida.push(x);
      }
      return salida;
    },
  };
  return dado;
}

/** Identificador estable y legible, derivado del contador y no del reloj. */
export function crearContadorId(prefijo: string): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `${prefijo}-${String(n).padStart(5, '0')}`;
  };
}

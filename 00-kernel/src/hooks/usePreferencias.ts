import { useEffect } from 'react';
import { create } from 'zustand';

/**
 * Densidad y tema (RF-KRN-001, RF-SHL-007).
 * Ambos persistidos y aplicados como atributos en <html>, para que el sistema
 * entero cambie con un unico multiplicador y una unica paleta.
 */

export type Densidad = 'comoda' | 'compacta';
export type Tema = 'claro' | 'oscuro';

const CLAVE_DENSIDAD = 'ah.densidad';
const CLAVE_TEMA = 'ah.tema';

const leer = <T extends string>(clave: string, permitidos: readonly T[], porDefecto: T): T => {
  if (typeof localStorage === 'undefined') return porDefecto;
  try {
    const v = localStorage.getItem(clave) as T | null;
    return v && permitidos.includes(v) ? v : porDefecto;
  } catch {
    return porDefecto;
  }
};

const guardar = (clave: string, valor: string): void => {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(clave, valor);
  } catch {
    /* modo privado: la preferencia dura lo que la sesion */
  }
};

const temaDelSistema = (): Tema => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'claro';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
};

export interface EstadoPreferencias {
  densidad: Densidad;
  tema: Tema;
  setDensidad(d: Densidad): void;
  setTema(t: Tema): void;
  alternarDensidad(): void;
  alternarTema(): void;
}

export const almacenPreferencias = create<EstadoPreferencias>((set, get) => ({
  densidad: leer(CLAVE_DENSIDAD, ['comoda', 'compacta'] as const, 'comoda'),
  tema: leer(CLAVE_TEMA, ['claro', 'oscuro'] as const, temaDelSistema()),
  setDensidad(densidad) {
    guardar(CLAVE_DENSIDAD, densidad);
    set({ densidad });
  },
  setTema(tema) {
    guardar(CLAVE_TEMA, tema);
    set({ tema });
  },
  alternarDensidad() {
    get().setDensidad(get().densidad === 'comoda' ? 'compacta' : 'comoda');
  },
  alternarTema() {
    get().setTema(get().tema === 'claro' ? 'oscuro' : 'claro');
  },
}));

export const useDensidad = () => almacenPreferencias((s) => s.densidad);
export const useTema = () => almacenPreferencias((s) => s.tema);
export const usePreferencias = almacenPreferencias;

/** Aplica las preferencias al documento. Se monta una vez, en la shell. */
export function useAplicarPreferencias(): void {
  const densidad = almacenPreferencias((s) => s.densidad);
  const tema = almacenPreferencias((s) => s.tema);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.densidad = densidad;
    document.documentElement.dataset.tema = tema;
  }, [densidad, tema]);
}

/** `true` si el usuario pidio menos movimiento. Ninguna animacion retrasa un dato. */
export function usaMovimientoReducido(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

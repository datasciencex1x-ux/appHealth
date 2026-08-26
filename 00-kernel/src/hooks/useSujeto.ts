import { create } from 'zustand';
import type { Sujeto } from '../tipos';

/** Sujeto en contexto. La shell lo fija; los modulos lo leen. Nunca lo duplican. */
export interface EstadoSujeto {
  sujetoId: string | null;
  sujeto: Sujeto | null;
  sujetos: Sujeto[];
  setSujetos(s: Sujeto[]): void;
  seleccionar(id: string | null): void;
}

export const almacenSujeto = create<EstadoSujeto>((set, get) => ({
  sujetoId: null,
  sujeto: null,
  sujetos: [],
  setSujetos(sujetos) {
    const actual = get().sujetoId;
    set({ sujetos, sujeto: sujetos.find((s) => s.id === actual) ?? null });
  },
  seleccionar(sujetoId) {
    set({ sujetoId, sujeto: get().sujetos.find((s) => s.id === sujetoId) ?? null });
  },
}));

export const useSujeto = almacenSujeto;

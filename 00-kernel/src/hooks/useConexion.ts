import { create } from 'zustand';
import type { ElementoCola, Medicion } from '../tipos';

/**
 * RF-KRN-014 · Conexion y cola sin conexion.
 *
 * `encolar()` CONSERVA la `fechaMedicion` original. Un registro tomado en la
 * piscina a las 07:12 y sincronizado a las 19:40 sigue siendo un dato de las
 * 07:12: la hora de sincronizacion no contamina el eje temporal.
 */

export interface EstadoConexion {
  enLinea: boolean;
  cola: ElementoCola[];
  sincronizando: boolean;
  ultimaSincronizacion: string | null;
  setEnLinea(v: boolean): void;
  encolar(m: Medicion<number | string | Record<string, unknown>>, ahora: string): ElementoCola;
  /** Envia la cola. Devuelve los elementos efectivamente enviados. */
  sincronizar(
    enviar: (e: ElementoCola) => Promise<void>,
    ahora: string,
  ): Promise<ElementoCola[]>;
  vaciar(): void;
}

let contador = 0;

export const almacenConexion = create<EstadoConexion>((set, get) => ({
  enLinea: typeof navigator === 'undefined' ? true : navigator.onLine,
  cola: [],
  sincronizando: false,
  ultimaSincronizacion: null,
  setEnLinea: (enLinea) => set({ enLinea }),

  encolar(m, ahora) {
    contador += 1;
    const elemento: ElementoCola = {
      id: `cola-${String(contador).padStart(5, '0')}`,
      // La medicion entra TAL CUAL: `fechaMedicion` no se toca.
      medicion: m,
      encoladoEn: ahora,
      intentos: 0,
    };
    set({ cola: [...get().cola, elemento] });
    return elemento;
  },

  async sincronizar(enviar, ahora) {
    if (get().sincronizando || !get().enLinea) return [];
    set({ sincronizando: true });
    const pendientes = [...get().cola];
    const enviados: ElementoCola[] = [];
    const fallidos: ElementoCola[] = [];
    for (const e of pendientes) {
      try {
        await enviar(e);
        enviados.push(e);
      } catch (err) {
        fallidos.push({
          ...e,
          intentos: e.intentos + 1,
          ultimoError: err instanceof Error ? err.message : String(err),
        });
      }
    }
    set({ cola: fallidos, sincronizando: false, ultimaSincronizacion: ahora });
    return enviados;
  },

  vaciar: () => set({ cola: [] }),
}));

export const useConexion = almacenConexion;

/** Enlaza el store a los eventos del navegador. Se monta una vez, en la shell. */
export function suscribirConexion(): () => void {
  if (typeof window === 'undefined') return () => {};
  const alConectar = () => almacenConexion.getState().setEnLinea(true);
  const alDesconectar = () => almacenConexion.getState().setEnLinea(false);
  window.addEventListener('online', alConectar);
  window.addEventListener('offline', alDesconectar);
  return () => {
    window.removeEventListener('online', alConectar);
    window.removeEventListener('offline', alDesconectar);
  };
}

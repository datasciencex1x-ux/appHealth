import { create } from 'zustand';
import type { EstadoSalvaguarda, ViaDerivacion } from '../tipos';
import { VIAS_DERIVACION, type CodigoPais } from '../constantes';

/**
 * RF-KRN-006 · Salvaguarda de conducta alimentaria y baja disponibilidad
 * energetica (LEA).
 *
 * Bandera GLOBAL. Cuando esta activa, la interfaz oculta TODOS los objetivos
 * numericos (peso, grasa, kcal objetivo) en todas las vistas, incluida la del
 * atleta, y muestra la via de derivacion del pais configurado.
 *
 * La salvaguarda no se "apaga" desde la interfaz de un entrenador: se resuelve
 * clinicamente. Aqui es estado del sistema, no una preferencia de usuario.
 */

export interface AlmacenSalvaguarda extends EstadoSalvaguarda {
  pais: CodigoPais;
  activar(motivo: string, cribadoId: string, desde: string): void;
  desactivar(): void;
  setPais(p: CodigoPais): void;
}

const via = (p: CodigoPais): ViaDerivacion => ({ ...VIAS_DERIVACION[p] });

export const almacenSalvaguarda = create<AlmacenSalvaguarda>((set) => ({
  activa: false,
  motivo: null,
  cribadoId: null,
  desde: null,
  pais: 'CL',
  via: via('CL'),
  activar: (motivo, cribadoId, desde) => set({ activa: true, motivo, cribadoId, desde }),
  desactivar: () => set({ activa: false, motivo: null, cribadoId: null, desde: null }),
  setPais: (pais) => set({ pais, via: via(pais) }),
}));

export const useSalvaguarda = almacenSalvaguarda;

/**
 * Guarda de presentacion: devuelve `null` en lugar del objetivo numerico
 * mientras la salvaguarda este activa. Los modulos la usan en vez de
 * consultar la bandera a mano, para que el olvido sea imposible.
 */
export function objetivoNumerico<T>(valor: T): T | null {
  return almacenSalvaguarda.getState().activa ? null : valor;
}

export function useObjetivoNumerico<T>(valor: T): T | null {
  const activa = useSalvaguarda((s) => s.activa);
  return activa ? null : valor;
}

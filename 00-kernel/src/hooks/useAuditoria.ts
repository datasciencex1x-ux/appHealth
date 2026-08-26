import { create } from 'zustand';
import type { EventoAuditoria } from '../tipos';

/**
 * RF-KRN-015 · Registro de auditoria.
 *
 * Consulta, exportacion, cambio de permiso, enmienda y escalado quedan
 * registrados y son CONSULTABLES POR EL TITULAR (RF-CON-005). El registro es
 * de solo anadir: no se edita ni se borra desde la interfaz.
 */

export interface EstadoAuditoria {
  eventos: EventoAuditoria[];
  registrar(e: Omit<EventoAuditoria, 'id'>): EventoAuditoria;
  cargar(e: EventoAuditoria[]): void;
  /** Acuse de recibo de un escalado (RF-CLI-012). */
  acusar(id: string, por: string, fecha: string): void;
  del(titularId: string): EventoAuditoria[];
}

let contador = 0;

export const almacenAuditoria = create<EstadoAuditoria>((set, get) => ({
  eventos: [],
  registrar(e) {
    contador += 1;
    const evento: EventoAuditoria = { ...e, id: `aud-${String(contador).padStart(6, '0')}` };
    set({ eventos: [evento, ...get().eventos] });
    return evento;
  },
  cargar(eventos) {
    contador = Math.max(contador, eventos.length);
    set({ eventos });
  },
  acusar(id, por, fecha) {
    set({
      eventos: get().eventos.map((e) => (e.id === id ? { ...e, acuse: { por, fecha } } : e)),
    });
  },
  del: (titularId) => get().eventos.filter((e) => e.titularId === titularId),
}));

/** Punto de entrada unico para registrar. Se llama desde repositorios y vistas. */
export const registrarAuditoria = (e: Omit<EventoAuditoria, 'id'>): EventoAuditoria =>
  almacenAuditoria.getState().registrar(e);

export const useAuditoria = almacenAuditoria;

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import type { CursorTemporal } from '../tipos';
import { HOY_DEMO, VENTANA_DEFECTO_DIAS } from '../constantes';
import { diasEntre, soloDia, sumarDias } from '../dominio/fechas';

/**
 * RF-KRN-004 · Cursor temporal unico.
 *
 * Hay UN cursor en toda la plataforma. Ningun modulo guarda su propia fecha.
 * El estado vive aqui y se sincroniza con la URL (`?t=`, `?desde=`, `?hasta=`)
 * para que un enlace reproduzca exactamente la misma ventana temporal.
 */

export interface EstadoCursor extends CursorTemporal {
  /** "Hoy" del sistema. En la demostracion es una constante reproducible. */
  hoy: string;
  setFecha(fecha: string): void;
  setRango(rango: [string, string]): void;
  /** Mueve la fecha n dias dentro del rango, sin salirse de el. */
  desplazar(dias: number): void;
  /** Encaja el rango alrededor de la fecha actual. */
  setVentana(dias: number): void;
  reiniciar(): void;
}

const leerUrl = (): Partial<CursorTemporal> => {
  if (typeof window === 'undefined') return {};
  const p = new URLSearchParams(window.location.search);
  const t = p.get('t');
  const desde = p.get('desde');
  const hasta = p.get('hasta');
  const salida: Partial<CursorTemporal> = {};
  if (t && /^\d{4}-\d{2}-\d{2}$/.test(t)) salida.fecha = t;
  if (desde && hasta && /^\d{4}-\d{2}-\d{2}$/.test(desde) && /^\d{4}-\d{2}-\d{2}$/.test(hasta)) {
    salida.rango = [desde, hasta];
  }
  return salida;
};

let ultimaUrl = '';
const escribirUrl = (c: CursorTemporal): void => {
  if (typeof window === 'undefined') return;
  const p = new URLSearchParams(window.location.search);
  p.set('t', c.fecha);
  p.set('desde', c.rango[0]);
  p.set('hasta', c.rango[1]);
  const nueva = `${window.location.pathname}?${p.toString()}${window.location.hash}`;
  if (nueva === ultimaUrl) return;
  ultimaUrl = nueva;
  window.history.replaceState(window.history.state, '', nueva);
};

const inicial = (): CursorTemporal => {
  const url = leerUrl();
  const fecha = url.fecha ?? HOY_DEMO;
  const rango =
    url.rango ?? ([sumarDias(fecha, -VENTANA_DEFECTO_DIAS), fecha] as [string, string]);
  return { fecha, rango };
};

const acotar = (fecha: string, [desde, hasta]: [string, string]): string => {
  if (fecha < desde) return desde;
  if (fecha > hasta) return hasta;
  return fecha;
};

export const almacenCursor = create<EstadoCursor>((set, get) => {
  const base = inicial();
  return {
    ...base,
    hoy: HOY_DEMO,
    setFecha(fecha) {
      const f = acotar(soloDia(fecha), get().rango);
      set({ fecha: f });
      escribirUrl({ fecha: f, rango: get().rango });
    },
    setRango(rango) {
      const r: [string, string] = [soloDia(rango[0]), soloDia(rango[1])];
      const f = acotar(get().fecha, r);
      set({ rango: r, fecha: f });
      escribirUrl({ fecha: f, rango: r });
    },
    desplazar(dias) {
      get().setFecha(sumarDias(get().fecha, dias));
    },
    setVentana(dias) {
      const hasta = get().rango[1];
      get().setRango([sumarDias(hasta, -dias), hasta]);
    },
    reiniciar() {
      const r: [string, string] = [sumarDias(HOY_DEMO, -VENTANA_DEFECTO_DIAS), HOY_DEMO];
      set({ fecha: HOY_DEMO, rango: r });
      escribirUrl({ fecha: HOY_DEMO, rango: r });
    },
  };
});

/** Suscripcion al cursor global. Todos los modulos leen de aqui. */
export const useCursorTemporal = almacenCursor;

/** Numero de dias de la ventana activa. */
export const useDiasVentana = (): number =>
  useCursorTemporal((s) => diasEntre(s.rango[0], s.rango[1]) + 1);

/**
 * Sincroniza el cursor con la navegacion del historial (boton atras del
 * navegador). Se monta una sola vez, en la shell.
 */
export function suscribirHistorial(): () => void {
  if (typeof window === 'undefined') return () => {};
  const alVolver = () => {
    const url = leerUrl();
    const s = almacenCursor.getState();
    if (url.rango && (url.rango[0] !== s.rango[0] || url.rango[1] !== s.rango[1])) {
      almacenCursor.setState({ rango: url.rango });
    }
    if (url.fecha && url.fecha !== s.fecha) almacenCursor.setState({ fecha: url.fecha });
  };
  window.addEventListener('popstate', alVolver);
  return () => window.removeEventListener('popstate', alVolver);
}

/** Version con `useSyncExternalStore` para consumidores fuera de React-Zustand. */
export function useCursorPlano(): CursorTemporal {
  return useSyncExternalStore(
    almacenCursor.subscribe,
    () => {
      const s = almacenCursor.getState();
      return s as CursorTemporal;
    },
    () => almacenCursor.getState() as CursorTemporal,
  );
}

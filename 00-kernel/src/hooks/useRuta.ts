import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * Enrutador minimo del kernel.
 *
 * Se implementa aqui, y no con una dependencia externa, por dos razones que
 * constan en DECISIONES.md (D-KRN-03): el cursor temporal vive en la query
 * string y necesita coexistir con la navegacion sin que ninguna de las dos
 * pise a la otra; y la superficie que necesitamos son 13 rutas planas.
 *
 * Regla: navegar NUNCA pierde el cursor temporal (`t`, `desde`, `hasta`).
 */

const CLAVES_CURSOR = ['t', 'desde', 'hasta'] as const;

type Escucha = () => void;
const escuchas = new Set<Escucha>();

const notificar = (): void => {
  for (const e of escuchas) e();
};

const suscribir = (e: Escucha): (() => void) => {
  escuchas.add(e);
  return () => {
    escuchas.delete(e);
  };
};

let instantanea = '/';
const leer = (): string => {
  if (typeof window === 'undefined') return '/';
  const actual = window.location.pathname + window.location.search;
  if (actual !== instantanea) instantanea = actual;
  return instantanea;
};
leer();

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    leer();
    notificar();
  });
}

export interface OpcionesNavegacion {
  /** Parametros de consulta adicionales. */
  parametros?: Record<string, string | number | undefined>;
  /** `true` para sustituir la entrada del historial en lugar de apilarla. */
  reemplazar?: boolean;
}

/**
 * Navega conservando siempre la ventana temporal activa.
 * `ruta` puede llevar su propia query: sus parametros tienen prioridad.
 */
export function navegar(ruta: string, o: OpcionesNavegacion = {}): void {
  if (typeof window === 'undefined') return;
  const [camino = '/', consultaRuta = ''] = ruta.split('?');
  const actuales = new URLSearchParams(window.location.search);
  const salida = new URLSearchParams();

  // 1. El cursor temporal sobrevive a toda navegacion.
  for (const k of CLAVES_CURSOR) {
    const v = actuales.get(k);
    if (v !== null) salida.set(k, v);
  }
  // 2. Parametros embebidos en la ruta destino.
  for (const [k, v] of new URLSearchParams(consultaRuta)) salida.set(k, v);
  // 3. Parametros explicitos.
  for (const [k, v] of Object.entries(o.parametros ?? {})) {
    if (v !== undefined) salida.set(k, String(v));
  }

  const url = `${camino}${salida.toString() ? `?${salida.toString()}` : ''}`;
  if (o.reemplazar) window.history.replaceState(window.history.state, '', url);
  else window.history.pushState(window.history.state, '', url);
  leer();
  notificar();
}

/** Ruta activa (camino + consulta). Se re-renderiza al navegar. */
export function useRuta(): string {
  return useSyncExternalStore(suscribir, leer, () => '/');
}

export function useCamino(): string {
  const ruta = useRuta();
  return ruta.split('?')[0] ?? '/';
}

export function useParametro(clave: string): string | null {
  const ruta = useRuta();
  const consulta = ruta.split('?')[1] ?? '';
  return new URLSearchParams(consulta).get(clave);
}

export function useNavegar(): (ruta: string, o?: OpcionesNavegacion) => void {
  return useCallback(navegar, []);
}

/**
 * Devuelve el foco al comienzo del contenido tras cambiar de ruta,
 * para que la navegacion por teclado no quede huerfana (RF-SHL-011).
 */
export function useFocoTrasNavegar(ref: { current: HTMLElement | null }): void {
  const camino = useCamino();
  useEffect(() => {
    const nodo = ref.current;
    if (!nodo) return;
    nodo.setAttribute('tabindex', '-1');
    nodo.focus({ preventScroll: true });
  }, [camino, ref]);
}

/** Escribe un parametro sin cambiar de ruta. */
export function setParametro(clave: string, valor: string | undefined): void {
  if (typeof window === 'undefined') return;
  const p = new URLSearchParams(window.location.search);
  if (valor === undefined) p.delete(clave);
  else p.set(clave, valor);
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${p.toString() ? `?${p.toString()}` : ''}`,
  );
  leer();
  notificar();
}

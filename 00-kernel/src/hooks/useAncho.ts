import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Ancho medido de un contenedor. Los graficos son responsivos sin recurrir a
 * `viewBox` elastico: el trazado se recalcula, de modo que la tipografia y el
 * grosor de linea NUNCA se deforman.
 */
export function useAncho<T extends HTMLElement>(
  porDefecto = 640,
): [RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(porDefecto);

  useEffect(() => {
    const nodo = ref.current;
    if (!nodo) return;

    const medir = () => {
      const w = nodo.getBoundingClientRect().width;
      if (w > 0) setAncho(Math.round(w));
    };
    medir();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', medir);
      return () => window.removeEventListener('resize', medir);
    }
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  return [ref, ancho];
}

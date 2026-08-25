import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

/** jsdom no implementa ResizeObserver: los graficos miden su contenedor con el. */
class ObservadorTamanoFalso {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??= ObservadorTamanoFalso as unknown as typeof ResizeObserver;

/** jsdom devuelve 0 en getBoundingClientRect: fijamos un ancho estable de 800 px. */
const rectOriginal = Element.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect = function medir(this: Element): DOMRect {
  const r = rectOriginal.call(this);
  if (r.width === 0 && r.height === 0) {
    return { ...r, width: 800, height: 240, top: 0, left: 0, right: 800, bottom: 240, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  }
  return r;
};

if (!window.matchMedia) {
  window.matchMedia = ((consulta: string) => ({
    matches: false,
    media: consulta,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

Element.prototype.scrollIntoView ??= () => {};

/** jsdom no implementa las URL de objeto: las exportaciones a fichero las usan. */
if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = () => 'blob:ah-test';
  URL.revokeObjectURL = () => {};
}
const proto = Element.prototype as unknown as Record<string, unknown>;
proto['setPointerCapture'] ??= () => {};
proto['releasePointerCapture'] ??= () => {};
proto['hasPointerCapture'] ??= () => false;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
});

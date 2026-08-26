import { es } from './es';
import { figEn } from './figEn';

export type Parametros = Record<string, string | number>;

const interpolar = (plantilla: string, p?: Parametros): string => {
  if (!p) return plantilla;
  return plantilla.replace(/\{(\w+)\}/g, (coincidencia, clave: string) => {
    const v = p[clave];
    return v === undefined ? coincidencia : String(v);
  });
};

/**
 * Texto de interfaz. Todo texto visible pasa por aqui (RF-KRN-016).
 * Si la clave no esta en el diccionario, la propia clave es el texto fuente.
 */
export function t(clave: string, p?: Parametros): string {
  const bruto = es[clave] ?? clave;
  return interpolar(bruto, p);
}

/**
 * Etiqueta de figura exportable, en ingles (RF-INF-004).
 * Registra las claves sin traduccion para que `verifica-invariantes` las liste.
 */
const faltantesFig = new Set<string>();

export function tFig(clave: string, p?: Parametros): string {
  const bruto = figEn[clave];
  if (bruto === undefined) {
    faltantesFig.add(clave);
    return interpolar(clave, p);
  }
  return interpolar(bruto, p);
}

export const clavesFiguraSinTraduccion = (): string[] => [...faltantesFig].sort();

export { es, figEn };

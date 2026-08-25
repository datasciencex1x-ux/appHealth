/** Formato numerico. Cifras tabulares, decimales segun magnitud, nunca cifras desnudas. */

export const decimalesPorMagnitud = (v: number): number => {
  const a = Math.abs(v);
  if (a === 0) return 0;
  if (a < 0.1) return 3;
  if (a < 1) return 2;
  if (a < 10) return 2;
  if (a < 100) return 1;
  return 0;
};

/**
 * Un entero se muestra como entero: anadirle un decimal inventado sugiere una
 * precision que la medicion no tiene. Cuando una columna exige alineacion,
 * el llamante fija `decimales` explicitamente.
 */
export function num(v: number, decimales?: number): string {
  const d = decimales ?? (Number.isInteger(v) ? 0 : decimalesPorMagnitud(v));
  const s = v.toFixed(d);
  // Separador decimal en espanol; separador de millar fino para no romper la retícula
  const [ent = '0', dec] = s.split('.');
  const signo = ent.startsWith('-') ? '-' : '';
  const digitos = signo ? ent.slice(1) : ent;
  const conMillar = digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return dec ? `${signo}${conMillar},${dec}` : `${signo}${conMillar}`;
}

/** Formato ingles para figuras exportables (punto decimal). */
export function numEn(v: number, decimales?: number): string {
  const d = decimales ?? (Number.isInteger(v) ? 0 : decimalesPorMagnitud(v));
  return v.toFixed(d);
}

export const conSigno = (v: number, decimales?: number): string =>
  `${v > 0 ? '+' : ''}${num(v, decimales)}`;

export const porcentaje = (v: number, decimales = 0): string => `${num(v, decimales)} %`;

export const intervalo = ([a, b]: [number, number], decimales?: number): string =>
  `${num(a, decimales)} – ${num(b, decimales)}`;

/** Nombre corto de unidad tal y como debe leerse en pantalla. */
export const UNIDADES_LEGIBLES: Record<string, string> = {
  kg: 'kg',
  g: 'g',
  '%': '%',
  'kg/m2': 'kg/m²',
  'g/cm2': 'g/cm²',
  'ng/mL': 'ng/mL',
  'g/dL': 'g/dL',
  'ng/dL': 'ng/dL',
  'kcal/kg FFM': 'kcal/kg FFM',
  kcal: 'kcal',
  ms: 'ms',
  lpm: 'lpm',
  ua: 'u.a.',
  m: 'm',
  cm: 'cm',
  km: 'km',
  's': 's',
  min: 'min',
  h: 'h',
  W: 'W',
  'm/s': 'm/s',
  'g/kg': 'g/kg',
  'mL/kg/min': 'mL/kg/min',
  'ohm': 'Ω',
  'grados': '°',
  'puntos': 'pt',
};

export const unidadLegible = (u: string): string => UNIDADES_LEGIBLES[u] ?? u;

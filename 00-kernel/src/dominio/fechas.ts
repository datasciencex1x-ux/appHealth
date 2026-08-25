/**
 * Fechas en el eje temporal unico. Todo el sistema habla en dias ISO (YYYY-MM-DD)
 * y conserva la hora original de la medicion en `fechaMedicion` completa.
 */

const MS_DIA = 86_400_000;

export const soloDia = (iso: string): string => iso.slice(0, 10);

export const aFecha = (iso: string): Date => new Date(`${soloDia(iso)}T00:00:00Z`);

export const deFecha = (d: Date): string => d.toISOString().slice(0, 10);

export const sumarDias = (iso: string, dias: number): string =>
  deFecha(new Date(aFecha(iso).getTime() + dias * MS_DIA));

export const diasEntre = (a: string, b: string): number =>
  Math.round((aFecha(b).getTime() - aFecha(a).getTime()) / MS_DIA);

export const enRango = (iso: string, [desde, hasta]: [string, string]): boolean => {
  const d = soloDia(iso);
  return d >= soloDia(desde) && d <= soloDia(hasta);
};

export const rangoDias = (desde: string, hasta: string): string[] => {
  const salida: string[] = [];
  const n = diasEntre(desde, hasta);
  for (let i = 0; i <= n; i += 1) salida.push(sumarDias(desde, i));
  return salida;
};

/** Lunes de la semana ISO a la que pertenece la fecha. */
export const inicioSemana = (iso: string): string => {
  const d = aFecha(iso);
  const dia = (d.getUTCDay() + 6) % 7; // 0 = lunes
  return sumarDias(iso, -dia);
};

export const numeroSemanaIso = (iso: string): number => {
  const d = aFecha(iso);
  const jueves = new Date(d.getTime());
  jueves.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const primero = new Date(Date.UTC(jueves.getUTCFullYear(), 0, 4));
  return 1 + Math.round((jueves.getTime() - primero.getTime()) / (7 * MS_DIA));
};

const MESES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

/** '2025-03-04' -> '4 mar 2025'. Sin dependencia de Intl para ser estable en test. */
export const fechaLegible = (iso: string, conAnio = true): string => {
  const d = aFecha(iso);
  const mes = MESES[d.getUTCMonth()] ?? '';
  return conAnio
    ? `${d.getUTCDate()} ${mes} ${d.getUTCFullYear()}`
    : `${d.getUTCDate()} ${mes}`;
};

export const horaLegible = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

/**
 * Antiguedad en lenguaje llano. La antiguedad es parte del dato, no un detalle
 * de la ficha (§3 `caducado`).
 */
export const antiguedad = (iso: string, hoy: string): string => {
  const d = diasEntre(iso, hoy);
  if (d < 0) return `en ${-d} d`;
  if (d === 0) return 'hoy';
  if (d === 1) return 'ayer';
  if (d < 30) return `hace ${d} d`;
  const meses = Math.round(d / 30.44);
  if (meses < 24) return `hace ${meses} mes${meses === 1 ? '' : 'es'}`;
  return `hace ${Math.round(d / 365.25)} años`;
};

export const estaCaducado = (iso: string, hoy: string, umbralDias: number): boolean =>
  diasEntre(iso, hoy) > umbralDias;

/** Umbral de caducidad por dominio, en dias (RF-SHL-004). Configurable. */
export const UMBRAL_CADUCIDAD: Record<'C' | 'R' | 'K' | 'P', number> = {
  C: 60,   // composicion corporal: una medicion trimestral es lo habitual
  R: 7,    // carga y HRV: el dato de la semana pasada ya es historia
  K: 180,  // analitica y reconocimiento: semestral
  P: 14,   // cribado psicologico: quincenal
};

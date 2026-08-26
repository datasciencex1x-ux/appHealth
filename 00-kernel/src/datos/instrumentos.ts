import type { Instrumento, Metodo } from '../tipos';

/**
 * Instrumentos contemplados por la plataforma (bloque 11).
 * `trazable: false` marca los agregadores de wearables: aportan contexto y NO
 * pueden sostener una decision clinica ni entrar en un informe (RF-DIS-008).
 */
export const INSTRUMENTOS: Instrumento[] = [
  {
    id: 'polar-h10',
    nombre: 'Polar H10',
    fabricante: 'Polar',
    clase: 'fc',
    frecuenciaHz: 1000,
    firmware: '5.1.6',
    calibracion: { ultima: '2026-05-04', vence: '2027-05-04' },
    trazable: true,
  },
  {
    id: 'polar-vantage-v3',
    nombre: 'Polar Vantage V3',
    fabricante: 'Polar',
    clase: 'fc',
    frecuenciaHz: 1,
    firmware: '2.4.1',
    trazable: true,
  },
  {
    id: 'moxy-5',
    nombre: 'Moxy Monitor 5',
    fabricante: 'Fortiori Design',
    clase: 'nirs',
    frecuenciaHz: 2,
    firmware: '1.9.2',
    calibracion: { ultima: '2026-02-11', vence: '2026-08-11' }, // VENCIDA respecto a HOY_DEMO
    trazable: true,
  },
  {
    id: 'inbody-770',
    nombre: 'InBody 770',
    fabricante: 'InBody',
    clase: 'bia',
    frecuenciaHz: 'por-medicion',
    firmware: '3.2.0',
    calibracion: { ultima: '2026-06-02', vence: '2026-12-02' },
    trazable: true,
  },
  {
    id: 'hologic-horizon-a',
    nombre: 'Hologic Horizon A',
    fabricante: 'Hologic',
    clase: 'dxa',
    frecuenciaHz: 'por-medicion',
    firmware: 'APEX 5.6.0.5',
    calibracion: { ultima: '2026-08-19', vence: '2026-09-19' },
    trazable: true,
  },
  {
    id: 'catapult-vector-s7',
    nombre: 'Catapult Vector S7',
    fabricante: 'Catapult',
    clase: 'gps',
    frecuenciaHz: 10,
    firmware: '8.14',
    calibracion: { ultima: '2026-07-01', vence: '2027-01-01' },
    trazable: true,
  },
  {
    id: 'vald-forcedecks',
    nombre: 'VALD ForceDecks',
    fabricante: 'VALD',
    clase: 'plataforma',
    frecuenciaHz: 1000,
    firmware: 'FD 2.9',
    calibracion: { ultima: '2026-08-05', vence: '2026-11-05' },
    trazable: true,
  },
  {
    id: 'cineantropometria-isak',
    nombre: 'Cineantropómetro ISAK (Harpenden + Lufkin)',
    fabricante: 'Baty / Lufkin',
    clase: 'antropometria',
    frecuenciaHz: 'por-medicion',
    calibracion: { ultima: '2026-03-15', vence: '2027-03-15' },
    trazable: true,
  },
  {
    id: 'lab-central',
    nombre: 'Laboratorio clínico central',
    fabricante: 'Roche cobas 8000',
    clase: 'laboratorio',
    frecuenciaHz: 'por-medicion',
    calibracion: { ultima: '2026-08-18', vence: '2026-09-18' },
    trazable: true,
  },
  {
    id: 'cuestionario-digital',
    nombre: 'Cuestionario digital A-Health',
    fabricante: 'A-Health',
    clase: 'cuestionario',
    frecuenciaHz: 'por-medicion',
    trazable: true,
  },
  {
    id: 'apple-health',
    nombre: 'Apple Health',
    fabricante: 'Apple',
    clase: 'agregador',
    frecuenciaHz: 'variable',
    trazable: false,
  },
  {
    id: 'google-fit',
    nombre: 'Google Fit',
    fabricante: 'Google',
    clase: 'agregador',
    frecuenciaHz: 'variable',
    trazable: false,
  },
];

export const instrumentoPorId = (id: string): Instrumento | undefined =>
  INSTRUMENTOS.find((i) => i.id === id);

export const nombreInstrumento = (id?: string): string | undefined =>
  id ? instrumentoPorId(id)?.nombre : undefined;

/* ------------------------------------------------------------------ */
/* Metodos. Dos metodos distintos NUNCA comparten serie.               */
/* ------------------------------------------------------------------ */

export const METODOS = {
  dxa: { id: 'dxa', nombre: 'DXA', version: 'APEX 5.6' },
  bia: { id: 'bia-inbody770', nombre: 'BIA multifrecuencia', version: 'InBody 770' },
  isakRestringido: { id: 'isak-restringido', nombre: 'Antropometría ISAK, perfil restringido', version: 'ISAK 2019' },
  isakCompleto: { id: 'isak-completo', nombre: 'Antropometría ISAK, perfil completo', version: 'ISAK 2019' },
  gps: { id: 'gps-catapult-s7', nombre: 'GPS 10 Hz + acelerometría', version: 'S7' },
  srpe: { id: 'srpe-foster', nombre: 'sRPE (Foster)', version: 'CR-10' },
  hrvNocturna: { id: 'hrv-rmssd-nocturna', nombre: 'RMSSD nocturno', sitio: 'banda torácica', version: 'H10' },
  hrvOrtostatica: { id: 'hrv-rmssd-ortostatica', nombre: 'RMSSD ortostático', sitio: 'banda torácica', version: 'H10' },
  laboratorio: { id: 'laboratorio-central', nombre: 'Analítica de laboratorio', version: 'cobas 8000' },
  cmj: { id: 'cmj-forcedecks', nombre: 'CMJ en plataforma de fuerza', version: 'FD 2.9' },
  nirsVlDistal: { id: 'nirs-vl', nombre: 'NIRS SmO₂', sitio: 'vasto lateral distal', version: 'Moxy 5' },
  nirsVlProximal: { id: 'nirs-vl', nombre: 'NIRS SmO₂', sitio: 'vasto lateral proximal', version: 'Moxy 5' },
  cuestionario: { id: 'cuestionario-validado', nombre: 'Cuestionario validado', version: '1.0' },
  derivadoPsico: { id: 'derivado-psicologico', nombre: 'Derivado consentido de disponibilidad psicológica', version: '1.0' },
  registroIngesta: { id: 'registro-ingesta-24h', nombre: 'Registro de ingesta de 24 h', version: '1.0' },
  agregador: { id: 'agregador-wearable', nombre: 'Agregador de wearable', version: 'variable' },
} as const satisfies Record<string, Metodo>;

export type ClaveMetodoConocido = keyof typeof METODOS;

/**
 * Constantes del kernel.
 *
 * `HOY_DEMO` fija el "hoy" de la demostracion. Las fixtures se generan con
 * semilla 42 relativas a esta fecha para que la plataforma sea reproducible
 * byte a byte en cualquier maquina y en cualquier momento (RF-KRN-017).
 * Ver DECISIONES.md · D-KRN-06.
 */
export const HOY_DEMO = '2026-08-21';

/** Ventana temporal por defecto del cursor: seis meses hasta hoy. */
export const VENTANA_DEFECTO_DIAS = 182;

export const VERSION_ESQUEMA = '1.0.0';
export const VERSION_PLATAFORMA = '0.1.0';

/** Vias de derivacion por pais. Chile por defecto (RF-KRN-006). */
export const VIAS_DERIVACION = {
  CL: {
    pais: 'Chile',
    titulo: 'Salud Responde',
    entidad: 'Ministerio de Salud de Chile',
    telefono: '600 360 7777',
    horario: 'todos los días, 24 h',
    url: 'https://www.minsal.cl/salud-responde/',
  },
  ES: {
    pais: 'España',
    titulo: 'Línea de atención a la conducta suicida',
    entidad: 'Ministerio de Sanidad',
    telefono: '024',
    horario: 'todos los días, 24 h',
  },
} as const;

export type CodigoPais = keyof typeof VIAS_DERIVACION;

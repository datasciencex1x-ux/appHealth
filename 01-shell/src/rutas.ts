import type { Dominio, NivelAcceso, Rol } from '@ah/kernel';

/**
 * RF-SHL-001 · Las trece rutas de la plataforma, agrupadas en cuatro familias.
 * El registro es la unica fuente de verdad de la navegacion: ni la shell ni
 * ningun modulo declaran rutas por su cuenta.
 */

export type GrupoRuta = 'contexto' | 'dominios' | 'instrumentos' | 'gobierno';

export interface DefinicionRuta {
  id: string;
  ruta: string;
  etiqueta: string;
  descripcion: string;
  grupo: GrupoRuta;
  dominio?: Dominio;
  /** Dominio y nivel minimo que la ruta exige para mostrar su contenido. */
  exige?: { dominio: Dominio; nivel: Exclude<NivelAcceso, 'ninguno'> };
  /** Roles para los que la ruta es la vista de entrada. */
  entradaDe?: Rol[];
}

export const GRUPOS: { id: GrupoRuta; etiqueta: string }[] = [
  { id: 'contexto', etiqueta: 'Contexto' },
  { id: 'dominios', etiqueta: 'Dominios' },
  { id: 'instrumentos', etiqueta: 'Instrumentos' },
  { id: 'gobierno', etiqueta: 'Gobierno del dato' },
];

export const RUTAS: DefinicionRuta[] = [
  {
    id: 'triaje',
    ruta: '/triaje',
    etiqueta: 'Triaje del grupo',
    descripcion: 'quién necesita atención primero, y por qué',
    grupo: 'contexto',
    entradaDe: ['entrenador', 'admin'],
  },
  {
    id: 'firma',
    ruta: '/firma',
    etiqueta: 'Vista integrada',
    descripcion: 'cuatro dominios sobre un solo eje temporal',
    grupo: 'contexto',
  },
  {
    id: 'atleta',
    ruta: '/atleta',
    etiqueta: 'Inicio del atleta',
    descripcion: 'qué toca hoy',
    grupo: 'contexto',
    entradaDe: ['atleta'],
  },
  {
    id: 'registro',
    ruta: '/registro',
    etiqueta: 'Registro rápido',
    descripcion: 'sesión y estado diario en menos de un minuto',
    grupo: 'contexto',
  },

  {
    id: 'comp',
    ruta: '/comp',
    etiqueta: 'Composición corporal',
    descripcion: 'antropometría, bioimpedancia, DXA y derivados',
    grupo: 'dominios',
    dominio: 'C',
    exige: { dominio: 'C', nivel: 'crudo' },
  },
  {
    id: 'plan',
    ruta: '/plan',
    etiqueta: 'Plan nutricional',
    descripcion: 'requerimiento, plan, alimentos, hidratación y adherencia',
    grupo: 'dominios',
    dominio: 'C',
    exige: { dominio: 'C', nivel: 'crudo' },
    entradaDe: ['nutricionista'],
  },
  {
    id: 'rend',
    ruta: '/rend',
    etiqueta: 'Rendimiento y carga',
    descripcion: 'carga externa e interna, testing y monitorización',
    grupo: 'dominios',
    dominio: 'R',
    exige: { dominio: 'R', nivel: 'derivado' },
  },
  {
    id: 'clin',
    ruta: '/clin',
    etiqueta: 'Valoración clínica',
    descripcion: 'reconocimiento, analítica, lesiones y retorno al juego',
    grupo: 'dominios',
    dominio: 'K',
    exige: { dominio: 'K', nivel: 'crudo' },
    entradaDe: ['medico'],
  },
  {
    id: 'psi',
    ruta: '/psi',
    etiqueta: 'Psicología',
    descripcion: 'cribado, seguimiento y habilidades',
    grupo: 'dominios',
    dominio: 'P',
    exige: { dominio: 'P', nivel: 'crudo' },
    entradaDe: ['psicologo'],
  },

  {
    id: 'disp',
    ruta: '/disp',
    etiqueta: 'Dispositivos',
    descripcion: 'mapeo de canales, calibración y conflictos',
    grupo: 'instrumentos',
  },
  {
    id: 'estados',
    ruta: '/estados',
    etiqueta: 'Estados del dato',
    descripcion: 'pantalla de referencia del sistema',
    grupo: 'instrumentos',
  },

  {
    id: 'consent',
    ruta: '/consent',
    etiqueta: 'Consentimiento',
    descripcion: 'matriz de permisos, auditoría y derechos del titular',
    grupo: 'gobierno',
  },
  {
    id: 'informe',
    ruta: '/informe',
    etiqueta: 'Informe exportable',
    descripcion: 'composición, permisos y trazabilidad de la exportación',
    grupo: 'gobierno',
  },
];

export const rutaPorCamino = (camino: string): DefinicionRuta | undefined =>
  RUTAS.find((r) => r.ruta === camino);

/** RF-SHL-002 · Vista de entrada de cada rol. */
export function entradaDeRol(rol: Rol): string {
  const r = RUTAS.find((x) => x.entradaDe?.includes(rol));
  return r?.ruta ?? '/triaje';
}

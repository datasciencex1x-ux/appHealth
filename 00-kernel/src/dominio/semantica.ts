import type { Dominio, EstadoDato, EstadoSemantico } from '../tipos';

/** Forma geometrica del glifo. Es SVG dibujado, nunca una fuente de iconos. */
export type FormaGlifo =
  | 'circulo'
  | 'cuadrado'
  | 'rombo'
  | 'triangulo'
  | 'anillo'
  | 'trama'
  | 'barra';

export interface DescriptorDominio {
  clave: Dominio;
  nombre: string;
  forma: FormaGlifo;
  variableColor: string;
  variableSuave: string;
}

/** Identidad de dominio: cuatro tintas, glifo propio (§6). */
export const DESCRIPTOR_DOMINIO: Record<Dominio, DescriptorDominio> = {
  C: { clave: 'C', nombre: 'dominio.C', forma: 'circulo', variableColor: '--dom-C', variableSuave: '--dom-C-suave' },
  R: { clave: 'R', nombre: 'dominio.R', forma: 'cuadrado', variableColor: '--dom-R', variableSuave: '--dom-R-suave' },
  K: { clave: 'K', nombre: 'dominio.K', forma: 'rombo', variableColor: '--dom-K', variableSuave: '--dom-K-suave' },
  P: { clave: 'P', nombre: 'dominio.P', forma: 'triangulo', variableColor: '--dom-P', variableSuave: '--dom-P-suave' },
};

export interface DescriptorSemantico {
  clave: EstadoSemantico;
  nombre: string;
  forma: FormaGlifo;
  variableColor: string;
  variableSuave: string;
  /** Subrayado ondulado adicional: canal redundante para `insuficiente`. */
  ondulado?: boolean;
  /** Sin relleno: `no_medido` nunca se pinta lleno ni en blanco. */
  sinRelleno?: boolean;
}

/** Escala semantica. Separada de la identidad de dominio. El color nunca va solo. */
export const DESCRIPTOR_SEMANTICO: Record<EstadoSemantico, DescriptorSemantico> = {
  normal: {
    clave: 'normal', nombre: 'sem.normal', forma: 'circulo',
    variableColor: '--sem-normal', variableSuave: '--sem-normal-suave',
  },
  atencion: {
    clave: 'atencion', nombre: 'sem.atencion', forma: 'triangulo',
    variableColor: '--sem-atencion', variableSuave: '--sem-atencion-suave',
  },
  riesgo: {
    clave: 'riesgo', nombre: 'sem.riesgo', forma: 'cuadrado',
    variableColor: '--sem-riesgo', variableSuave: '--sem-riesgo-suave',
  },
  esperable: {
    clave: 'esperable', nombre: 'sem.esperable', forma: 'rombo',
    variableColor: '--sem-esperable', variableSuave: '--sem-esperable-suave',
  },
  insuficiente: {
    clave: 'insuficiente', nombre: 'sem.insuficiente', forma: 'anillo',
    variableColor: '--sem-insuficiente', variableSuave: '--sem-insuficiente-suave',
    ondulado: true,
  },
  no_medido: {
    clave: 'no_medido', nombre: 'sem.no_medido', forma: 'trama',
    variableColor: '--sem-no-medido', variableSuave: '--superficie-2',
    sinRelleno: true,
  },
};

/**
 * Traduccion estado del dato -> estado semantico visible.
 * Es explicita para que `no_medido` y `normal` NUNCA colapsen (RF-EST-003).
 */
export const SEMANTICO_DE_ESTADO: Record<EstadoDato, EstadoSemantico | null> = {
  vacio: null,
  primera_vez: null,
  cargando: null,
  parcial: null,
  error: null,
  sin_permiso: null,
  caducado: 'insuficiente',
  baja_confianza: 'insuficiente',
  no_medido: 'no_medido',
  sin_conexion: null,
};

/** Clasifica un valor contra un rango de referencia. Nunca devuelve `normal` sin dato. */
export function clasificar(
  valor: number | null,
  rango: { min: number; max: number } | undefined,
  opciones: { esperable?: boolean; confianza?: 'alta' | 'baja' } = {},
): EstadoSemantico {
  if (valor === null) return 'no_medido';
  if (opciones.confianza === 'baja') return 'insuficiente';
  if (!rango) return 'insuficiente';
  if (valor >= rango.min && valor <= rango.max) return 'normal';
  if (opciones.esperable) return 'esperable';
  const amplitud = rango.max - rango.min;
  const desvio = valor < rango.min ? rango.min - valor : valor - rango.max;
  return desvio > amplitud * 0.25 ? 'riesgo' : 'atencion';
}

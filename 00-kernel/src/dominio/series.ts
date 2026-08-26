import type { BandaReferenciaIndividual, Medicion, PuntoSerie, Serie } from '../tipos';
import { claveMetodo } from '../tipos';
import { inicioSemana, soloDia } from './fechas';

/**
 * Construccion segura de series.
 *
 * Invariantes que este modulo hace cumplir:
 *  - Un hueco es un punto con `medicion: null`. No se omite ni se rellena.
 *  - Los puntos `baja_confianza` NO entran en la serie longitudinal (§3, RF-CMP-009).
 *  - Todas las mediciones de una serie comparten `claveMetodo`. Si no, se lanza.
 */

export class MetodosMezcladosError extends Error {
  constructor(readonly claves: string[]) {
    super(`Una serie no puede mezclar metodos distintos: ${claves.join(' vs ')}`);
    this.name = 'MetodosMezcladosError';
  }
}

export interface OpcionesSerie {
  /** Rejilla temporal completa: cada fecha sin medicion se emite como hueco. */
  fechas: string[];
  pregunta: string;
  /** Mediciones de baja confianza: visibles aparte, nunca dentro del trazo. */
  incluirBajaConfianza?: false;
  /**
   * Cuando la rejilla es semanal, la medicion se adscribe al lunes de su
   * semana. Sin esto una medicion del martes no encontraria su casilla y se
   * emitiria como hueco: un dato existente presentado como ausencia.
   */
  agrupacion?: 'dia' | 'semana';
  /** Como se combinan varias mediciones dentro de la misma casilla. */
  combinar?: 'ultima' | 'suma';
}

export function construirSerie(
  mediciones: Medicion[],
  opciones: OpcionesSerie,
): { serie: Serie; bajaConfianza: Medicion[] } {
  if (mediciones.length === 0) {
    throw new Error('construirSerie exige al menos una medicion para fijar metodo y unidad');
  }
  const claves = [...new Set(mediciones.map((m) => claveMetodo(m.metodo)))];
  if (claves.length > 1) throw new MetodosMezcladosError(claves);

  const cabeza = mediciones[0] as Medicion;
  const bajaConfianza = mediciones.filter((m) => m.confianza === 'baja');
  const longitudinales = mediciones.filter((m) => m.confianza === 'alta');

  const casilla = (iso: string): string =>
    opciones.agrupacion === 'semana' ? inicioSemana(soloDia(iso)) : soloDia(iso);

  const porCasilla = new Map<string, Medicion>();
  for (const m of longitudinales) {
    const clave = casilla(m.fechaMedicion);
    const previa = porCasilla.get(clave);
    if (previa && opciones.combinar === 'suma') {
      if (previa.valor !== null && m.valor !== null) {
        porCasilla.set(clave, { ...previa, valor: previa.valor + m.valor });
        continue;
      }
    }
    // Una enmienda sustituye a la medicion enmendada en la vista, pero la
    // original permanece consultable via `historial`.
    if (!previa || m.fechaRegistro > previa.fechaRegistro) porCasilla.set(clave, m);
  }

  const puntos: PuntoSerie[] = opciones.fechas.map((t) => ({
    t,
    medicion: porCasilla.get(casilla(t)) ?? null,
    interpolado: false,
  }));

  const serie: Serie = {
    variable: cabeza.variable,
    unidad: cabeza.unidad,
    metodo: cabeza.metodo,
    dominio: cabeza.dominio,
    puntos,
    pregunta: opciones.pregunta,
  };
  return { serie, bajaConfianza };
}

/**
 * Segmentacion de una serie en tramos continuos.
 * Es la pieza que garantiza que `<SerieLinea>` con un hueco intermedio
 * produce DOS `<path>` y no uno (aceptacion del bloque 00).
 */
export function segmentos(puntos: readonly PuntoSerie[]): PuntoSerie[][] {
  const salida: PuntoSerie[][] = [];
  let actual: PuntoSerie[] = [];
  for (const p of puntos) {
    if (p.medicion === null || p.medicion.valor === null) {
      if (actual.length > 0) salida.push(actual);
      actual = [];
    } else {
      actual.push(p);
    }
  }
  if (actual.length > 0) salida.push(actual);
  return salida;
}

/** Tramos SIN medicion, para dibujarlos tramados (nunca interpolados). */
export function huecos(puntos: readonly PuntoSerie[]): { desde: string; hasta: string; n: number }[] {
  const salida: { desde: string; hasta: string; n: number }[] = [];
  let inicio: string | null = null;
  let ultimo: string | null = null;
  let n = 0;
  for (const p of puntos) {
    const vacio = p.medicion === null || p.medicion.valor === null;
    if (vacio) {
      if (inicio === null) inicio = p.t;
      ultimo = p.t;
      n += 1;
    } else if (inicio !== null && ultimo !== null) {
      salida.push({ desde: inicio, hasta: ultimo, n });
      inicio = null;
      ultimo = null;
      n = 0;
    }
  }
  if (inicio !== null && ultimo !== null) salida.push({ desde: inicio, hasta: ultimo, n });
  return salida;
}

export const valoresDe = (puntos: readonly PuntoSerie[]): number[] =>
  puntos
    .map((p) => p.medicion?.valor)
    .filter((v): v is number => typeof v === 'number');

export function extension(valores: readonly number[]): [number, number] {
  if (valores.length === 0) return [0, 1];
  let min = Infinity;
  let max = -Infinity;
  for (const v of valores) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (min === max) return [min - 1, max + 1];
  return [min, max];
}

/**
 * Extension del eje Y con margen. NUNCA trunca por debajo del dato ni
 * fuerza el cero si eso comprime la senal: el eje declara su propio rango.
 */
export function extensionConMargen(
  valores: readonly number[],
  margenRelativo = 0.12,
  extras: readonly number[] = [],
): [number, number] {
  const todos = [...valores, ...extras];
  const [min, max] = extension(todos);
  const margen = (max - min) * margenRelativo;
  return [min - margen, max + margen];
}

/** Recuento de puntos por estado, para declarar lo que falta (§3 `parcial`). */
export interface ResumenSerie {
  total: number;
  medidos: number;
  huecos: number;
  bajaConfianza: number;
  ausenciasDeclaradas: number;
  cobertura: number;
}

export function resumir(serie: Serie, bajaConfianza: readonly Medicion[] = []): ResumenSerie {
  const total = serie.puntos.length;
  const medidos = serie.puntos.filter((p) => p.medicion?.valor !== null && p.medicion !== null).length;
  const ausencias = serie.puntos.filter((p) => p.medicion?.ausenciaDeclarada !== undefined).length;
  return {
    total,
    medidos,
    huecos: total - medidos,
    bajaConfianza: bajaConfianza.length,
    ausenciasDeclaradas: ausencias,
    cobertura: total === 0 ? 0 : medidos / total,
  };
}

/** Media que declara sobre cuantos puntos se calcula. Nunca promedia huecos como cero. */
export function mediaDeclarada(
  puntos: readonly PuntoSerie[],
): { media: number | null; n: number; deTotal: number } {
  const vs = valoresDe(puntos);
  return {
    media: vs.length === 0 ? null : vs.reduce((s, v) => s + v, 0) / vs.length,
    n: vs.length,
    deTotal: puntos.length,
  };
}

/**
 * Valor de un punto que YA se sabe medido. Lanza sobre un hueco.
 * Existe para que ningun trazado tenga que escribir `?? 0`: sustituir un hueco
 * por cero es exactamente lo que las invariantes prohiben.
 */
export function valorDe(p: PuntoSerie): number {
  const v = p.medicion?.valor;
  if (v === null || v === undefined) {
    throw new Error(
      'valorDe() se invocó sobre un hueco. Un hueco se dibuja como hueco, no como cero.',
    );
  }
  return v;
}

/* ------------------------------------------------------------------ */
/* Banda de referencia INDIVIDUAL (RF-REN-005)                         */
/* ------------------------------------------------------------------ */

export interface OpcionesBandaIndividual {
  /** Dias de historico que entran en cada punto de la banda. */
  ventanaDias: number;
  /** Amplitud en desviaciones tipicas del propio sujeto. */
  k?: number;
  /** Minimo de mediciones para que la banda exista. Por debajo, no hay banda. */
  minimoMediciones?: number;
}

/**
 * Banda derivada del HISTORICO DEL PROPIO SUJETO, no de una poblacion.
 *
 * Cada punto declara cuantos dias medidos lo sostienen (`nDias`). Cuando no
 * hay suficientes, NO se emite banda: una banda sostenida por tres noches no
 * es una referencia, es ruido con forma de referencia.
 */
export function bandaIndividual(
  puntos: readonly PuntoSerie[],
  o: OpcionesBandaIndividual,
): BandaReferenciaIndividual[] {
  const { ventanaDias, k = 1, minimoMediciones = Math.max(5, Math.round(ventanaDias * 0.3)) } = o;
  const salida: BandaReferenciaIndividual[] = [];

  for (let i = 0; i < puntos.length; i += 1) {
    const desde = Math.max(0, i - ventanaDias + 1);
    const ventana = puntos.slice(desde, i + 1);
    const valores = valoresDe(ventana);
    if (valores.length < minimoMediciones) continue;
    const media = valores.reduce((a, b) => a + b, 0) / valores.length;
    const varianza =
      valores.reduce((a, b) => a + (b - media) ** 2, 0) / Math.max(1, valores.length - 1);
    const sd = Math.sqrt(varianza);
    const punto = puntos[i];
    if (!punto) continue;
    salida.push({ t: punto.t, min: media - k * sd, max: media + k * sd, nDias: valores.length });
  }
  return salida;
}

/** Clasifica un valor contra la banda individual vigente en su fecha. */
export function clasificarContraBanda(
  valor: number | null,
  banda: readonly BandaReferenciaIndividual[],
  fecha: string,
): 'normal' | 'atencion' | 'riesgo' | 'insuficiente' | 'no_medido' {
  if (valor === null) return 'no_medido';
  const vigente = [...banda].reverse().find((b) => b.t <= fecha);
  if (!vigente) return 'insuficiente';
  if (valor >= vigente.min && valor <= vigente.max) return 'normal';
  const amplitud = vigente.max - vigente.min;
  const desvio = valor < vigente.min ? vigente.min - valor : valor - vigente.max;
  return desvio > amplitud ? 'riesgo' : 'atencion';
}

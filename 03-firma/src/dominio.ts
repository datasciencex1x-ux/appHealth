import {
  type Medicion,
  type Metodo,
  type PuntoSerie,
  type Serie,
  METODOS,
  construirSerie,
  inicioSemana,
  soloDia,
} from '@ah/kernel';

/**
 * Agregacion semanal de carga externa.
 *
 * Suma SOLO los dias medidos y declara cuantos son. No rellena los dias sin
 * dato con la media de la semana, y una semana entera sin medicion se emite
 * como hueco, no como cero (§2.3).
 */
export interface SemanaCarga {
  semana: string;
  suma: number | null;
  diasMedidos: number;
  diasAusenciaDeclarada: number;
  diasSinDato: number;
}

export function agregarPorSemana(mediciones: readonly Medicion[]): SemanaCarga[] {
  const mapa = new Map<string, SemanaCarga>();
  for (const m of mediciones) {
    const s = inicioSemana(soloDia(m.fechaMedicion));
    const actual =
      mapa.get(s) ??
      { semana: s, suma: null, diasMedidos: 0, diasAusenciaDeclarada: 0, diasSinDato: 0 };
    if (m.valor !== null) {
      actual.suma = (actual.suma ?? 0) + m.valor;
      actual.diasMedidos += 1;
    } else if (m.ausenciaDeclarada) {
      actual.diasAusenciaDeclarada += 1;
    } else {
      actual.diasSinDato += 1;
    }
    mapa.set(s, actual);
  }
  return [...mapa.values()].sort((a, b) => a.semana.localeCompare(b.semana));
}

/** Convierte la agregacion semanal en una serie con huecos explicitos. */
export function serieSemanal(
  semanas: readonly SemanaCarga[],
  fechas: readonly string[],
  base: { sujetoId: string; metodo: Metodo; pregunta: string },
): { serie: Serie; porSemana: Map<string, SemanaCarga> } {
  const porSemana = new Map(semanas.map((s) => [s.semana, s]));
  const mediciones: Medicion[] = semanas
    .filter((s) => s.suma !== null)
    .map((s) => ({
      id: `sem-${s.semana}`,
      sujetoId: base.sujetoId,
      dominio: 'R' as const,
      variable: 'carga_externa_semanal',
      valor: s.suma,
      unidad: 'ua',
      metodo: base.metodo,
      origen: 'dispositivo' as const,
      confianza: 'alta' as const,
      autorId: 'sys',
      fechaMedicion: `${s.semana}T00:00:00Z`,
      fechaRegistro: `${s.semana}T00:00:00Z`,
      versionEsquema: '1.0.0',
      notas: `suma de ${s.diasMedidos} día(s) medido(s)`,
    }));

  if (mediciones.length === 0) {
    return {
      serie: {
        variable: 'carga_externa_semanal',
        unidad: 'ua',
        metodo: base.metodo,
        dominio: 'R',
        puntos: fechas.map((t) => ({ t, medicion: null, interpolado: false as const })),
        pregunta: base.pregunta,
      },
      porSemana,
    };
  }
  const { serie } = construirSerie(mediciones, { fechas: [...fechas], pregunta: base.pregunta });
  return { serie, porSemana };
}

/* ------------------------------------------------------------------ */
/* Vinculos de evidencia (RF-FIR-004)                                  */
/* ------------------------------------------------------------------ */

export type ClavePlancha = 'carga' | 'energia' | 'ferritina' | 'psico';

export interface SenalNotable {
  plancha: ClavePlancha;
  fecha: string;
  valor: number;
  unidad: string;
  motivo: string;
  ruta: string;
  dominio: 'C' | 'R' | 'K' | 'P';
}

export interface VinculoEvidencia {
  id: string;
  a: SenalNotable;
  b: SenalNotable;
  explicacion: string;
}

const VENTANA_COOCURRENCIA = 10; // dias

const distancia = (a: string, b: string): number =>
  Math.abs(
    (new Date(`${a}T00:00:00Z`).getTime() - new Date(`${b}T00:00:00Z`).getTime()) / 86_400_000,
  );

/**
 * Detecta senales notables. Es un DETECTOR DE CO-OCURRENCIA, no un modelo
 * causal: por eso el vinculo se etiqueta como coincidencia temporal y nunca
 * como explicacion. La interfaz lo dice con esas palabras.
 */
export function senalesNotables(
  puntos: readonly PuntoSerie[],
  plancha: ClavePlancha,
  criterio: (v: number) => string | null,
  unidad: string,
  ruta: string,
  dominio: 'C' | 'R' | 'K' | 'P',
): SenalNotable[] {
  const salida: SenalNotable[] = [];
  for (const p of puntos) {
    const v = p.medicion?.valor;
    if (v === null || v === undefined) continue;
    const motivo = criterio(v);
    if (motivo) salida.push({ plancha, fecha: p.t, valor: v, unidad, motivo, ruta, dominio });
  }
  return salida;
}

export function detectarVinculos(senales: readonly SenalNotable[]): VinculoEvidencia[] {
  const salida: VinculoEvidencia[] = [];
  for (let i = 0; i < senales.length; i += 1) {
    for (let j = i + 1; j < senales.length; j += 1) {
      const a = senales[i] as SenalNotable;
      const b = senales[j] as SenalNotable;
      if (a.plancha === b.plancha) continue;
      if (distancia(a.fecha, b.fecha) > VENTANA_COOCURRENCIA) continue;
      salida.push({
        id: `${a.plancha}-${a.fecha}-${b.plancha}-${b.fecha}`,
        a,
        b,
        explicacion: `coinciden en el tiempo: ${a.motivo} y ${b.motivo}`,
      });
    }
  }
  return salida;
}

export const METODO_CARGA_SEMANAL: Metodo = {
  ...METODOS.gps,
  id: 'gps-catapult-s7-semanal',
  nombre: 'GPS 10 Hz, suma semanal de los días medidos',
};

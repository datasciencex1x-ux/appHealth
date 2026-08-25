import type { Medicion, Metodo } from '@ah/kernel';

/** Tiempos de comida de la rejilla semanal (RF-NUT-006). */
export const TIEMPOS = ['desayuno', 'media_manana', 'pre_post_entreno', 'almuerzo', 'cena'] as const;
export type Tiempo = (typeof TIEMPOS)[number];

export const DIAS_SEMANA = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
export type DiaSemana = (typeof DIAS_SEMANA)[number];

/** Fuente de composicion de un alimento. Obligatoria (RF-NUT-014). */
export type FuenteComposicion =
  | { tipo: 'tabla_nacional'; nombre: string; version: string }
  | { tipo: 'usda'; codigo: string; version: string }
  | { tipo: 'etiqueta'; fabricante: string; lote?: string }
  | { tipo: 'local'; editadoPor: string; fecha: string; derivadoDe: string };

export interface Macros {
  kcal: number;
  proteina: number;
  carbohidrato: number;
  grasa: number;
}

export interface Platillo {
  id: string;
  nombre: string;
  porcion: string;
  porcionGramos: number;
  macros: Macros;
  fuente: FuenteComposicion;
  /** Un platillo editado localmente DEJA de heredar la tabla (RF-NUT-015). */
  editadoLocalmente: boolean;
  ingredientes: { nombre: string; cantidad: number; unidad: string }[];
  tiemposSugeridos: Tiempo[];
  etiquetas: string[];
}

export interface CeldaPlan {
  dia: DiaSemana;
  tiempo: Tiempo;
  platilloId: string | null;
}

export interface PlanSemanal {
  id: string;
  sujetoId: string;
  semana: string;
  celdas: CeldaPlan[];
  /** Regla con la que se generó, si se generó automáticamente (RF-NUT-010). */
  reglaGeneracion: string | null;
  autorId: string;
  fecha: string;
}

export interface PlantillaPlan {
  id: string;
  nombre: string;
  perfil: string;
  autorId: string;
  fecha: string;
  celdas: CeldaPlan[];
  notas: string;
}

/* ------------------------------------------------------------------ */
/* Suplementos · marco AIS                                             */
/* ------------------------------------------------------------------ */

export type NivelAis = 'A' | 'B' | 'C' | 'D';

export interface Suplemento {
  id: string;
  nombre: string;
  nivel: NivelAis;
  /** Evidencia declarada. Para C y D se escribe su AUSENCIA (RF-NUT-018). */
  evidencia: string;
  usoPropuesto: string;
  /** `true` bloquea la asignacion: nivel D (RF-NUT-018). */
  bloqueado: boolean;
  alertaAntidopaje?: string;
  fuente: string;
}

/* ------------------------------------------------------------------ */
/* Repositorios del modulo                                             */
/* ------------------------------------------------------------------ */

export interface RepositorioCatalogo {
  platillos(): Promise<Platillo[]>;
  plantillas(): Promise<PlantillaPlan[]>;
  suplementos(): Promise<Suplemento[]>;
  /** Editar un platillo lo marca como local de forma permanente. */
  editarPlatillo(id: string, macros: Macros, autorId: string, fecha: string): Promise<Platillo>;
  guardarPlantilla(p: PlantillaPlan): Promise<void>;
}

export interface EntradaHidratacion {
  fecha: string;
  pesoPre: Medicion | null;
  pesoPost: Medicion | null;
  ingestaSesion: Medicion | null;
  duracionMin: number | null;
  metodo: Metodo;
}

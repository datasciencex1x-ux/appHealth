import type { DerivadoPsicologico } from '@ah/kernel';

/**
 * Tipos del dominio psicologico.
 *
 * La regla que gobierna este archivo: el dato CRUDO no debe poder salir del
 * dominio por accidente. Se marca nominalmente, de modo que pasarlo a una
 * funcion de exportacion no compila (RF-PSI-008).
 */

declare const marcaCruda: unique symbol;

/** Puntuacion de un instrumento validado. NO es exportable fuera del dominio. */
export type PuntuacionCruda = number & { readonly [marcaCruda]: 'psicologia-cruda' };

export const cruda = (n: number): PuntuacionCruda => n as PuntuacionCruda;

/** Lo unico que sale del dominio, y solo con consentimiento vigente. */
export type Exportable = DerivadoPsicologico;

export interface Instrumento {
  id: string;
  nombre: string;
  version: string;
  descripcion: string;
  /** Rango de la puntuacion total. */
  rango: [number, number];
  /** Puntos de corte declarados, con su fuente. */
  cortes: { desde: number; etiqueta: string }[];
  fuente: string;
  /** Items que activan la via de riesgo si superan su umbral. */
  itemsCentinela?: { indice: number; texto: string; umbral: number }[];
  duracionMedia: string;
}

export interface Resultado {
  id: string;
  sujetoId: string;
  instrumentoId: string;
  fecha: string;
  /** null === cuestionario no respondido. NUNCA cero, nunca «normal». */
  puntuacion: PuntuacionCruda | null;
  /** Respuestas de los items centinela, si el instrumento los tiene. */
  centinelas: { indice: number; valor: number | null }[];
  notas: string | null;
  autorId: string;
}

export interface NotaSesion {
  id: string;
  sujetoId: string;
  fecha: string;
  texto: string;
  autorId: string;
  /** Visible SOLO para el psicologo y el titular (RF-PSI-009). */
  visibilidad: 'psicologo_y_titular';
}

export interface HabilidadPsicologica {
  id: string;
  nombre: string;
  descripcion: string;
  practicas: { fecha: string; minutos: number; nota: string | null }[];
}

export interface Intervencion {
  id: string;
  sujetoId: string;
  objetivo: string;
  desde: string;
  hasta: string | null;
  sesiones: { fecha: string; asistio: boolean; foco: string }[];
  estado: 'en_curso' | 'finalizada' | 'suspendida';
}

export interface ContextoCarrera {
  hitos: { fecha: string; descripcion: string; tipo: 'transicion' | 'lesion' | 'seleccion' | 'estudios' | 'personal' }[];
  notas: string;
}

/* ------------------------------------------------------------------ */
/* Via de riesgo (RF-PSI-002, RF-PSI-003)                              */
/* ------------------------------------------------------------------ */

export interface ContactoConfianza {
  nombre: string;
  relacion: string;
  telefono: string;
  /** Registrado por la propia titular. */
  registradoPor: string;
  fecha: string;
}

export interface ProfesionalResponsable {
  nombre: string;
  rol: string;
  colegiado: string;
  telefono: string;
  disponibilidad: string;
}

export interface ViaRiesgo {
  id: string;
  sujetoId: string;
  detectadoEn: string;
  instrumentoId: string;
  itemCentinela: string;
  /** El escalado a un profesional identificado consta SIEMPRE. */
  escaladoA: ProfesionalResponsable;
  escaladoEn: string;
  contactoConfianza: ContactoConfianza | null;
  /** La via se resuelve por una persona, nunca automáticamente. */
  resueltaPor: { nombre: string; fecha: string; nota: string } | null;
}

export interface RepositorioPsicologia {
  instrumentos(): Promise<Instrumento[]>;
  resultados(sujetoId: string): Promise<Resultado[]>;
  notas(sujetoId: string): Promise<NotaSesion[]>;
  habilidades(sujetoId: string): Promise<HabilidadPsicologica[]>;
  intervenciones(sujetoId: string): Promise<Intervencion[]>;
  carrera(sujetoId: string): Promise<ContextoCarrera>;
  viaRiesgoAbierta(sujetoId: string): Promise<ViaRiesgo | null>;
  /** Via registrada, resuelta o no. Distingue «resuelta» de «nunca escalada». */
  viaRegistrada(sujetoId: string): Promise<ViaRiesgo | null>;
  /**
   * RF-PSI-008 · Unica salida del dominio. El crudo NO sale de aqui: se
   * calcula dentro y solo se devuelve el semaforo de tres niveles.
   */
  derivado(sujetoId: string, consentido: boolean, hoy: string): Promise<import('./dominio').SalidaDerivada>;
  resolverVia(id: string, por: string, fecha: string, nota: string): Promise<ViaRiesgo>;
  /** Registro diario del titular. Debe completarse en menos de 30 s. */
  registrarDiario(sujetoId: string, fecha: string, animo: number, energia: number, nota: string | null): Promise<void>;
  diario(sujetoId: string, desde: string, hasta: string): Promise<{ fecha: string; animo: number | null; energia: number | null }[]>;
  eliminarTodo(sujetoId: string): Promise<void>;
}

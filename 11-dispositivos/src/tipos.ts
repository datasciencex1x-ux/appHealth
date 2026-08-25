import type { Metodo } from '@ah/kernel';
import type { Conflicto, Mapeo, ResolucionConflicto } from './dominio';

/** Una sincronizacion realizada por un dispositivo, con su resultado. */
export interface Sincronizacion {
  id: string;
  instrumentoId: string;
  /** Momento en que el dispositivo entrego los datos. */
  fecha: string;
  /** Ventana de medicion que cubre lo entregado: NO es la hora de sincronizacion. */
  cubreDesde: string;
  cubreHasta: string;
  registros: number;
  resultado: 'completa' | 'parcial' | 'fallida';
  detalle: string;
  actorId: string;
}

/**
 * RF-DIS-007 · Ausencia declarada. Un dia de piscina no tiene carga externa
 * medible: se declara la ausencia con su motivo, y NO se escribe un cero.
 */
export interface AusenciaDeclarada {
  sujetoId: string;
  fecha: string;
  variable: string;
  motivo: string;
  declaradoPor: string;
}

export interface RepositorioDispositivos {
  mapeos(): Promise<Mapeo[]>;
  guardarMapeo(m: Mapeo, actorId: string, fecha: string): Promise<Mapeo[]>;
  sincronizaciones(): Promise<Sincronizacion[]>;
  registrarSincronizacion(s: Sincronizacion): Promise<Sincronizacion[]>;
  conflictos(sujetoId: string): Promise<Conflicto[]>;
  resolverConflicto(id: string, r: ResolucionConflicto): Promise<Conflicto[]>;
  ausencias(sujetoId: string): Promise<AusenciaDeclarada[]>;
  /** Pares de metodos que la interfaz muestra como demostracion de RF-DIS-005. */
  paresDeMetodos(): Promise<{ a: Metodo; b: Metodo }[]>;
}

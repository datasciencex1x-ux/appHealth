import type { Dominio } from '@ah/kernel';

export type Dictamen = 'apto' | 'apto_con_condiciones' | 'no_apto';

/** RF-CLI-001 · anamnesis, exploracion, ECG, ecocardiografia y espirometria. */
export interface ReconocimientoPreparticipacion {
  id: string;
  sujetoId: string;
  fecha: string;
  /** Fecha de caducidad del dictamen. Visible en la cabecera de sujeto. */
  caduca: string;
  dictamen: Dictamen;
  condiciones: string[];
  firmadoPor: { nombre: string; colegiado: string; especialidad: string };
  anamnesis: { pregunta: string; respuesta: string; relevante: boolean }[];
  exploracion: { hallazgo: string; normal: boolean }[];
  ecg: {
    criterios: string;
    version: string;
    hallazgos: { descripcion: string; categoria: 'normal' | 'limitrofe' | 'anormal' }[];
    fuente: string;
  };
  ecocardiografia: { parametro: string; valor: number; unidad: string; referencia: string }[];
  espirometria: { parametro: string; valor: number; unidad: string; porcentajePredicho: number }[];
}

/* ------------------------------------------------------------------ */
/* Lesiones · codificacion OSTRC-H2 / consenso IOC                     */
/* ------------------------------------------------------------------ */

export type MecanismoLesion = 'traumatico_agudo' | 'sobreuso_gradual' | 'sobreuso_agudo' | 'recidiva' | 'no_especificado';
export type TejidoLesion = 'muscular' | 'tendinoso' | 'ligamentoso' | 'oseo' | 'articular' | 'nervioso' | 'otro';
export type GravedadLesion = 'leve' | 'moderada' | 'grave' | 'muy_grave';

export interface Lesion {
  id: string;
  sujetoId: string;
  fechaInicio: string;
  fechaAlta: string | null;
  region: string;
  lado: 'izquierdo' | 'derecho' | 'bilateral' | 'axial';
  mecanismo: MecanismoLesion;
  tejido: TejidoLesion;
  gravedad: GravedadLesion;
  diasPerdidos: number | null;
  recidivaDe: string | null;
  /** Codificacion declarada, con su version. */
  codificacion: { sistema: string; version: string; codigo: string; fuente: string };
  descripcion: string;
}

/* ------------------------------------------------------------------ */
/* Retorno al juego                                                     */
/* ------------------------------------------------------------------ */

export interface CriterioRtp {
  id: string;
  descripcion: string;
  cumplido: boolean | null;
  evidencia?: { etiqueta: string; ruta: string; dominio: Dominio };
  fechaEvaluacion: string | null;
}

export interface FaseRtp {
  id: string;
  nombre: string;
  objetivo: string;
  criterios: CriterioRtp[];
  estado: 'completada' | 'en_curso' | 'pendiente';
  desde: string | null;
  hasta: string | null;
}

export interface DecisionCompartida {
  id: string;
  fecha: string;
  decision: string;
  participantes: { nombre: string; rol: string; postura: 'de_acuerdo' | 'en_desacuerdo' | 'se_abstiene' }[];
  /** Los desacuerdos se REGISTRAN, no se resuelven borrandolos. */
  desacuerdosRegistrados: { quien: string; motivo: string }[];
  documentadoPor: string;
}

export interface ProcesoRtp {
  id: string;
  lesionId: string;
  fases: FaseRtp[];
  decisiones: DecisionCompartida[];
}

/* ------------------------------------------------------------------ */
/* Medicacion, alergias, vacunas y AUT                                  */
/* ------------------------------------------------------------------ */

export interface Medicamento {
  id: string;
  nombre: string;
  principioActivo: string;
  posologia: string;
  desde: string;
  hasta: string | null;
  prescritoPor: string;
  /** `true` si figura en la lista de prohibiciones y requiere AUT. */
  requiereAut: boolean;
}

export interface Alergia {
  id: string;
  agente: string;
  reaccion: string;
  gravedad: 'leve' | 'moderada' | 'grave';
  confirmadaPor: string;
  fecha: string;
}

export interface Vacuna {
  id: string;
  nombre: string;
  dosis: string;
  fecha: string;
  proximaDosis: string | null;
  lote: string;
}

export interface AutorizacionUsoTerapeutico {
  id: string;
  sustancia: string;
  motivo: string;
  desde: string;
  hasta: string;
  organismo: string;
  estado: 'vigente' | 'caducada' | 'en_tramite';
}

/* ------------------------------------------------------------------ */
/* Salud femenina (RF-CLI-011)                                          */
/* ------------------------------------------------------------------ */

export type FaseCiclo = 'menstrual' | 'folicular' | 'ovulatoria' | 'lutea' | 'sin_ciclo' | 'no_registrado';

export interface RegistroCiclo {
  fecha: string;
  fase: FaseCiclo;
  sintomas: string[];
  /** Intensidad declarada por la titular, 0-10. null si no lo registró. */
  intensidadSintomas: number | null;
}

export interface AnticoncepcionHormonal {
  tipo: string;
  desde: string;
  hasta: string | null;
  /** Efecto declarado sobre la interpretación del ciclo. */
  nota: string;
}

/* ------------------------------------------------------------------ */
/* Escalado de valores criticos (RF-CLI-012)                            */
/* ------------------------------------------------------------------ */

export interface Escalado {
  id: string;
  medicionId: string;
  variable: string;
  valor: number;
  unidad: string;
  umbralCritico: number;
  fuenteUmbral: string;
  /** Canal externo simulado: correo, SMS, busca. */
  canal: 'correo' | 'sms' | 'busca';
  destinatario: { nombre: string; rol: string };
  enviadoEn: string;
  acuse: { por: string; fecha: string } | null;
}

/* ------------------------------------------------------------------ */

export interface RepositorioClinico {
  reconocimiento(sujetoId: string): Promise<ReconocimientoPreparticipacion | null>;
  lesiones(sujetoId: string): Promise<Lesion[]>;
  rtp(sujetoId: string): Promise<ProcesoRtp | null>;
  medicacion(sujetoId: string): Promise<Medicamento[]>;
  alergias(sujetoId: string): Promise<Alergia[]>;
  vacunas(sujetoId: string): Promise<Vacuna[]>;
  autorizaciones(sujetoId: string): Promise<AutorizacionUsoTerapeutico[]>;
  ciclo(sujetoId: string, desde: string, hasta: string): Promise<RegistroCiclo[]>;
  anticoncepcion(sujetoId: string): Promise<AnticoncepcionHormonal | null>;
  escalados(sujetoId: string): Promise<Escalado[]>;
  registrarAcuse(escaladoId: string, por: string, fecha: string): Promise<Escalado>;
}

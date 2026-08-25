/**
 * A-Health · Kernel · Contrato de tipos (RF-KRN-003)
 *
 * Reglas que este archivo hace cumplir *por construccion*, no por convencion:
 *  - Un valor no medido es `null`. Nunca 0, nunca '' , nunca `undefined` como sustituto.
 *  - Un metodo es una identidad. Dos metodos distintos jamas comparten serie.
 *  - El crudo psicologico para entrenador / direccion tecnica NO es representable.
 *  - Una afirmacion sin evidencia ni supuestos NO es representable.
 *  - Un punto de serie nunca esta interpolado (`interpolado: false` es literal).
 */

/* ------------------------------------------------------------------ */
/* Utilidades de tipo                                                  */
/* ------------------------------------------------------------------ */

/** Lista con al menos un elemento. Usada donde "vacio" seria un fallo de seguridad. */
export type NoVacio<T> = readonly [T, ...T[]];

/** Marca nominal: impide pasar un `number` desnudo donde se espera una magnitud. */
declare const marca: unique symbol;
export type Nominal<T, M extends string> = T & { readonly [marca]: M };

/** Fecha ISO-8601. Cadena, pero distinguible de cualquier otra cadena. */
export type IsoFecha = Nominal<string, 'IsoFecha'>;
export const isoFecha = (s: string): IsoFecha => s as IsoFecha;

/* ------------------------------------------------------------------ */
/* Dominios, roles y estados                                           */
/* ------------------------------------------------------------------ */

/** C composicion y nutricion · R rendimiento y carga · K valoracion clinica · P psicologia */
export type Dominio = 'C' | 'R' | 'K' | 'P';
export const DOMINIOS: readonly Dominio[] = ['C', 'R', 'K', 'P'] as const;

export type Rol = 'atleta' | 'entrenador' | 'nutricionista' | 'medico' | 'psicologo' | 'admin';
export const ROLES: readonly Rol[] = [
  'atleta',
  'entrenador',
  'nutricionista',
  'medico',
  'psicologo',
  'admin',
] as const;

/** Los diez estados del dato (§3 del preambulo). No hay estado por defecto implicito. */
export type EstadoDato =
  | 'vacio'
  | 'primera_vez'
  | 'cargando'
  | 'parcial'
  | 'error'
  | 'sin_permiso'
  | 'caducado'
  | 'baja_confianza'
  | 'no_medido'
  | 'sin_conexion';

export const ESTADOS_DATO: readonly EstadoDato[] = [
  'vacio',
  'primera_vez',
  'cargando',
  'parcial',
  'error',
  'sin_permiso',
  'caducado',
  'baja_confianza',
  'no_medido',
  'sin_conexion',
] as const;

/** Escala semantica. Separada de la identidad de dominio. Glifo obligatorio. */
export type EstadoSemantico =
  | 'normal'
  | 'atencion'
  | 'riesgo'
  | 'esperable'
  | 'insuficiente'
  | 'no_medido';

export const ESTADOS_SEMANTICOS: readonly EstadoSemantico[] = [
  'normal',
  'atencion',
  'riesgo',
  'esperable',
  'insuficiente',
  'no_medido',
] as const;

export type Origen = 'manual' | 'dispositivo' | 'agregador';

/** Confianza de la medicion. `baja` => visible, marcada, y FUERA de la serie longitudinal. */
export type Confianza = 'alta' | 'baja';

/* ------------------------------------------------------------------ */
/* Metodo e instrumento                                                */
/* ------------------------------------------------------------------ */

/**
 * Un metodo es una identidad, no una etiqueta: dos metodos distintos nunca
 * comparten serie. En NIRS el *sitio* forma parte de la identidad (RF-DIS-005).
 */
export interface Metodo {
  id: string; // 'dxa' | 'bia-inbody770' | 'isak-restringido' | 'nirs-vl-distal' ...
  nombre: string;
  sitio?: string;
  version?: string;
}

/** Identidad comparable de un metodo: id + sitio + version. */
export const claveMetodo = (m: Metodo): string =>
  [m.id, m.sitio ?? '', m.version ?? ''].join('|');

export const mismosMetodos = (a: Metodo, b: Metodo): boolean =>
  claveMetodo(a) === claveMetodo(b);

export type ClaseInstrumento =
  | 'antropometria'
  | 'bia'
  | 'dxa'
  | 'gps'
  | 'fc'
  | 'nirs'
  | 'plataforma'
  | 'laboratorio'
  | 'cuestionario'
  | 'agregador';

export interface Instrumento {
  id: string;
  nombre: string;
  fabricante: string;
  clase: ClaseInstrumento;
  frecuenciaHz?: number | 'por-medicion' | 'variable';
  firmware?: string;
  /** Una calibracion vencida BLOQUEA la entrada del canal (RF-DIS-004). */
  calibracion?: { ultima: string; vence: string };
  /** Los agregadores no sostienen decision clinica ni entran a informe (RF-DIS-008). */
  trazable: boolean;
}

/* ------------------------------------------------------------------ */
/* Incertidumbre y medicion                                            */
/* ------------------------------------------------------------------ */

export interface Incertidumbre {
  ic95?: [number, number];
  /** Error tecnico de medida del evaluador. Un delta por debajo del ETM no es un cambio. */
  etm?: number;
  fuenteEtm?: string;
  /** Coeficiente de variacion tecnico, si el fabricante lo declara. */
  cvPorcentual?: number;
}

export interface Medicion<T = number> {
  id: string;
  sujetoId: string;
  dominio: Dominio;
  variable: string; // 'ferritina' | 'ffm' | 'rmssd' ...
  /** null === no medido. NUNCA 0 como sustituto. */
  valor: T | null;
  unidad: string;
  incertidumbre?: Incertidumbre;
  metodo: Metodo;
  instrumentoId?: string;
  origen: Origen;
  confianza: Confianza;
  autorId: string;
  /** La hora original se conserva aunque se sincronice tarde (RF-KRN-014). */
  fechaMedicion: string;
  fechaRegistro: string;
  /** Apunta a la medicion previa. NUNCA se sobrescribe (RF-KRN-015 / RF-CLI-006). */
  enmiendaDe?: string;
  /** Ausencia declarada: no hay carga externa medible ese dia. No es cero (RF-DIS-007). */
  ausenciaDeclarada?: { motivo: string };
  versionEsquema: string;
  notas?: string;
}

export interface RangoReferencia {
  min: number;
  max: number;
  /** Obligatoria. Si no la tienes: 'PENDIENTE_VERIFICAR' y anotalo en DECISIONES.md. */
  fuente: string;
  poblacion: 'general' | 'deportiva';
  deporte?: string;
  sexo?: 'femenino' | 'masculino' | 'todos';
  /** Marca de "rango especifico de poblacion deportiva" (RF-CLI-003). */
  especificoDeporte?: boolean;
}

/* ------------------------------------------------------------------ */
/* Series temporales seguras                                           */
/* ------------------------------------------------------------------ */

/**
 * `interpolado` es el literal `false`: el tipo hace imposible marcar un punto
 * como interpolado. Los huecos se representan con `medicion: null`.
 */
export interface PuntoSerie {
  t: string;
  medicion: Medicion | null;
  interpolado: false;
}

export interface BandaReferenciaIndividual {
  t: string;
  min: number;
  max: number;
  /** Cuantos dias del historico sostienen la banda (RF-REN-005). */
  nDias?: number;
}

export interface Serie {
  variable: string;
  unidad: string;
  metodo: Metodo;
  dominio: Dominio;
  puntos: PuntoSerie[];
  bandaReferenciaIndividual?: BandaReferenciaIndividual[];
  /** Titulo del grafico en lenguaje natural. Una serie responde a UNA pregunta. */
  pregunta: string;
  rangoReferencia?: RangoReferencia;
}

/* ------------------------------------------------------------------ */
/* Permisos · el crudo psicologico no es representable para el mando   */
/* ------------------------------------------------------------------ */

export type NivelAcceso = 'ninguno' | 'derivado' | 'crudo';
export type NivelPsicoRestringido = Exclude<NivelAcceso, 'crudo'>;

/**
 * Roles a los que §4 prohibe conceder el crudo psicologico.
 * La celda correspondiente de la matriz esta *estructuralmente* bloqueada
 * (RF-CON-002): no es "deshabilitada", es inexistente en el modelo.
 */
export type RolSinCrudoPsico = 'entrenador' | 'admin';
export const ROLES_SIN_CRUDO_PSICO: readonly RolSinCrudoPsico[] = ['entrenador', 'admin'] as const;

export const prohibeCrudoPsico = (dominio: Dominio, rol: Rol): boolean =>
  dominio === 'P' && (ROLES_SIN_CRUDO_PSICO as readonly Rol[]).includes(rol);

/** Nivel maximo *representable* para el par (dominio, rol). */
export type NivelPermitido<D extends Dominio, R extends Rol> = D extends 'P'
  ? R extends RolSinCrudoPsico
    ? NivelPsicoRestringido
    : NivelAcceso
  : NivelAcceso;

export interface Permiso<D extends Dominio = Dominio, R extends Rol = Rol> {
  titularId: string;
  dominio: D;
  rol: R;
  nivel: NivelPermitido<D, R>;
  concedidoEn: string;
  /** Siempre revocable en un clic por el titular (RF-CON-004). */
  revocable: true;
  /** Version del texto de consentimiento aceptado (RF-CON-006). */
  versionTexto?: string;
  vigenteHasta?: string;
}

/** Union distribuida: la combinacion ilegal no cabe ni siquiera dentro de un array. */
type PermisoDeDominio<D extends Dominio> = { [R in Rol]: Permiso<D, R> }[Rol];
export type PermisoRegistrado = { [D in Dominio]: PermisoDeDominio<D> }[Dominio];

/** Unico derivado psicologico exportable fuera del dominio (RF-PSI-008). */
export type DerivadoPsicologico = 'verde' | 'ambar' | 'rojo';

export interface ResolucionPermiso {
  nivel: NivelAcceso;
  /** Texto que se muestra cuando el acceso esta bloqueado. Nunca se omite en silencio. */
  motivo: string;
  /** `true` cuando el bloqueo es estructural y no puede levantarse con consentimiento. */
  estructural: boolean;
  /** Ruta para solicitar acceso al titular, si procede. */
  rutaSolicitud?: string;
}

/* ------------------------------------------------------------------ */
/* Evidencia y afirmaciones                                            */
/* ------------------------------------------------------------------ */

export interface EvidenciaChip {
  etiqueta: string;
  /** Ruta navegable al dato original, con la fecha ya fijada. */
  ruta: string;
  medicionId?: string;
  referencia?: string;
  dominio?: Dominio;
}

export type Procedencia = 'generado' | 'validado';
export type NivelConfianzaAfirmacion = 'alta' | 'media' | 'baja';

/**
 * Sin fuente visible, no hay afirmacion (RF-IA-001).
 * `chips` y `supuestos` son NoVacio: una afirmacion sin evidencia no compila.
 */
export interface Afirmacion {
  texto: string;
  chips: NoVacio<EvidenciaChip>;
  /** Toda salida probabilistica lleva intervalo (RF-IA-002). */
  rango?: [number, number];
  unidadRango?: string;
  supuestos: NoVacio<string>;
  confianza: NivelConfianzaAfirmacion;
  procedencia: Procedencia;
  validadoPor?: { autorId: string; fecha: string };
  /** Calibracion historica del tipo de afirmacion (RF-IA-003 / RF-IA-012). */
  calibracionId?: string;
}

/* ------------------------------------------------------------------ */
/* Cursor temporal (uno solo, global)                                  */
/* ------------------------------------------------------------------ */

export interface CursorTemporal {
  fecha: string;
  rango: [string, string];
}

/* ------------------------------------------------------------------ */
/* Sujeto                                                              */
/* ------------------------------------------------------------------ */

export type Disponibilidad = 'disponible' | 'limitada' | 'no_disponible' | 'sin_datos';

export interface SenalDisponibilidad {
  etiqueta: string;
  estado: EstadoSemantico;
  dominio: Dominio;
  chip: EvidenciaChip;
}

export interface Sujeto {
  id: string;
  nombre: string;
  deporte: string;
  posicion?: string;
  categoria: string;
  fechaNacimiento: string;
  sexo: 'femenino' | 'masculino';
  /** Menores: la titularidad la ejerce el representante legal (RF-CON-010). */
  representanteLegalId?: string;
  disponibilidad: Disponibilidad;
  senalesDisponibilidad: SenalDisponibilidad[];
  alertas: Alerta[];
  /** Marca de fixture: estos datos son sinteticos. */
  sintetico: true;
}

export interface Alerta {
  id: string;
  dominio: Dominio;
  estado: EstadoSemantico;
  texto: string;
  desde: string;
  chip?: EvidenciaChip;
}

/* ------------------------------------------------------------------ */
/* Salvaguarda de conducta alimentaria / LEA                           */
/* ------------------------------------------------------------------ */

export interface ViaDerivacion {
  pais: string;
  titulo: string;
  entidad: string;
  telefono: string;
  horario: string;
  url?: string;
}

export interface EstadoSalvaguarda {
  activa: boolean;
  motivo: string | null;
  cribadoId: string | null;
  desde: string | null;
  via: ViaDerivacion;
}

/* ------------------------------------------------------------------ */
/* Auditoria                                                           */
/* ------------------------------------------------------------------ */

export type TipoEventoAuditoria =
  | 'consulta'
  | 'exportacion'
  | 'cambio_permiso'
  | 'enmienda'
  | 'escalado'
  | 'solicitud_acceso'
  | 'sincronizacion'
  | 'resolucion_conflicto'
  | 'eliminacion';

export interface EventoAuditoria {
  id: string;
  titularId: string;
  actorId: string;
  actorRol: Rol;
  tipo: TipoEventoAuditoria;
  dominio?: Dominio;
  detalle: string;
  fecha: string;
  /** Acuse de recibo cuando el evento exige escalado externo (RF-CLI-012). */
  acuse?: { por: string; fecha: string };
}

/* ------------------------------------------------------------------ */
/* Cola sin conexion                                                   */
/* ------------------------------------------------------------------ */

export interface ElementoCola {
  id: string;
  medicion: Medicion<number | string | Record<string, unknown>>;
  /** Hora original de la medicion, preservada aunque se envie dias despues. */
  encoladoEn: string;
  intentos: number;
  ultimoError?: string;
}

/* ------------------------------------------------------------------ */
/* Repositorios: ningun componente toca fixtures directamente          */
/* ------------------------------------------------------------------ */

export interface RepositorioSujetos {
  listar(): Promise<Sujeto[]>;
  obtener(id: string): Promise<Sujeto | null>;
}

export interface ConsultaMediciones {
  sujetoId: string;
  dominio?: Dominio;
  variable?: string;
  desde?: string;
  hasta?: string;
}

export interface RepositorioMediciones {
  consultar(q: ConsultaMediciones): Promise<Medicion[]>;
  serie(q: ConsultaMediciones & { variable: string; metodoId: string }): Promise<Serie | null>;
  guardar(m: Medicion): Promise<Medicion>;
  /** Nunca sobrescribe: crea una enmienda que apunta a la medicion previa. */
  enmendar(medicionId: string, valor: number | null, motivo: string, autorId: string): Promise<Medicion>;
  historial(medicionId: string): Promise<Medicion[]>;
}

export interface RepositorioPermisos {
  listar(titularId: string): Promise<PermisoRegistrado[]>;
  conceder(p: PermisoRegistrado): Promise<void>;
  revocar(titularId: string, dominio: Dominio, rol: Rol): Promise<void>;
}

export interface RepositorioAuditoria {
  listar(titularId: string): Promise<EventoAuditoria[]>;
  registrar(e: Omit<EventoAuditoria, 'id'>): Promise<EventoAuditoria>;
}

export interface RepositorioInstrumentos {
  listar(): Promise<Instrumento[]>;
  obtener(id: string): Promise<Instrumento | null>;
}

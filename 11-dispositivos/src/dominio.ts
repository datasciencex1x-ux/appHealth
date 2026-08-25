import {
  INSTRUMENTOS,
  claveMetodo,
  instrumentoPorId,
  type Instrumento,
  type Medicion,
  type Metodo,
} from '@ah/kernel';

/**
 * Bloque 11 · Dispositivos e instrumentos.
 *
 * Regla que ordena el modulo: un canal de dispositivo NO entra al expediente
 * hasta que alguien declara a que variable corresponde y con que instrumento
 * se midio. Un dato sin instrumento declarado no es un dato: es un numero.
 */

export interface Canal {
  id: string;
  instrumentoId: string;
  nombre: string;
  unidadNativa: string;
  frecuencia: string;
  descripcion: string;
}

export interface Mapeo {
  canalId: string;
  /** null === canal sin mapear. NO entra al expediente (RF-DIS-001). */
  variable: string | null;
  unidadDestino: string | null;
  /** Factor de conversion entre la unidad nativa y la del expediente. */
  factor: number;
  metodo: Metodo | null;
  /** Quien lo declaro y cuando. */
  declaradoPor: string | null;
  fecha: string | null;
}

export type EstadoCanal =
  | { clase: 'activo'; variable: string }
  | { clase: 'sin_mapear'; motivo: string }
  | { clase: 'bloqueado_calibracion'; vence: string; motivo: string; moduloOrigen: string }
  | { clase: 'no_trazable'; motivo: string };

/**
 * RF-DIS-004 · Una calibracion vencida BLOQUEA la entrada del canal. No se
 * marca como «revisar»: se bloquea, y el bloqueo se declara en el modulo de
 * origen del dato.
 */
export function estadoDeCanal(canal: Canal, mapeo: Mapeo | undefined, hoy: string): EstadoCanal {
  const instrumento = instrumentoPorId(canal.instrumentoId);

  if (instrumento && !instrumento.trazable) {
    return {
      clase: 'no_trazable',
      motivo:
        'los agregadores de wearables no declaran el instrumento ni el protocolo con el que se obtuvo cada dato. Aportan contexto y no pueden sostener una decisión clínica ni entrar en un informe.',
    };
  }
  if (instrumento?.calibracion && instrumento.calibracion.vence < hoy) {
    return {
      clase: 'bloqueado_calibracion',
      vence: instrumento.calibracion.vence,
      motivo: `la calibración de ${instrumento.nombre} venció el ${instrumento.calibracion.vence}. El canal queda bloqueado hasta registrar la nueva calibración.`,
      moduloOrigen: moduloDe(canal.instrumentoId),
    };
  }
  if (!mapeo || mapeo.variable === null) {
    return {
      clase: 'sin_mapear',
      motivo:
        'este canal no tiene declarada la variable del expediente a la que corresponde. Mientras no se declare, sus datos no entran.',
    };
  }
  return { clase: 'activo', variable: mapeo.variable };
}

export const moduloDe = (instrumentoId: string): string => {
  const i = instrumentoPorId(instrumentoId);
  switch (i?.clase) {
    case 'bia':
    case 'dxa':
    case 'antropometria':
      return '/comp';
    case 'laboratorio':
      return '/clin';
    case 'cuestionario':
      return '/registro';
    default:
      return '/rend';
  }
};

/* ------------------------------------------------------------------ */
/* Validacion del mapeo (RF-DIS-001)                                   */
/* ------------------------------------------------------------------ */

export interface ErrorMapeo {
  canalId: string;
  campo: 'variable' | 'unidadDestino' | 'metodo' | 'factor';
  mensaje: string;
}

export function validarMapeo(canal: Canal, mapeo: Mapeo): ErrorMapeo[] {
  const errores: ErrorMapeo[] = [];
  if (mapeo.variable === null || mapeo.variable.trim() === '') {
    errores.push({
      canalId: canal.id,
      campo: 'variable',
      mensaje: 'declara a qué variable del expediente corresponde este canal.',
    });
  }
  if (mapeo.unidadDestino === null || mapeo.unidadDestino.trim() === '') {
    errores.push({
      canalId: canal.id,
      campo: 'unidadDestino',
      mensaje: 'declara la unidad con la que el valor entra al expediente.',
    });
  }
  if (mapeo.metodo === null) {
    errores.push({
      canalId: canal.id,
      campo: 'metodo',
      mensaje: 'declara el método: sin método, el valor no puede formar serie con nada.',
    });
  }
  if (!Number.isFinite(mapeo.factor) || mapeo.factor === 0) {
    errores.push({
      canalId: canal.id,
      campo: 'factor',
      mensaje: 'el factor de conversión debe ser un número distinto de cero.',
    });
  }
  return errores;
}

/* ------------------------------------------------------------------ */
/* Conflictos entre fuentes (RF-DIS-003)                               */
/* ------------------------------------------------------------------ */

export interface Conflicto {
  id: string;
  fecha: string;
  variable: string;
  /** Las dos fuentes que aportan el mismo canal en la misma sesion. */
  a: { instrumentoId: string; valor: number; unidad: string; metodo: Metodo };
  b: { instrumentoId: string; valor: number; unidad: string; metodo: Metodo };
  /** Fuente preferida por el protocolo del centro. */
  preferidaPorProtocolo: string;
  resolucion: ResolucionConflicto | null;
}

export type ResolucionConflicto =
  | { tipo: 'preferida'; instrumentoId: string; por: string; fecha: string }
  | { tipo: 'alternativa'; instrumentoId: string; por: string; fecha: string; motivo: string }
  | { tipo: 'ambas_baja_confianza'; por: string; fecha: string };

/**
 * Las tres salidas posibles. NO existe la opcion de promediar: promediar dos
 * medidas de instrumentos distintos inventa un valor que ninguno midio.
 */
export const SALIDAS_CONFLICTO = [
  {
    tipo: 'preferida' as const,
    etiqueta: 'usar la fuente preferida por protocolo',
    explicacion: 'el valor de la otra fuente se conserva, marcado por origen, pero no forma la serie.',
  },
  {
    tipo: 'alternativa' as const,
    etiqueta: 'usar la otra fuente, declarando el motivo',
    explicacion: 'la desviación del protocolo queda registrada con su motivo y su autor.',
  },
  {
    tipo: 'ambas_baja_confianza' as const,
    etiqueta: 'conservar las dos y marcar la sesión de baja confianza',
    explicacion:
      'ninguna de las dos entra en la serie longitudinal; ambas quedan visibles y marcadas.',
  },
];

export function aplicarResolucion(c: Conflicto, r: ResolucionConflicto): Conflicto {
  return { ...c, resolucion: r };
}

/* ------------------------------------------------------------------ */
/* Sitio de medicion como parte del metodo (RF-DIS-005)                */
/* ------------------------------------------------------------------ */

/**
 * En NIRS, dos sitios distintos NO son la misma serie. Esta funcion existe
 * para poder demostrarlo en test y para que la interfaz lo diga.
 */
export function sonComparables(a: Metodo, b: Metodo): boolean {
  return claveMetodo(a) === claveMetodo(b);
}

export function explicarIncomparabilidad(a: Metodo, b: Metodo): string | null {
  if (sonComparables(a, b)) return null;
  if (a.id === b.id && a.sitio !== b.sitio) {
    return `mismo instrumento y misma variable, pero distinto sitio de medición (${a.sitio ?? 'sin sitio'} frente a ${b.sitio ?? 'sin sitio'}). En NIRS el sitio forma parte de la identidad del método: son dos series distintas y no se comparan.`;
  }
  return `${a.nombre} y ${b.nombre} son métodos distintos: sus valores no son intercambiables y no forman una misma serie.`;
}

/* ------------------------------------------------------------------ */
/* El dato de dispositivo no sobrescribe el manual (RF-DIS-002)         */
/* ------------------------------------------------------------------ */

export interface Coexistencia {
  manual: Medicion | null;
  dispositivo: Medicion | null;
  /** Ambas se conservan. El manual NO se sustituye. */
  nota: string;
}

export function coexistir(manual: Medicion | null, dispositivo: Medicion | null): Coexistencia {
  return {
    manual,
    dispositivo,
    nota:
      manual !== null && dispositivo !== null
        ? 'las dos mediciones se conservan, marcadas por origen. El dato de dispositivo no sustituye al que registró la persona.'
        : 'no hay coincidencia entre origen manual y de dispositivo en esta fecha.',
  };
}

/* ------------------------------------------------------------------ */
/* Catalogo de canales                                                  */
/* ------------------------------------------------------------------ */

export const CANALES: Canal[] = [
  { id: 'h10-rr', instrumentoId: 'polar-h10', nombre: 'Intervalos RR latido a latido', unidadNativa: 'ms', frecuencia: '1 000 Hz', descripcion: 'serie de intervalos entre latidos consecutivos.' },
  { id: 'h10-rmssd', instrumentoId: 'polar-h10', nombre: 'RMSSD nocturno', unidadNativa: 'ms', frecuencia: 'por medición', descripcion: 'derivado de la serie RR de la ventana nocturna.' },
  { id: 'h10-fc', instrumentoId: 'polar-h10', nombre: 'Frecuencia cardiaca', unidadNativa: 'lpm', frecuencia: '1 Hz', descripcion: 'frecuencia instantánea derivada del intervalo RR.' },
  { id: 'v3-sueno', instrumentoId: 'polar-vantage-v3', nombre: 'Sueño y Nightly Recharge', unidadNativa: 'h', frecuencia: 'por noche', descripcion: 'estimación óptica de las fases del sueño.' },
  { id: 'v3-fc-optica', instrumentoId: 'polar-vantage-v3', nombre: 'Frecuencia cardiaca óptica', unidadNativa: 'lpm', frecuencia: '1 Hz', descripcion: 'fotopletismografía de muñeca.' },
  { id: 'moxy-smo2', instrumentoId: 'moxy-5', nombre: 'SmO₂ · vasto lateral distal', unidadNativa: '%', frecuencia: '2 Hz', descripcion: 'saturación local de oxígeno del músculo.' },
  { id: 'moxy-thb', instrumentoId: 'moxy-5', nombre: 'THb · vasto lateral distal', unidadNativa: 'ua', frecuencia: '2 Hz', descripcion: 'hemoglobina total local.' },
  { id: 'inbody-r', instrumentoId: 'inbody-770', nombre: 'Resistencia (R)', unidadNativa: 'ohm', frecuencia: 'por medición', descripcion: 'resistencia a 50 kHz.' },
  { id: 'inbody-xc', instrumentoId: 'inbody-770', nombre: 'Reactancia (Xc)', unidadNativa: 'ohm', frecuencia: 'por medición', descripcion: 'reactancia a 50 kHz.' },
  { id: 'inbody-ffm', instrumentoId: 'inbody-770', nombre: 'Masa libre de grasa estimada', unidadNativa: 'kg', frecuencia: 'por medición', descripcion: 'estimación por ecuación propietaria del fabricante.' },
  { id: 'dxa-ffm', instrumentoId: 'hologic-horizon-a', nombre: 'Masa magra', unidadNativa: 'g', frecuencia: 'por estudio', descripcion: 'masa magra por atenuación diferencial.' },
  { id: 'dxa-dmo', instrumentoId: 'hologic-horizon-a', nombre: 'Densidad mineral ósea', unidadNativa: 'g/cm2', frecuencia: 'por estudio', descripcion: 'densidad de cuerpo completo y por región.' },
  { id: 'catapult-distancia', instrumentoId: 'catapult-vector-s7', nombre: 'Distancia total', unidadNativa: 'm', frecuencia: '10 Hz', descripcion: 'distancia recorrida por GNSS.' },
  { id: 'catapult-alta-velocidad', instrumentoId: 'catapult-vector-s7', nombre: 'Distancia a alta velocidad', unidadNativa: 'm', frecuencia: '10 Hz', descripcion: 'distancia por encima del umbral configurado.' },
  { id: 'catapult-carga', instrumentoId: 'catapult-vector-s7', nombre: 'Carga mecánica', unidadNativa: 'ua', frecuencia: '10 Hz', descripcion: 'acumulado del acelerómetro triaxial.' },
  { id: 'vald-cmj', instrumentoId: 'vald-forcedecks', nombre: 'Altura de CMJ', unidadNativa: 'cm', frecuencia: '1 000 Hz', descripcion: 'altura por impulso-momento.' },
  { id: 'vald-asimetria', instrumentoId: 'vald-forcedecks', nombre: 'Asimetría de impulso', unidadNativa: '%', frecuencia: '1 000 Hz', descripcion: 'diferencia entre plataformas.' },
  { id: 'apple-pasos', instrumentoId: 'apple-health', nombre: 'Pasos diarios', unidadNativa: 'pasos', frecuencia: 'variable', descripcion: 'agregado de varias fuentes del teléfono.' },
  { id: 'apple-fc-reposo', instrumentoId: 'apple-health', nombre: 'FC de reposo', unidadNativa: 'lpm', frecuencia: 'variable', descripcion: 'estimación agregada por el sistema operativo.' },
  { id: 'google-sueno', instrumentoId: 'google-fit', nombre: 'Sueño', unidadNativa: 'h', frecuencia: 'variable', descripcion: 'agregado de varias fuentes del teléfono.' },
];

export const canalesDe = (instrumentoId: string): Canal[] =>
  CANALES.filter((c) => c.instrumentoId === instrumentoId);

export const instrumentosOrdenados = (): Instrumento[] =>
  [...INSTRUMENTOS].sort((a, b) => Number(b.trazable) - Number(a.trazable) || a.nombre.localeCompare(b.nombre));

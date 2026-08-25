import {
  PENDIENTE,
  mediaDeclarada,
  soloDia,
  valoresDe,
  type Magnitud,
  type Medicion,
  type PuntoSerie,
} from '@ah/kernel';

/* ------------------------------------------------------------------ */
/* 1RM estimado (RF-REN-003)                                           */
/* ------------------------------------------------------------------ */

export interface EcuacionRm {
  id: string;
  nombre: string;
  formula: string;
  /** Error estandar de estimacion declarado, en % del 1RM. */
  errorPorcentual: number;
  fuente: string;
  calcular(peso: number, repeticiones: number): number;
  /** Repeticiones para las que la ecuacion es aplicable. */
  rangoRepeticiones: [number, number];
}

export const ECUACIONES_RM: EcuacionRm[] = [
  {
    id: 'epley',
    nombre: 'Epley',
    formula: '1RM = peso × (1 + repeticiones / 30)',
    errorPorcentual: 4.5,
    fuente: `${PENDIENTE} · confirmar publicación original y su error estándar de estimación`,
    calcular: (peso, reps) => peso * (1 + reps / 30),
    rangoRepeticiones: [1, 10],
  },
  {
    id: 'brzycki',
    nombre: 'Brzycki',
    formula: '1RM = peso / (1,0278 − 0,0278 × repeticiones)',
    errorPorcentual: 4.2,
    fuente: `${PENDIENTE} · confirmar publicación original y su error estándar de estimación`,
    calcular: (peso, reps) => peso / (1.0278 - 0.0278 * reps),
    rangoRepeticiones: [1, 10],
  },
];

export type ResultadoRm =
  | { tipo: 'fuera_de_rango'; ecuacion: EcuacionRm; repeticiones: number; motivo: string }
  | { tipo: 'estimado'; ecuacion: EcuacionRm; magnitud: Magnitud; supuestos: string[] };

/** El 1RM estimado NUNCA se presenta como medido: viaja con su error. */
export function estimarRm(peso: number, repeticiones: number, ecuacion: EcuacionRm): ResultadoRm {
  const [min, max] = ecuacion.rangoRepeticiones;
  if (repeticiones < min || repeticiones > max) {
    return {
      tipo: 'fuera_de_rango',
      ecuacion,
      repeticiones,
      motivo: `la ecuación de ${ecuacion.nombre} se aplica entre ${min} y ${max} repeticiones; con ${repeticiones} la estimación no es válida y no se calcula.`,
    };
  }
  const valor = ecuacion.calcular(peso, repeticiones);
  return {
    tipo: 'estimado',
    ecuacion,
    magnitud: {
      valor,
      u: (valor * ecuacion.errorPorcentual) / 100,
      unidad: 'kg',
      etiqueta: `1RM estimado (${ecuacion.nombre})`,
    },
    supuestos: [
      'es una ESTIMACIÓN a partir de una serie submáxima, no un 1RM medido',
      `error estándar de estimación declarado: ±${ecuacion.errorPorcentual} %`,
      ecuacion.fuente,
      'dos ecuaciones distintas dan valores distintos: no se promedian ni se comparan entre sí',
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Asimetria bilateral (RF-REN-007)                                    */
/* ------------------------------------------------------------------ */

export type ResultadoAsimetria =
  | { tipo: 'sin_dato'; falta: string }
  | {
      tipo: 'por_debajo_del_error';
      asimetria: number;
      errorTest: number;
      fuenteError: string;
      texto: string;
    }
  | {
      tipo: 'hallazgo';
      asimetria: number;
      errorTest: number;
      fuenteError: string;
      ladoDominante: 'izquierdo' | 'derecho';
      texto: string;
    };

/**
 * Una asimetria por debajo del error del test NO es un hallazgo y NO se
 * colorea como alarma. Es la diferencia esperable entre dos medidas del
 * mismo sujeto con el mismo aparato.
 */
export function evaluarAsimetria(
  izquierdo: number | null,
  derecho: number | null,
  errorTest: number,
  fuenteError: string,
): ResultadoAsimetria {
  if (izquierdo === null) return { tipo: 'sin_dato', falta: 'medición del lado izquierdo' };
  if (derecho === null) return { tipo: 'sin_dato', falta: 'medición del lado derecho' };

  const media = (izquierdo + derecho) / 2;
  if (media === 0) return { tipo: 'sin_dato', falta: 'valores distintos de cero en ambos lados' };
  const asimetria = ((derecho - izquierdo) / media) * 100;

  if (Math.abs(asimetria) < errorTest) {
    return {
      tipo: 'por_debajo_del_error',
      asimetria,
      errorTest,
      fuenteError,
      texto: `diferencia de ${Math.abs(asimetria).toFixed(1)} %, por debajo del error del test (±${errorTest} %): no se presenta como hallazgo`,
    };
  }
  return {
    tipo: 'hallazgo',
    asimetria,
    errorTest,
    fuenteError,
    ladoDominante: asimetria > 0 ? 'derecho' : 'izquierdo',
    texto: `diferencia de ${Math.abs(asimetria).toFixed(1)} % a favor del lado ${asimetria > 0 ? 'derecho' : 'izquierdo'}, por encima del error del test (±${errorTest} %)`,
  };
}

/* ------------------------------------------------------------------ */
/* ACWR (RF-REN-009)                                                   */
/* ------------------------------------------------------------------ */

export interface Acwr {
  fecha: string;
  valor: number | null;
  agudaN: number;
  cronicaN: number;
  /** `true` cuando la cobertura de datos no sostiene el cociente. */
  coberturaInsuficiente: boolean;
}

export const LIMITACIONES_ACWR: string[] = [
  'el cociente depende críticamente de las ventanas elegidas: cambiar 7:28 por 7:21 cambia el valor y a veces la lectura.',
  'no existe validación causal: un valor alto no causa lesión y un valor bajo no protege de ella.',
  'se calcula sobre un sRPE incompleto, porque el atleta no registra todos los días. Los días sin registro no valen cero: quedan fuera y el recuento se declara.',
  'la literatura que lo popularizó ha recibido críticas metodológicas sustantivas sobre su análisis y su interpretación.',
];

export const ETIQUETA_ACWR = 'no es un umbral de lesión';

/**
 * Cociente carga aguda / carga cronica, calculado SOLO sobre dias medidos y
 * declarando cuantos son. Si la cobertura es baja, el valor no se emite.
 */
export function calcularAcwr(
  puntos: readonly PuntoSerie[],
  ventanaAguda = 7,
  ventanaCronica = 28,
  coberturaMinima = 0.6,
): Acwr[] {
  const salida: Acwr[] = [];
  for (let i = 0; i < puntos.length; i += 1) {
    const punto = puntos[i];
    if (!punto) continue;
    const aguda = puntos.slice(Math.max(0, i - ventanaAguda + 1), i + 1);
    const cronica = puntos.slice(Math.max(0, i - ventanaCronica + 1), i + 1);
    const mediaAguda = mediaDeclarada(aguda);
    const mediaCronica = mediaDeclarada(cronica);
    const cobertura =
      cronica.length === 0 ? 0 : mediaCronica.n / Math.min(ventanaCronica, cronica.length);

    if (
      mediaAguda.media === null ||
      mediaCronica.media === null ||
      mediaCronica.media === 0 ||
      cobertura < coberturaMinima ||
      cronica.length < ventanaCronica
    ) {
      salida.push({
        fecha: punto.t,
        valor: null,
        agudaN: mediaAguda.n,
        cronicaN: mediaCronica.n,
        coberturaInsuficiente: true,
      });
      continue;
    }
    salida.push({
      fecha: punto.t,
      valor: mediaAguda.media / mediaCronica.media,
      agudaN: mediaAguda.n,
      cronicaN: mediaCronica.n,
      coberturaInsuficiente: false,
    });
  }
  return salida;
}

/* ------------------------------------------------------------------ */
/* Metricas compuestas (RF-REN-008)                                    */
/* ------------------------------------------------------------------ */

export interface EntradaCompuesta {
  clave: string;
  etiqueta: string;
  presentes: number;
  esperadas: number;
}

export type ResultadoCompuesta =
  | {
      tipo: 'calculada';
      valor: number;
      unidad: string;
      formula: string;
      entradas: EntradaCompuesta[];
      faltantes: number;
      efectoDeLasAusencias: string;
      supuestos: string[];
    }
  | {
      tipo: 'no_calculable';
      formula: string;
      entradas: EntradaCompuesta[];
      faltantes: number;
      motivo: string;
    };

/** Monotonia semanal de la carga interna: media / desviacion tipica. */
export function monotonia(puntos: readonly PuntoSerie[]): ResultadoCompuesta {
  const valores = valoresDe(puntos);
  const entradas: EntradaCompuesta[] = [
    { clave: 'srpe', etiqueta: 'carga interna diaria (sRPE)', presentes: valores.length, esperadas: puntos.length },
  ];
  const formula = 'monotonía = media de la carga diaria / desviación típica de la carga diaria';
  const faltantes = puntos.length - valores.length;

  if (valores.length < 4) {
    return {
      tipo: 'no_calculable',
      formula,
      entradas,
      faltantes,
      motivo: `se necesitan al menos 4 días medidos y hay ${valores.length}: no se calcula.`,
    };
  }
  const media = valores.reduce((a, b) => a + b, 0) / valores.length;
  const sd = Math.sqrt(valores.reduce((a, b) => a + (b - media) ** 2, 0) / (valores.length - 1));
  if (sd === 0) {
    return {
      tipo: 'no_calculable',
      formula,
      entradas,
      faltantes,
      motivo: 'la desviación típica es cero: el cociente no está definido.',
    };
  }
  return {
    tipo: 'calculada',
    valor: media / sd,
    unidad: '',
    formula,
    entradas,
    faltantes,
    efectoDeLasAusencias:
      faltantes === 0
        ? 'todos los días de la ventana tienen registro.'
        : `${faltantes} día(s) sin registro quedan fuera del cálculo. Al excluirlos, la variabilidad observada procede solo de los días anotados: si el atleta dejó de anotar justamente los días atípicos, la monotonía aparecerá más alta de lo que es.`,
    supuestos: [
      'la monotonía describe cuán parecidos son los días entre sí, no cuán exigente es la semana',
      `interpretación de los valores de monotonía: ${PENDIENTE}`,
    ],
  };
}

/** Strain semanal: carga total x monotonia. */
export function strain(puntos: readonly PuntoSerie[]): ResultadoCompuesta {
  const m = monotonia(puntos);
  const valores = valoresDe(puntos);
  const formula = 'strain = carga total de la semana × monotonía';
  if (m.tipo === 'no_calculable') {
    return { tipo: 'no_calculable', formula, entradas: m.entradas, faltantes: m.faltantes, motivo: m.motivo };
  }
  const total = valores.reduce((a, b) => a + b, 0);
  return {
    tipo: 'calculada',
    valor: total * m.valor,
    unidad: 'ua',
    formula,
    entradas: m.entradas,
    faltantes: m.faltantes,
    efectoDeLasAusencias: `${m.efectoDeLasAusencias} Además, la carga total se calcula solo sobre los días medidos: un día sin anotar reduce el total sin que la carga haya sido menor.`,
    supuestos: [...m.supuestos, `interpretación de los valores de strain: ${PENDIENTE}`],
  };
}

/* ------------------------------------------------------------------ */
/* Prescrito / ejecutado / desviacion (RF-REN-002)                     */
/* ------------------------------------------------------------------ */

export type ClaseSerie = 'prescrito' | 'ejecutado' | 'desviacion';

export interface DiaPlanificado {
  fecha: string;
  prescrito: number | null;
  ejecutado: number | null;
  /** null cuando falta alguno de los dos. NUNCA cero por defecto. */
  desviacion: number | null;
  ausenciaDeclarada: string | null;
}

export function compararPlan(
  prescritos: readonly Medicion[],
  ejecutados: readonly Medicion[],
  fechas: readonly string[],
): DiaPlanificado[] {
  const mapaP = new Map(prescritos.map((m) => [soloDia(m.fechaMedicion), m]));
  const mapaE = new Map(ejecutados.map((m) => [soloDia(m.fechaMedicion), m]));
  return fechas.map((f) => {
    const p = mapaP.get(f) ?? null;
    const e = mapaE.get(f) ?? null;
    const prescrito = p?.valor ?? null;
    const ejecutado = e?.valor ?? null;
    return {
      fecha: f,
      prescrito,
      ejecutado,
      desviacion: prescrito !== null && ejecutado !== null ? ejecutado - prescrito : null,
      ausenciaDeclarada: e?.ausenciaDeclarada?.motivo ?? null,
    };
  });
}

/** Forma y posicion propias por clase: el color no es el unico canal. */
export const MARCA_CLASE: Record<ClaseSerie, { forma: 'barra' | 'circulo' | 'triangulo'; variable: string; desplazamiento: number }> = {
  prescrito: { forma: 'barra', variable: '--prescrito', desplazamiento: -0.28 },
  ejecutado: { forma: 'circulo', variable: '--ejecutado', desplazamiento: 0.28 },
  desviacion: { forma: 'triangulo', variable: '--desviacion', desplazamiento: 0 },
};

/* ------------------------------------------------------------------ */
/* Protocolos de test (RF-REN-004)                                     */
/* ------------------------------------------------------------------ */

export interface Protocolo {
  id: string;
  nombre: string;
  version: string;
  descripcion: string;
  variable: string;
  unidad: string;
  instrumentoId: string;
  fuente: string;
}

export const PROTOCOLOS: Protocolo[] = [
  {
    id: 'cmj-fd',
    nombre: 'Salto con contramovimiento (CMJ)',
    version: 'FD 2.9',
    descripcion: 'tres saltos con las manos en la cadera, se retiene el mejor; tiempo de vuelo sobre plataforma de fuerza.',
    variable: 'cmj_altura',
    unidad: 'cm',
    instrumentoId: 'vald-forcedecks',
    fuente: `${PENDIENTE} · protocolo interno del centro; confirmar contra la guía del fabricante`,
  },
  {
    id: 'sj-fd',
    nombre: 'Salto desde sentadilla (SJ)',
    version: 'FD 2.9',
    descripcion: 'salto sin contramovimiento desde 90° de flexión, tres intentos.',
    variable: 'sj_altura',
    unidad: 'cm',
    instrumentoId: 'vald-forcedecks',
    fuente: `${PENDIENTE} · protocolo interno del centro`,
  },
  {
    id: 'rsi-fd',
    nombre: 'Índice de fuerza reactiva (RSI)',
    version: 'FD 2.9',
    descripcion: 'salto en caída desde 30 cm; RSI = altura de salto / tiempo de contacto.',
    variable: 'rsi',
    unidad: '',
    instrumentoId: 'vald-forcedecks',
    fuente: `${PENDIENTE} · protocolo interno del centro`,
  },
  {
    id: 'sprint-30',
    nombre: 'Esprint de 30 m con parciales',
    version: '2026.1',
    descripcion: 'células fotoeléctricas a 0, 10, 20 y 30 m; dos intentos con 4 min de recuperación.',
    variable: 'velocidad_max',
    unidad: 'm/s',
    instrumentoId: 'catapult-vector-s7',
    fuente: `${PENDIENTE} · protocolo interno del centro`,
  },
  {
    id: 'cod-505',
    nombre: 'Cambio de dirección 505',
    version: '2026.1',
    descripcion: 'carrera de 15 m con giro de 180° a los 5 m; se registra el déficit respecto al esprint lineal.',
    variable: 'cod_505',
    unidad: 's',
    instrumentoId: 'catapult-vector-s7',
    fuente: `${PENDIENTE} · protocolo interno del centro`,
  },
  {
    id: 'rom-tobillo',
    nombre: 'Rango de movimiento de tobillo (lunge test)',
    version: '2026.1',
    descripcion: 'distancia máxima del dedo gordo a la pared manteniendo el talón apoyado.',
    variable: 'rom_tobillo',
    unidad: 'cm',
    instrumentoId: 'cineantropometria-isak',
    fuente: `${PENDIENTE} · protocolo interno del centro`,
  },
];

/* ------------------------------------------------------------------ */
/* Perfil fuerza-velocidad                                             */
/* ------------------------------------------------------------------ */

export interface PuntoFv {
  carga: number;
  velocidad: number;
  fuerza: number;
}

export interface PerfilFv {
  puntos: PuntoFv[];
  /** Recta ajustada por minimos cuadrados: fuerza = f0 - pendiente x velocidad. */
  f0: number;
  v0: number;
  pendiente: number;
  r2: number;
  /** `true` cuando hay menos de tres cargas: el ajuste no se emite. */
  insuficiente: boolean;
}

export function ajustarPerfilFv(puntos: readonly PuntoFv[]): PerfilFv {
  if (puntos.length < 3) {
    return { puntos: [...puntos], f0: NaN, v0: NaN, pendiente: NaN, r2: NaN, insuficiente: true };
  }
  const n = puntos.length;
  const sx = puntos.reduce((s, p) => s + p.velocidad, 0);
  const sy = puntos.reduce((s, p) => s + p.fuerza, 0);
  const sxy = puntos.reduce((s, p) => s + p.velocidad * p.fuerza, 0);
  const sxx = puntos.reduce((s, p) => s + p.velocidad * p.velocidad, 0);
  const pendiente = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const f0 = (sy - pendiente * sx) / n;
  const v0 = -f0 / pendiente;
  const mediaY = sy / n;
  const ssTot = puntos.reduce((s, p) => s + (p.fuerza - mediaY) ** 2, 0);
  const ssRes = puntos.reduce((s, p) => s + (p.fuerza - (f0 + pendiente * p.velocidad)) ** 2, 0);
  return { puntos: [...puntos], f0, v0, pendiente, r2: 1 - ssRes / ssTot, insuficiente: false };
}

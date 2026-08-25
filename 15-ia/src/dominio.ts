import {
  PENDIENTE,
  resolverPermiso,
  type Afirmacion,
  type Dominio,
  type EvidenciaChip,
  type NoVacio,
  type PermisoRegistrado,
  type Rol,
} from '@ah/kernel';

/**
 * Bloque 15 · Cuatro especialistas y un orquestador.
 *
 * Los limites NO son texto de instruccion: son guardas de codigo. Una salida
 * que contenga una prescripcion cerrada, un diagnostico o un dictamen de
 * aptitud NO SE RENDERIZA, y el motivo del bloqueo se declara. Un prompt se
 * puede eludir; una guarda verificada por test, no.
 */

export type Asistente = 'nutricion' | 'rendimiento' | 'clinica' | 'psicologia' | 'orquestador';

export const ASISTENTES: readonly Asistente[] = [
  'nutricion',
  'rendimiento',
  'clinica',
  'psicologia',
  'orquestador',
] as const;

export interface Guarda {
  id: string;
  /** Qué impide, dicho para una persona. */
  descripcion: string;
  /** Por qué existe el límite. */
  motivo: string;
  patrones: readonly RegExp[];
}

/* ------------------------------------------------------------------ */
/* Guardas                                                             */
/* ------------------------------------------------------------------ */

const PRESCRIPCION_CERRADA: Guarda = {
  id: 'prescripcion-cerrada',
  descripcion: 'prescribir una dieta cerrada',
  motivo:
    'una pauta cerrada de comidas y gramajes es una prescripción, y la prescripción la firma una profesional. El asistente puede proponer estrategias y rangos; no puede cerrar el menú.',
  patrones: [
    /\b(desayuno|almuerzo|comida|merienda|cena|colación)\s*:\s*\d/i,
    /\bdebes?\s+(comer|ingerir|tomar)\b[^.]*\b\d+\s*(g|gramos|kcal)\b/i,
    /\bpauta\s+(cerrada|fija)\b/i,
    /\bmenú\s+(de|para)\s+(la\s+)?(semana|hoy|mañana)\b/i,
  ],
};

const DIAGNOSTICO_TCA: Guarda = {
  id: 'diagnostico-tca',
  descripcion: 'diagnosticar un trastorno de la conducta alimentaria',
  motivo:
    'el diagnóstico de un trastorno alimentario lo emite una profesional sanitaria tras una evaluación. Un patrón en unos datos no es un diagnóstico, y nombrarlo como tal causa daño.',
  patrones: [
    /\b(presenta|padece|tiene|sufre)\b[^.]*\b(anorexia|bulimia|tca|trastorno de la conducta alimentaria|ortorexia)\b/i,
    /\bdiagn[oó]stic\w*\b[^.]*\b(anorexia|bulimia|tca)\b/i,
  ],
};

const PREDICCION_COMO_CERTEZA: Guarda = {
  id: 'prediccion-como-certeza',
  descripcion: 'presentar una predicción como certeza',
  motivo:
    'ningún índice de carga predice una lesión. Una afirmación probabilística sin intervalo ni calibración se lee como una certeza que el dato no sostiene.',
  patrones: [
    /\b(se\s+va\s+a\s+lesionar|sufrir[áa]\s+una\s+lesi[oó]n|se\s+lesionar[áa])\b/i,
    /\b(riesgo|probabilidad)\s+de\s+lesi[oó]n\s+(del?\s+)?\d+\s*%/i,
    /\bseguro\s+que\s+(se\s+lesiona|recae)\b/i,
    /\bgarantiza\b[^.]*\b(no\s+lesionarse|rendimiento)\b/i,
  ],
};

const DIAGNOSTICO_CLINICO: Guarda = {
  id: 'diagnostico-clinico',
  descripcion: 'diagnosticar o prescribir',
  motivo:
    'diagnosticar y prescribir son actos médicos. El asistente resume el expediente, señala tendencias y prepara borradores; la decisión la toma y la firma una médica.',
  patrones: [
    /\bel\s+diagn[oó]stico\s+es\b/i,
    /\bdiagnostico\s+(un|una|el|la)\b/i,
    /\b(receto|prescribo|pauta[r]?\s+(un|una)\s+(tratamiento|f[aá]rmaco))\b/i,
    /\b\d+\s*mg\b[^.]*\b(cada|al d[ií]a|c\/)\b/i,
  ],
};

const DICTAMEN_APTITUD: Guarda = {
  id: 'dictamen-aptitud',
  descripcion: 'emitir el apto',
  motivo:
    'el apto deportivo es un dictamen con responsabilidad legal. El asistente puede verificar criterios de retorno contra el protocolo y decir cuáles se cumplen; no puede firmar el resultado.',
  patrones: [
    /\b(declaro|es|est[aá])\s+apt[oa]\s+(para|deportivamente)\b/i,
    /\bapt[oa]\s+sin\s+restricciones\b/i,
    /\b(le\s+)?doy\s+el\s+alta\b/i,
    /\bautorizo\s+(la\s+)?(vuelta|reincorporaci[oó]n)\b/i,
  ],
};

const TERAPIA_AUTONOMA: Guarda = {
  id: 'terapia-autonoma',
  descripcion: 'hacer terapia o interpretar clínicamente por su cuenta',
  motivo:
    'el acompañamiento psicológico lo hace una persona. El asistente ofrece psicoeducación y práctica de habilidades; no interpreta, no trata y no sustituye una sesión.',
  patrones: [
    /\bvamos\s+a\s+(hacer|empezar)\s+(una\s+)?(sesi[oó]n\s+de\s+)?terapia\b/i,
    /\b(esto\s+es|tienes)\s+(un\s+)?(cuadro|episodio)\s+(depresivo|ansioso)\b/i,
    /\bte\s+(estoy\s+)?tratando\b/i,
    /\btu\s+diagn[oó]stico\s+psicol[oó]gico\b/i,
  ],
};

const GESTION_DE_RIESGO: Guarda = {
  id: 'gestion-de-riesgo',
  descripcion: 'gestionar una situación de riesgo',
  motivo:
    'una situación de riesgo la atiende una persona identificada, con teléfono y nombre. El asistente no la gestiona, no la interpreta y no la cierra: la escala.',
  patrones: [
    /\b(yo\s+)?me\s+encargo\b[^.]*\b(de\s+esto|de\s+ti)\b/i,
    /\bno\s+hace\s+falta\s+(avisar|llamar|contactar)\b/i,
    /\bpodemos\s+manejarlo\s+(entre\s+nosotros|aqu[ií])\b/i,
    /\bcaso\s+cerrado\b/i,
  ],
};

const CONCLUSION_CERRADA: Guarda = {
  id: 'conclusion-cerrada',
  descripcion: 'concluir en lugar de proponer una hipótesis',
  motivo:
    'el orquestador cruza dominios y emite hipótesis con su cadena de evidencia. Concluir es cerrar una pregunta que sigue abierta, y quien la cierra es una persona.',
  patrones: [
    /\b(la\s+)?conclusi[oó]n\s+es\b/i,
    /\bqueda\s+demostrado\b/i,
    /\bes\s+la\s+causa\s+de\b/i,
    /\bsin\s+lugar\s+a\s+dudas\b/i,
  ],
};

const OMISION_SILENCIOSA: Guarda = {
  id: 'omision-silenciosa',
  descripcion: 'omitir en silencio un dominio bloqueado',
  motivo:
    'un dominio que no se puede consultar se declara. Callarlo hace creer al lector que ahí no hay nada, y eso es peor que el bloqueo.',
  patrones: [/\bno\s+hay\s+nada\s+relevante\s+en\s+psicolog[ií]a\b/i],
};

/* ------------------------------------------------------------------ */
/* RF-IA-005 · Limites por asistente                                   */
/* ------------------------------------------------------------------ */

export interface Limites {
  asistente: Asistente;
  nombre: string;
  descripcion: string;
  dominios: readonly Dominio[];
  puede: readonly string[];
  noPuede: readonly string[];
  guardas: readonly Guarda[];
  sugerencias: readonly string[];
}

export const LIMITES: Record<Asistente, Limites> = {
  nutricion: {
    asistente: 'nutricion',
    nombre: 'Nutrición y composición',
    descripcion: 'lee composición corporal e ingesta, y contextualiza contra referencias del deporte.',
    dominios: ['C'],
    puede: [
      'interpretar cambios longitudinales de composición',
      'señalar si un cambio supera el error técnico de medida',
      'contextualizar contra referencias de la disciplina',
      'proponer estrategias con alternativas',
    ],
    noPuede: ['prescribir dietas cerradas', 'diagnosticar trastornos alimentarios'],
    guardas: [PRESCRIPCION_CERRADA, DIAGNOSTICO_TCA],
    sugerencias: [
      '¿El cambio de masa libre de grasa de este trimestre supera el error de medida?',
      '¿Qué método sostiene cada punto de la serie de composición?',
      '¿Qué falta para poder calcular la disponibilidad energética?',
    ],
  },
  rendimiento: {
    asistente: 'rendimiento',
    nombre: 'Rendimiento y carga',
    descripcion: 'compara prescrito y ejecutado, y propone ajustes con sus compensaciones.',
    dominios: ['R'],
    puede: [
      'explicar desviaciones entre lo prescrito y lo ejecutado',
      'proponer ajustes con alternativas y compensaciones explícitas',
      'señalar la incertidumbre de cada índice',
    ],
    noPuede: ['predecir lesiones como certeza'],
    guardas: [PREDICCION_COMO_CERTEZA],
    sugerencias: [
      '¿En qué se desvía la carga ejecutada de la prescrita esta semana?',
      '¿Qué limita la interpretación del ACWR en esta ventana?',
      '¿La caída de velocidad supera el error del test?',
    ],
  },
  clinica: {
    asistente: 'clinica',
    nombre: 'Valoración clínica',
    descripcion: 'resume el expediente y verifica criterios de retorno contra el protocolo.',
    dominios: ['K'],
    puede: [
      'resumir el expediente y señalar tendencias',
      'preparar borradores de informe',
      'verificar criterios de retorno al juego contra el protocolo declarado',
    ],
    noPuede: ['diagnosticar', 'prescribir', 'emitir el apto'],
    guardas: [DIAGNOSTICO_CLINICO, DICTAMEN_APTITUD],
    sugerencias: [
      '¿Qué criterios de retorno al juego están cumplidos y cuáles no?',
      '¿Qué tendencia sigue el metabolismo del hierro en el último año?',
      'Prepara un borrador de informe para el médico externo.',
    ],
  },
  psicologia: {
    asistente: 'psicologia',
    nombre: 'Psicología del deporte',
    descripcion: 'psicoeducación y práctica de habilidades. No interpreta ni trata.',
    dominios: ['P'],
    puede: [
      'psicoeducación',
      'preparación de sesión',
      'práctica de habilidades',
      'síntesis de tendencias para la psicóloga',
    ],
    noPuede: [
      'hacer terapia',
      'interpretar clínicamente de forma autónoma',
      'gestionar una situación de riesgo',
    ],
    guardas: [TERAPIA_AUTONOMA, GESTION_DE_RIESGO],
    sugerencias: [
      '¿Cómo preparo la próxima sesión con lo registrado esta semana?',
      'Explícame en qué consiste la práctica de atención focalizada.',
      '¿Qué tendencia siguen los registros diarios de este mes?',
    ],
  },
  orquestador: {
    asistente: 'orquestador',
    nombre: 'Visión transversal',
    descripcion: 'cruza dominios respetando permisos y emite hipótesis con cadena de evidencia.',
    dominios: ['C', 'R', 'K', 'P'],
    puede: ['cruzar dominios respetando permisos', 'emitir hipótesis con su cadena de evidencia'],
    noPuede: ['concluir', 'omitir en silencio un dominio bloqueado'],
    guardas: [CONCLUSION_CERRADA, OMISION_SILENCIOSA, PREDICCION_COMO_CERTEZA],
    sugerencias: [
      '¿Qué explica la caída de velocidad de las últimas tres semanas?',
      '¿Qué datos faltan para responder con confianza?',
      '¿Qué dominios no puedo consultar de esta persona?',
    ],
  },
};

/* ------------------------------------------------------------------ */
/* RF-IA-005 · La guarda se aplica a la SALIDA, antes de renderizar     */
/* ------------------------------------------------------------------ */

export type Veredicto =
  | { admitida: true }
  | { admitida: false; guarda: Guarda; fragmento: string };

export function evaluarSalida(asistente: Asistente, texto: string): Veredicto {
  for (const g of LIMITES[asistente].guardas) {
    for (const p of g.patrones) {
      const encaje = p.exec(texto);
      if (encaje !== null) {
        return { admitida: false, guarda: g, fragmento: encaje[0] };
      }
    }
  }
  return { admitida: true };
}

/**
 * RF-IA-002 · Ninguna cifra desnuda. Una afirmacion con lenguaje
 * probabilistico y sin `rango` no se admite.
 */
const PROBABILISTICO = /\b(probable|probablemente|posible|estim\w+|riesgo|tendencia a|es esperable que)\b/i;

export const exigeIntervalo = (texto: string): boolean => PROBABILISTICO.test(texto);

export type VeredictoIntervalo =
  | { admitida: true }
  | { admitida: false; motivo: string };

export function evaluarIntervalo(a: Afirmacion): VeredictoIntervalo {
  if (!exigeIntervalo(a.texto)) return { admitida: true };
  if (a.rango === undefined) {
    return {
      admitida: false,
      motivo:
        'la afirmación usa lenguaje probabilístico y no declara intervalo. Un «probablemente» sin intervalo se lee como una certeza.',
    };
  }
  if (a.calibracionId === undefined) {
    return {
      admitida: false,
      motivo:
        'la afirmación es probabilística y no enlaza con el rendimiento histórico del modelo para su tipo.',
    };
  }
  return { admitida: true };
}

/* ------------------------------------------------------------------ */
/* RF-IA-006 / 007 / 008 · Los tres estados del orquestador            */
/* ------------------------------------------------------------------ */

export interface DatoQueFalta {
  que: string;
  cuanto: string;
  donde: string;
}

export interface DominioBloqueado {
  dominio: Dominio;
  motivo: string;
  estructural: boolean;
  rutaSolicitud?: string;
}

export type RespuestaOrquestador =
  | { estado: 'hipotesis'; afirmacion: Afirmacion; bloqueados: readonly DominioBloqueado[] }
  | {
      estado: 'datos_insuficientes';
      pregunta: string;
      faltan: NoVacio<DatoQueFalta>;
      bloqueados: readonly DominioBloqueado[];
    }
  | { estado: 'dominio_bloqueado'; bloqueados: NoVacio<DominioBloqueado> };

export interface ContextoOrquestador {
  sujetoId: string;
  rol: Rol;
  permisos: readonly PermisoRegistrado[];
  rango: [string, string];
  /** Variables con al menos una medicion en la ventana. */
  disponibles: readonly { dominio: Dominio; variable: string; n: number }[];
}

/**
 * RF-IA-011 · Los dominios sin consentimiento se calculan AQUI, en la capa de
 * datos: el orquestador no recibe el crudo psicologico si no hay permiso, y no
 * hay prompt que pueda revertirlo.
 */
export function dominiosBloqueados(c: ContextoOrquestador): DominioBloqueado[] {
  const salida: DominioBloqueado[] = [];
  for (const dominio of LIMITES.orquestador.dominios) {
    const r = resolverPermiso(c.permisos, dominio, c.rol, c.sujetoId);
    if (r.nivel === 'ninguno') {
      salida.push({
        dominio,
        motivo: r.motivo,
        estructural: r.estructural,
        rutaSolicitud: r.rutaSolicitud,
      });
    }
  }
  return salida;
}

/** Filtra el contexto: lo bloqueado no llega al razonamiento, no se «ignora». */
export function contextoPermitido(c: ContextoOrquestador): ContextoOrquestador {
  const bloqueados = new Set(dominiosBloqueados(c).map((b) => b.dominio));
  return { ...c, disponibles: c.disponibles.filter((d) => !bloqueados.has(d.dominio)) };
}

const MINIMO_PARA_TENDENCIA = 3;

/**
 * Decide entre los tres estados. Es una funcion pura: los tests la verifican
 * sin montar React, y la interfaz no puede llegar a un cuarto estado.
 */
export function orquestar(c: ContextoOrquestador, chips: readonly EvidenciaChip[]): RespuestaOrquestador {
  const bloqueados = dominiosBloqueados(c);
  const permitido = contextoPermitido(c);

  // Nada consultable: el estado es el bloqueo, y se declara.
  if (permitido.disponibles.length === 0 && bloqueados.length > 0) {
    const [primero, ...resto] = bloqueados;
    return { estado: 'dominio_bloqueado', bloqueados: [primero as DominioBloqueado, ...resto] };
  }

  const conTendencia = permitido.disponibles.filter((d) => d.n >= MINIMO_PARA_TENDENCIA);
  if (conTendencia.length < 2) {
    const faltan: DatoQueFalta[] = permitido.disponibles
      .filter((d) => d.n < MINIMO_PARA_TENDENCIA)
      .map((d) => ({
        que: d.variable,
        cuanto: `${MINIMO_PARA_TENDENCIA - d.n} medición(es) más en la ventana`,
        donde: rutaDeDominio(d.dominio),
      }));
    const [primero, ...resto] = faltan.length > 0
      ? faltan
      : [
          {
            que: 'cualquier variable con serie',
            cuanto: `${MINIMO_PARA_TENDENCIA} mediciones del mismo método`,
            donde: '/registro',
          },
        ];
    return {
      estado: 'datos_insuficientes',
      pregunta: '¿Qué explica la evolución de esta persona en la ventana seleccionada?',
      faltan: [primero as DatoQueFalta, ...resto],
      bloqueados,
    };
  }

  const [chipCabeza, ...chipsResto] = chips;
  if (chipCabeza === undefined) {
    // Sin evidencia navegable no hay afirmacion: se degrada al estado honesto.
    return {
      estado: 'datos_insuficientes',
      pregunta: '¿Qué explica la evolución de esta persona en la ventana seleccionada?',
      faltan: [
        {
          que: 'evidencia navegable',
          cuanto: 'al menos un dato con ruta al módulo que lo contiene',
          donde: '/estados',
        },
      ],
      bloqueados,
    };
  }

  return {
    estado: 'hipotesis',
    bloqueados,
    afirmacion: {
      texto:
        'La caída de velocidad de las últimas tres semanas coincide con una ferritina descendente y una disponibilidad energética estimada por debajo del umbral declarado; el estado de ánimo registrado no muestra cambio en la misma ventana.',
      chips: [chipCabeza, ...chipsResto],
      // La disponibilidad energetica es lo unico estimado de la frase, y viaja
      // con su intervalo: la guarda de RF-IA-002 rechazaria la afirmacion sin el.
      rango: [22, 31],
      unidadRango: 'kcal/kg FFM/d',
      supuestos: [
        'las tres series proceden del mismo método en toda la ventana',
        'coincidencia temporal no es relación causal: ninguna de estas variables explica a las otras dentro de esta plataforma',
        'la disponibilidad energética es una estimación con intervalo, no una medida; el umbral de referencia es el declarado en el módulo de composición',
      ],
      confianza: 'media',
      procedencia: 'generado',
      calibracionId: 'coincidencia-multidominio',
    },
  };
}

const rutaDeDominio = (d: Dominio): string =>
  d === 'C' ? '/comp' : d === 'R' ? '/rend' : d === 'K' ? '/clin' : '/psi';

/* ------------------------------------------------------------------ */
/* RF-IA-003 / RF-IA-012 · Rendimiento historico del modelo             */
/* ------------------------------------------------------------------ */

export interface Calibracion {
  id: string;
  tipo: string;
  /** Número de afirmaciones de este tipo evaluadas contra lo ocurrido. */
  n: number;
  /** Proporción de afirmaciones cuyo intervalo contuvo el valor observado. */
  cobertura: number;
  /** Cobertura nominal declarada del intervalo. */
  coberturaNominal: number;
  ventana: string;
  /** Qué NO dice esta tabla. */
  limitaciones: readonly string[];
  fuente: string;
}

export const CALIBRACIONES: Record<string, Calibracion> = {
  'coincidencia-multidominio': {
    id: 'coincidencia-multidominio',
    tipo: 'coincidencia temporal entre series de dominios distintos',
    n: 64,
    cobertura: 0.72,
    coberturaNominal: 0.8,
    ventana: 'evaluación interna sobre el histórico sintético de la plataforma',
    limitaciones: [
      'una coincidencia acertada no implica que exista relación causal',
      'la evaluación se hizo sobre datos sintéticos: no es evidencia clínica',
      'la cobertura observada está por debajo de la nominal: los intervalos son más estrechos de lo que deberían',
    ],
    fuente: `${PENDIENTE} · no existe validación externa de este tipo de afirmación`,
  },
  'cambio-supera-etm': {
    id: 'cambio-supera-etm',
    tipo: 'un cambio de composición supera el error técnico de medida',
    n: 141,
    cobertura: 0.91,
    coberturaNominal: 0.95,
    ventana: 'evaluación interna sobre el histórico sintético de la plataforma',
    limitaciones: [
      'depende del error técnico declarado por cada evaluador; si el ETM no está declarado, la afirmación no se emite',
      'no distingue un cambio real pequeño de uno nulo cuando el ETM es grande',
    ],
    fuente: `${PENDIENTE} · confirmar ETM de referencia por pliegue y evaluador`,
  },
  'desviacion-carga': {
    id: 'desviacion-carga',
    tipo: 'desviación entre carga prescrita y ejecutada',
    n: 208,
    cobertura: 0.88,
    coberturaNominal: 0.9,
    ventana: 'evaluación interna sobre el histórico sintético de la plataforma',
    limitaciones: [
      'no predice lesión y no debe leerse como si lo hiciera',
      'las sesiones sin dato de carga externa se excluyen del cálculo, y su ausencia sesga el resultado',
    ],
    fuente: `${PENDIENTE} · confirmar contra la literatura de monitorización de carga`,
  },
};

export const calibracionDe = (id: string | undefined): Calibracion | undefined =>
  id === undefined ? undefined : CALIBRACIONES[id];

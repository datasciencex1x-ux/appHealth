import {
  DOMINIOS,
  VERSION_ESQUEMA,
  VERSION_PLATAFORMA,
  instrumentoPorId,
  resolverPermiso,
  type Dominio,
  type Medicion,
  type PermisoRegistrado,
  type Rol,
} from '@ah/kernel';

/**
 * Bloque 13 · Informe exportable.
 *
 * Dos reglas mandan sobre todas las demas:
 *   1. Un dominio sin consentimiento NO se exporta, y su AUSENCIA SE DECLARA.
 *      El silencio seria peor que el bloqueo: el lector creeria que no hay nada.
 *   2. Ninguna seccion puede sostenerse en una fuente no trazable. Eso no es
 *      una advertencia: `admisibles()` las deja fuera por construccion.
 */

/* ------------------------------------------------------------------ */
/* RF-INF-010 · Plantillas por destinatario                            */
/* ------------------------------------------------------------------ */

export type Destinatario = 'federacion' | 'medico_externo' | 'atleta';

export interface Plantilla {
  id: Destinatario;
  nombre: string;
  descripcion: string;
  /** Dominios que la plantilla propone. El permiso decide despues. */
  dominios: readonly Dominio[];
  /** Grado de detalle. La TRAZABILIDAD es la misma en las tres. */
  detalle: 'minimo' | 'resumen' | 'completo';
  /** Advertencia especifica del destinatario. */
  nota: string;
}

export const PLANTILLAS: Record<Destinatario, Plantilla> = {
  federacion: {
    id: 'federacion',
    nombre: 'Federación',
    descripcion:
      'aptitud y disponibilidad deportiva. No incluye diagnóstico, analítica, medicación ni dominio psicológico.',
    dominios: ['R'],
    detalle: 'minimo',
    nota: 'una federación no necesita la historia clínica para saber si la persona está disponible. Este informe declara la disponibilidad y su fecha, nada más.',
  },
  medico_externo: {
    id: 'medico_externo',
    nombre: 'Médico externo',
    descripcion: 'traspaso clínico completo, con analítica, lesiones y composición.',
    dominios: ['K', 'C', 'R'],
    detalle: 'completo',
    nota: 'destinado a un profesional sanitario que asume el seguimiento. Cada valor viaja con su método, su instrumento, su autor y su fecha.',
  },
  atleta: {
    id: 'atleta',
    nombre: 'La propia persona',
    descripcion: 'todo lo que la plataforma tiene sobre ti, en un documento que puedes llevarte.',
    dominios: ['C', 'R', 'K', 'P'],
    detalle: 'completo',
    nota: 'eres la titular de estos datos: este informe no filtra nada por permisos, porque los permisos existen para proteger tus datos de terceros, no de ti.',
  },
};

/* ------------------------------------------------------------------ */
/* RF-INF-002 · El dominio omitido se DECLARA                          */
/* ------------------------------------------------------------------ */

export interface DominioOmitido {
  dominio: Dominio;
  motivo: string;
  /** `true` cuando la omisión no es una decisión del titular sino del modelo. */
  estructural: boolean;
}

export interface SeccionInforme {
  dominio: Dominio;
  nivel: 'derivado' | 'crudo';
  /** Cuando el nivel es `derivado`, la sección lo dice en su encabezado. */
  aviso: string | null;
}

export interface Composicion {
  destinatario: Destinatario;
  secciones: SeccionInforme[];
  omitidos: DominioOmitido[];
}

/**
 * Compone el informe aplicando el filtro de permisos. Un dominio pedido y no
 * concedido NO desaparece: sale en `omitidos` con su motivo, y la interfaz lo
 * imprime dentro del documento.
 */
export function componer(
  destinatario: Destinatario,
  dominiosPedidos: readonly Dominio[],
  permisos: readonly PermisoRegistrado[],
  rolDestinatario: Rol,
  titularId: string,
): Composicion {
  const secciones: SeccionInforme[] = [];
  const omitidos: DominioOmitido[] = [];

  for (const dominio of DOMINIOS) {
    if (!dominiosPedidos.includes(dominio)) continue;
    const r = resolverPermiso(permisos, dominio, rolDestinatario, titularId);
    if (r.nivel === 'ninguno') {
      omitidos.push({ dominio, motivo: r.motivo, estructural: r.estructural });
      continue;
    }
    secciones.push({
      dominio,
      nivel: r.nivel,
      aviso:
        r.nivel === 'derivado'
          ? 'esta sección contiene únicamente el derivado consentido. No incluye los datos que lo sostienen, y no debe interpretarse como si los incluyera.'
          : null,
    });
  }

  return { destinatario, secciones, omitidos };
}

/* ------------------------------------------------------------------ */
/* RF-INF-003 · Fuentes no trazables, fuera por construccion           */
/* ------------------------------------------------------------------ */

export interface Reparto {
  admitidas: Medicion[];
  excluidas: { medicion: Medicion; motivo: string }[];
}

export const esTrazable = (m: Medicion): boolean => {
  if (m.instrumentoId === undefined) return false;
  return instrumentoPorId(m.instrumentoId)?.trazable === true;
};

/**
 * Unica puerta por la que las mediciones entran al informe. No hay una opcion
 * de «incluir de todos modos»: la funcion no la ofrece.
 */
export function admisibles(mediciones: readonly Medicion[]): Reparto {
  const admitidas: Medicion[] = [];
  const excluidas: { medicion: Medicion; motivo: string }[] = [];
  for (const m of mediciones) {
    if (m.instrumentoId === undefined) {
      excluidas.push({
        medicion: m,
        motivo:
          'la medición no declara con qué instrumento se obtuvo. Sin instrumento no hay trazabilidad, y sin trazabilidad no entra al informe.',
      });
      continue;
    }
    const instrumento = instrumentoPorId(m.instrumentoId);
    if (instrumento === undefined) {
      excluidas.push({
        medicion: m,
        motivo: 'el instrumento declarado no está en el catálogo de la plataforma.',
      });
      continue;
    }
    if (!instrumento.trazable) {
      excluidas.push({
        medicion: m,
        motivo: `${instrumento.nombre} es un agregador de wearables: no declara el protocolo con el que se obtuvo cada dato. Aporta contexto y no puede sostener una sección del informe.`,
      });
      continue;
    }
    admitidas.push(m);
  }
  return { admitidas, excluidas };
}

/* ------------------------------------------------------------------ */
/* RF-INF-005 · Un valor del informe lleva su procedencia completa      */
/* ------------------------------------------------------------------ */

export interface ValorInforme {
  variable: string;
  /** null === no medido. El informe lo imprime como hueco, nunca como cero. */
  valor: number | null;
  unidad: string;
  metodo: string;
  instrumento: string;
  autor: string;
  fecha: string;
  incertidumbre: string;
  confianza: Medicion['confianza'];
}

export class ProcedenciaIncompletaError extends Error {
  constructor(public readonly variable: string, public readonly falta: string) {
    super(`la medición de «${variable}» no puede entrar al informe: falta ${falta}.`);
    this.name = 'ProcedenciaIncompletaError';
  }
}

/**
 * Convierte una medicion en una linea de informe. LANZA si falta cualquiera de
 * los seis atributos de procedencia: preferimos romper la exportacion a emitir
 * un numero sin origen.
 */
export function aValorInforme(m: Medicion): ValorInforme {
  if (m.unidad.trim() === '') throw new ProcedenciaIncompletaError(m.variable, 'la unidad');
  if (m.instrumentoId === undefined) throw new ProcedenciaIncompletaError(m.variable, 'el instrumento');
  const instrumento = instrumentoPorId(m.instrumentoId);
  if (instrumento === undefined) {
    throw new ProcedenciaIncompletaError(m.variable, 'un instrumento reconocible');
  }
  if (m.autorId.trim() === '') throw new ProcedenciaIncompletaError(m.variable, 'el autor');
  if (m.fechaMedicion.trim() === '') throw new ProcedenciaIncompletaError(m.variable, 'la fecha de medición');

  const i = m.incertidumbre;
  const incertidumbre =
    i?.ic95 !== undefined
      ? `IC95 ${i.ic95[0]}–${i.ic95[1]} ${m.unidad}`
      : i?.etm !== undefined
        ? `ETM ±${i.etm} ${m.unidad}${i.fuenteEtm ? ` (${i.fuenteEtm})` : ''}`
        : i?.cvPorcentual !== undefined
          ? `CV ${i.cvPorcentual} %`
          : 'no declarada';

  return {
    variable: m.variable,
    valor: typeof m.valor === 'number' ? m.valor : null,
    unidad: m.unidad,
    metodo: `${m.metodo.nombre}${m.metodo.sitio ? ` · ${m.metodo.sitio}` : ''}`,
    instrumento: instrumento.nombre,
    autor: m.autorId,
    fecha: m.fechaMedicion,
    incertidumbre,
    confianza: m.confianza,
  };
}

/* ------------------------------------------------------------------ */
/* RF-INF-006 · Contenido generado por IA                              */
/* ------------------------------------------------------------------ */

export interface ContenidoIA {
  id: string;
  texto: string;
  /** Qué datos sostienen la afirmación. Sin esto no se propone siquiera. */
  apoyos: readonly string[];
  validacion: { por: string; rol: Rol; fecha: string } | null;
}

/** RF-INF-006 · sin validacion humana explicita, no entra como validado. */
export const puedeIncluirseComoValidado = (c: ContenidoIA): boolean => c.validacion !== null;

export const ETIQUETA_IA =
  'Redactado por el asistente de la plataforma a partir de los datos citados. No es una interpretación clínica.';

export const ETIQUETA_IA_SIN_VALIDAR =
  'Pendiente de validación humana. Mientras lo esté, no puede incluirse en el informe.';

export function validar(c: ContenidoIA, por: string, rol: Rol, fecha: string): ContenidoIA {
  return { ...c, validacion: { por, rol, fecha } };
}

/* ------------------------------------------------------------------ */
/* RF-INF-007 · Pie permanente                                         */
/* ------------------------------------------------------------------ */

export interface PieInforme {
  naturaleza: string;
  versionPlataforma: string;
  versionEsquema: string;
  protocolos: readonly string[];
}

export const pieDe = (protocolos: readonly string[]): PieInforme => ({
  naturaleza:
    'A-Health es un producto de apoyo a la decisión. No es un dispositivo diagnóstico y no sustituye el criterio de un profesional sanitario.',
  versionPlataforma: VERSION_PLATAFORMA,
  versionEsquema: VERSION_ESQUEMA,
  protocolos,
});

/** Pie en inglés, para las figuras exportables y el anexo. */
export const PIE_EN =
  'A-Health is a decision-support tool, not a diagnostic device. Every value carries its unit, method, instrument, author and date.';

/* ------------------------------------------------------------------ */
/* RF-INF-004 · Figuras exportables                                     */
/* ------------------------------------------------------------------ */

/** Los informes exigen 600 ppp. No es configurable desde la interfaz. */
export const PPP_INFORME = 600;

/* ------------------------------------------------------------------ */
/* RF-INF-008 · Paginacion                                              */
/* ------------------------------------------------------------------ */

/**
 * Cada figura viaja con su tabla de datos anexa. La paginacion se resuelve en
 * CSS (`break-inside: avoid`), y esta lista existe para que el anexo se genere
 * a partir de la MISMA fuente que la figura, no de una copia.
 */
export interface FiguraConAnexo {
  id: string;
  titulo: string;
  tituloEn: string;
  columnas: readonly { clave: string; titulo: string; tituloEn: string }[];
  filas: readonly Record<string, string | number | null>[];
}

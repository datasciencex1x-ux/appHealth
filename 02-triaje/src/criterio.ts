import {
  UMBRAL_CADUCIDAD,
  diasEntre,
  type DerivadoPsicologico,
  type Dominio,
  type EstadoSemantico,
  type Medicion,
  type Sujeto,
} from '@ah/kernel';

/**
 * Criterio de orden por necesidad de atencion.
 *
 * Vive aqui y lo consume tambien el modulo de rendimiento (RF-REN-011): hay
 * UN criterio en la plataforma, no dos que puedan divergir.
 *
 * ANTI-REQUISITO respetado: esto NO es una puntuacion compuesta que colapse
 * los cuatro dominios en un numero. Es un ORDEN, y cada posicion declara las
 * senales concretas que la producen; el numero solo existe para ordenar y
 * siempre viaja con su desglose.
 */

export type ClaveOrden = 'necesidad' | 'nombre' | 'antiguedad' | 'disponibilidad';

export interface AportacionOrden {
  dominio: Dominio;
  motivo: string;
  peso: number;
}

export interface CeldaDominio {
  dominio: Dominio;
  /** `null` cuando el rol no tiene acceso al dominio. */
  estado: EstadoSemantico | null;
  ultima: Medicion | null;
  diasDesde: number | null;
  caducado: boolean;
  /** Motivo del bloqueo, cuando `estado` es `null`. */
  motivoBloqueo?: string;
}

/**
 * La celda psicologica NO puede contener una puntuacion: su tipo solo admite
 * el derivado consentido de tres niveles, la ausencia de medicion o el
 * bloqueo. No hay forma de pasarle un numero (RF-TRI-003).
 */
export type CeldaPsicologica =
  | { clase: 'derivado'; nivel: DerivadoPsicologico; diasDesde: number; caducado: boolean }
  | { clase: 'no_medido' }
  | { clase: 'sin_permiso'; motivo: string; rutaSolicitud?: string };

export interface FilaTriaje {
  sujeto: Sujeto;
  celdas: Record<'C' | 'R' | 'K', CeldaDominio>;
  psico: CeldaPsicologica;
  /** Valor de orden. Nunca se presenta solo: viaja con `aportaciones`. */
  necesidad: number;
  aportaciones: AportacionOrden[];
  /** `true` cuando la salvaguarda del sujeto esta activa. */
  salvaguardaActiva: boolean;
  /** Dominios sin ningun dato en la ventana. */
  dominiosSinDato: Dominio[];
}

const PESO_ESTADO: Record<EstadoSemantico, number> = {
  riesgo: 40,
  atencion: 18,
  esperable: 6,
  insuficiente: 10,
  no_medido: 12,
  normal: 0,
};

const PESO_PSICO: Record<DerivadoPsicologico, number> = { rojo: 40, ambar: 18, verde: 0 };

export function calcularNecesidad(
  celdas: Record<'C' | 'R' | 'K', CeldaDominio>,
  psico: CeldaPsicologica,
  salvaguardaActiva: boolean,
): { necesidad: number; aportaciones: AportacionOrden[] } {
  const aportaciones: AportacionOrden[] = [];

  for (const d of ['C', 'R', 'K'] as const) {
    const c = celdas[d];
    if (c.estado === null) continue;
    const peso = PESO_ESTADO[c.estado];
    if (peso > 0) {
      aportaciones.push({
        dominio: d,
        motivo:
          c.estado === 'no_medido'
            ? 'sin medición en la ventana'
            : c.estado === 'insuficiente'
              ? 'dato insuficiente o de baja confianza'
              : `estado ${c.estado} en la última medición`,
        peso,
      });
    }
    if (c.caducado && c.ultima !== null) {
      aportaciones.push({
        dominio: d,
        motivo: `última medición por encima del umbral de caducidad del dominio (${UMBRAL_CADUCIDAD[d]} d)`,
        peso: 8,
      });
    }
  }

  if (psico.clase === 'derivado' && PESO_PSICO[psico.nivel] > 0) {
    aportaciones.push({
      dominio: 'P',
      motivo: `disponibilidad psicológica declarada en ${psico.nivel}`,
      peso: PESO_PSICO[psico.nivel],
    });
  }
  if (psico.clase === 'no_medido') {
    aportaciones.push({ dominio: 'P', motivo: 'cribado psicológico sin responder', peso: 12 });
  }

  if (salvaguardaActiva) {
    aportaciones.push({ dominio: 'C', motivo: 'salvaguarda de conducta alimentaria activa', peso: 45 });
  }

  return {
    necesidad: aportaciones.reduce((s, a) => s + a.peso, 0),
    aportaciones: aportaciones.sort((a, b) => b.peso - a.peso),
  };
}

export const DESCRIPCION_CRITERIO: Record<ClaveOrden, string> = {
  necesidad:
    'suma de las señales que reclaman atención: estado de la última medición de cada dominio, antigüedad por encima del umbral del dominio, disponibilidad psicológica declarada y salvaguarda activa. Cada posición muestra su desglose completo: el número solo sirve para ordenar y nunca se presenta sin sus entradas.',
  nombre: 'orden alfabético por nombre del atleta.',
  antiguedad: 'antigüedad del dato más reciente, del más viejo al más nuevo.',
  disponibilidad:
    'estado de disponibilidad declarado: no disponible, disponibilidad limitada, disponible, sin datos.',
};

const ORDEN_DISPONIBILIDAD: Record<Sujeto['disponibilidad'], number> = {
  no_disponible: 0,
  limitada: 1,
  sin_datos: 2,
  disponible: 3,
};

export function ordenar(filas: readonly FilaTriaje[], clave: ClaveOrden): FilaTriaje[] {
  const copia = [...filas];
  switch (clave) {
    case 'nombre':
      return copia.sort((a, b) => a.sujeto.nombre.localeCompare(b.sujeto.nombre));
    case 'antiguedad':
      return copia.sort((a, b) => diasMasReciente(b) - diasMasReciente(a));
    case 'disponibilidad':
      return copia.sort(
        (a, b) =>
          ORDEN_DISPONIBILIDAD[a.sujeto.disponibilidad] - ORDEN_DISPONIBILIDAD[b.sujeto.disponibilidad] ||
          b.necesidad - a.necesidad,
      );
    case 'necesidad':
    default:
      return copia.sort((a, b) => b.necesidad - a.necesidad || a.sujeto.nombre.localeCompare(b.sujeto.nombre));
  }
}

const diasMasReciente = (f: FilaTriaje): number => {
  const dias = (['C', 'R', 'K'] as const)
    .map((d) => f.celdas[d].diasDesde)
    .filter((d): d is number => d !== null);
  return dias.length === 0 ? Number.MAX_SAFE_INTEGER : Math.min(...dias);
};

/* ------------------------------------------------------------------ */
/* Estado parcial del grupo (RF-TRI-011)                                */
/* ------------------------------------------------------------------ */

export interface ResumenGrupo {
  total: number;
  /** Atletas con al menos un dominio sin dato en la ventana. */
  incompletos: number;
  /** Dominios y cuantos atletas los tienen sin dato. */
  faltantesPorDominio: { dominio: Dominio; atletas: number }[];
  /** Frase que nombra lo que falta, para que el grupo no se lea como completo. */
  declaracion: string;
}

export function resumirGrupo(filas: readonly FilaTriaje[]): ResumenGrupo {
  const conteo = new Map<Dominio, number>();
  let incompletos = 0;
  for (const f of filas) {
    if (f.dominiosSinDato.length > 0) incompletos += 1;
    for (const d of f.dominiosSinDato) conteo.set(d, (conteo.get(d) ?? 0) + 1);
  }
  const faltantes = [...conteo.entries()]
    .map(([dominio, atletas]) => ({ dominio, atletas }))
    .sort((a, b) => b.atletas - a.atletas);

  return {
    total: filas.length,
    incompletos,
    faltantesPorDominio: faltantes,
    declaracion:
      incompletos === 0
        ? `los ${filas.length} atletas tienen al menos una medición de cada dominio en la ventana.`
        : `${incompletos} de ${filas.length} atletas no tienen dato de algún dominio en la ventana: ${faltantes
            .map((f) => `${f.atletas} sin ${f.dominio}`)
            .join(', ')}. Ninguna cifra de grupo se calcula sobre los presentes sin decirlo.`,
  };
}

export const diasDesde = (fechaMedicion: string | null, hoy: string): number | null =>
  fechaMedicion === null ? null : diasEntre(fechaMedicion, hoy);

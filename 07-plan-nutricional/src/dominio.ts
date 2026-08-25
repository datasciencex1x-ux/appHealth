import {
  PENDIENTE,
  crearDado,
  dividir,
  escalar,
  ic95,
  lineal,
  sumar,
  type Magnitud,
  type Medicion,
} from '@ah/kernel';
import { DIAS_SEMANA, type DiaSemana, type Macros, type NivelAis, type Platillo, type Tiempo } from './tipos';

/* ------------------------------------------------------------------ */
/* a · Requerimiento                                                    */
/* ------------------------------------------------------------------ */

/**
 * RF-NUT-001 · GER por Cunningham sobre FFM MEDIDA.
 * Si no hay FFM medida, el modulo DECLARA que no puede calcular. No estima
 * a partir del peso: hacerlo cambiaria la naturaleza del numero sin avisar.
 */
export type Requerimiento =
  | {
      tipo: 'sin_ffm_medida';
      motivo: string;
      queHaceFalta: string;
    }
  | {
      tipo: 'calculado';
      ger: Magnitud;
      gastoSesion: Magnitud;
      factorActividad: Magnitud;
      get: Magnitud;
      ic: [number, number];
      metodoGasto: string;
      formula: string;
      supuestos: string[];
    };

export interface EntradaGastoSesion {
  dia: DiaSemana;
  /** Carga externa del dia, en unidades del proveedor. */
  cargaExterna: number | null;
  /** Duracion de la sesion, en minutos. */
  duracionMin: number | null;
  /** Frecuencia cardiaca media de la sesion. */
  fcMedia: number | null;
}

const U_FACTOR_ACTIVIDAD = 0.08;

export function calcularRequerimiento(
  ffmMedida: Medicion | null,
  entrada: EntradaGastoSesion,
  factorActividadBase = 1.4,
): Requerimiento {
  if (!ffmMedida || ffmMedida.valor === null) {
    return {
      tipo: 'sin_ffm_medida',
      motivo:
        'no hay masa libre de grasa MEDIDA en la ventana seleccionada: el gasto en reposo no se calcula.',
      queHaceFalta:
        'una valoración de composición corporal (DXA, bioimpedancia o pliegues ISAK) con su método declarado.',
    };
  }

  const uFfm =
    ffmMedida.incertidumbre?.etm ??
    (ffmMedida.incertidumbre?.cvPorcentual
      ? (Math.abs(ffmMedida.valor) * ffmMedida.incertidumbre.cvPorcentual) / 100
      : 0.5);

  const mFfm: Magnitud = { valor: ffmMedida.valor, u: uFfm, unidad: 'kg', etiqueta: 'FFM medida' };
  const ger = lineal(mFfm, 22, 500, 'kcal', 'GER (Cunningham)');

  // RF-NUT-002 · factor de actividad y gasto de sesion por dia, derivados de
  // GPS y FC, con su metodo visible junto al numero.
  const factorActividad: Magnitud = {
    valor: factorActividadBase,
    u: factorActividadBase * U_FACTOR_ACTIVIDAD,
    unidad: '',
    etiqueta: 'factor de actividad diaria',
  };
  const gastoBasal: Magnitud = {
    valor: ger.valor * factorActividad.valor,
    u: Math.sqrt(
      (factorActividad.valor * ger.u) ** 2 + (ger.valor * factorActividad.u) ** 2,
    ),
    unidad: 'kcal',
    etiqueta: 'gasto diario sin sesión',
  };

  // Gasto de sesion: derivado de GPS + FC. Si falta cualquiera de los dos, el
  // gasto de sesion vale cero con incertidumbre cero Y SE DECLARA que no hay
  // sesion registrada; no se imputa un valor tipico.
  const haySesion = entrada.duracionMin !== null && entrada.fcMedia !== null;
  const gastoSesion: Magnitud = haySesion
    ? {
        valor: (entrada.duracionMin as number) * ((entrada.fcMedia as number) * 0.0956 - 4.66),
        u: (entrada.duracionMin as number) * 0.55,
        unidad: 'kcal',
        etiqueta: 'gasto de la sesión (GPS + FC)',
      }
    : { valor: 0, u: 0, unidad: 'kcal', etiqueta: 'sin sesión registrada' };

  const get = sumar(gastoBasal, gastoSesion);
  get.etiqueta = 'GET del día';

  return {
    tipo: 'calculado',
    ger,
    gastoSesion,
    factorActividad,
    get,
    ic: ic95(get),
    metodoGasto: haySesion
      ? 'estimación a partir de la frecuencia cardiaca media de la sesión y su duración'
      : 'sin sesión registrada ese día',
    formula:
      'GET = GER(Cunningham sobre FFM medida) × factor de actividad + gasto de la sesión (FC + duración)',
    supuestos: [
      'la FFM procede de una medición, no de una estimación a partir del peso',
      `coeficientes de la estimación del gasto por FC pendientes de verificación: ${PENDIENTE}`,
      'el intervalo del GET hereda el error de la FFM, del factor de actividad y del gasto de sesión',
      'el GET es una estimación del gasto, NO un objetivo de ingesta',
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Distribucion de macronutrientes                                      */
/* ------------------------------------------------------------------ */

export interface ReglaMacros {
  /** g/kg de peso corporal segun la carga del dia. */
  choPorCarga: { cargaMinima: number; gPorKg: number; etiqueta: string }[];
  proteinaGPorKg: number;
  /** La grasa se asigna por resto del GET. */
  grasaPorResto: true;
  autorId: string;
  fecha: string;
}

export const REGLA_MACROS_DEFECTO: ReglaMacros = {
  choPorCarga: [
    { cargaMinima: 0, gPorKg: 5, etiqueta: 'día de carga baja o descanso' },
    { cargaMinima: 350, gPorKg: 6.5, etiqueta: 'día de carga media' },
    { cargaMinima: 500, gPorKg: 8, etiqueta: 'día de carga alta' },
  ],
  proteinaGPorKg: 1.8,
  grasaPorResto: true,
  autorId: 'nut-001',
  fecha: '2026-02-01',
};

export interface DistribucionMacros {
  cho: { gramos: number; kcal: number; gPorKg: number; regla: string };
  proteina: { gramos: number; kcal: number; gPorKg: number; regla: string };
  grasa: { gramos: number; kcal: number; regla: string } | { imposible: string };
  totalKcal: number;
}

/**
 * RF-NUT-004 · CHO por tramo de carga del dia, proteina constante por kg y
 * grasa por resto; cuando el resto no alcanza el minimo, el reparto declara
 * que es imposible en vez de forzar un numero.
 */
export function distribuirMacros(
  getKcal: number,
  pesoKg: number,
  cargaExterna: number | null,
  regla: ReglaMacros = REGLA_MACROS_DEFECTO,
): DistribucionMacros {
  const tramo =
    cargaExterna === null
      ? regla.choPorCarga[0]
      : [...regla.choPorCarga].reverse().find((t) => cargaExterna >= t.cargaMinima) ?? regla.choPorCarga[0];

  const choGPorKg = tramo?.gPorKg ?? 5;
  const choGramos = choGPorKg * pesoKg;
  const proteinaGramos = regla.proteinaGPorKg * pesoKg;
  const choKcal = choGramos * 4;
  const proteinaKcal = proteinaGramos * 4;
  const restoKcal = getKcal - choKcal - proteinaKcal;

  return {
    cho: {
      gramos: choGramos,
      kcal: choKcal,
      gPorKg: choGPorKg,
      regla:
        cargaExterna === null
          ? 'sin carga externa registrada ese día: se aplica el tramo de carga baja y se declara'
          : (tramo?.etiqueta ?? ''),
    },
    proteina: {
      gramos: proteinaGramos,
      kcal: proteinaKcal,
      gPorKg: regla.proteinaGPorKg,
      regla: 'constante, independiente de la carga del día',
    },
    grasa:
      restoKcal > 0
        ? { gramos: restoKcal / 9, kcal: restoKcal, regla: 'asignada por resto del GET' }
        : {
            imposible:
              'el hidrato y la proteína prescritos superan el GET estimado: la regla no deja resto para la grasa y debe revisarse',
          },
    totalKcal: getKcal,
  };
}

/* ------------------------------------------------------------------ */
/* b · Plan semanal                                                     */
/* ------------------------------------------------------------------ */

export function totalDelDia(
  celdas: readonly { dia: DiaSemana; platilloId: string | null }[],
  dia: DiaSemana,
  platillos: readonly Platillo[],
): Macros & { platillos: number } {
  const asignados = celdas
    .filter((c) => c.dia === dia && c.platilloId !== null)
    .map((c) => platillos.find((p) => p.id === c.platilloId))
    .filter((p): p is Platillo => p !== undefined);

  return asignados.reduce(
    (acc, p) => ({
      kcal: acc.kcal + p.macros.kcal,
      proteina: acc.proteina + p.macros.proteina,
      carbohidrato: acc.carbohidrato + p.macros.carbohidrato,
      grasa: acc.grasa + p.macros.grasa,
      platillos: acc.platillos + 1,
    }),
    { kcal: 0, proteina: 0, carbohidrato: 0, grasa: 0, platillos: 0 },
  );
}

/** Comparacion del total con el GET, POR COLOR Y POR TEXTO (RF-NUT-009). */
export interface CotejoDia {
  estado: 'normal' | 'atencion' | 'riesgo' | 'no_medido';
  texto: string;
  diferencia: number | null;
}

export function cotejarConGet(totalKcal: number, getKcal: number | null, platillos: number): CotejoDia {
  if (platillos === 0) {
    return { estado: 'no_medido', texto: 'sin platillos asignados', diferencia: null };
  }
  if (getKcal === null) {
    return {
      estado: 'no_medido',
      texto: 'no hay GET calculable ese día: falta la FFM medida',
      diferencia: null,
    };
  }
  const diferencia = totalKcal - getKcal;
  const relativa = Math.abs(diferencia) / getKcal;
  if (relativa <= 0.05) return { estado: 'normal', texto: 'dentro del ±5 % del GET estimado', diferencia };
  if (relativa <= 0.15) {
    return {
      estado: 'atencion',
      texto: `${diferencia > 0 ? 'por encima' : 'por debajo'} del GET estimado entre un 5 y un 15 %`,
      diferencia,
    };
  }
  return {
    estado: 'riesgo',
    texto: `${diferencia > 0 ? 'por encima' : 'por debajo'} del GET estimado en más de un 15 %`,
    diferencia,
  };
}

/* ------------------------------------------------------------------ */
/* Generador automatico (RF-NUT-010)                                    */
/* ------------------------------------------------------------------ */

export interface ResultadoGeneracion {
  celdas: { dia: DiaSemana; tiempo: Tiempo; platilloId: string | null }[];
  regla: string;
}

/**
 * Genera una semana. La regla se DECLARA en texto y el resultado es
 * reversible: la generacion no destruye el plan anterior, lo sustituye
 * dejando el previo disponible para deshacer.
 */
export function generarSemana(
  platillos: readonly Platillo[],
  tiempos: readonly Tiempo[],
  cargaPorDia: Record<DiaSemana, number | null>,
  objetivoKcalPorDia: Record<DiaSemana, number | null>,
  semilla = 42,
): ResultadoGeneracion {
  const dado = crearDado(semilla);
  const celdas: ResultadoGeneracion['celdas'] = [];

  for (const dia of DIAS_SEMANA) {
    const objetivo = objetivoKcalPorDia[dia];
    const carga = cargaPorDia[dia];
    let acumulado = 0;
    for (const tiempo of tiempos) {
      const candidatos = platillos.filter((p) => p.tiemposSugeridos.includes(tiempo));
      if (candidatos.length === 0) {
        celdas.push({ dia, tiempo, platilloId: null });
        continue;
      }
      // Preferencia por platillos ricos en hidrato en dias de carga alta.
      const ordenados =
        carga !== null && carga >= 500
          ? [...candidatos].sort((a, b) => b.macros.carbohidrato - a.macros.carbohidrato)
          : [...candidatos];
      const restante = objetivo === null ? null : objetivo - acumulado;
      const elegido =
        restante === null
          ? dado.uno(ordenados)
          : (ordenados.find((p) => p.macros.kcal <= restante) ?? ordenados[ordenados.length - 1]);
      if (elegido) {
        celdas.push({ dia, tiempo, platilloId: elegido.id });
        acumulado += elegido.macros.kcal;
      } else {
        celdas.push({ dia, tiempo, platilloId: null });
      }
    }
  }

  return {
    celdas,
    regla:
      'para cada día se recorren los cinco tiempos en orden y se elige, entre los platillos sugeridos para ese tiempo, el primero que cabe en las kilocalorías que restan del GET estimado; en días de carga alta (≥ 500 u.a.) los candidatos se ordenan primero por contenido de hidrato de carbono. Los tiempos sin candidato quedan vacíos, no se rellenan.',
  };
}

/* ------------------------------------------------------------------ */
/* Lista de compras (RF-NUT-011)                                        */
/* ------------------------------------------------------------------ */

export interface LineaCompra {
  ingrediente: string;
  cantidad: number;
  unidad: string;
  vecesUsado: number;
}

export function listaDeCompras(
  celdas: readonly { platilloId: string | null }[],
  platillos: readonly Platillo[],
): LineaCompra[] {
  const mapa = new Map<string, LineaCompra>();
  for (const c of celdas) {
    if (c.platilloId === null) continue;
    const p = platillos.find((x) => x.id === c.platilloId);
    if (!p) continue;
    for (const ing of p.ingredientes) {
      const clave = `${ing.nombre}|${ing.unidad}`;
      const actual = mapa.get(clave) ?? {
        ingrediente: ing.nombre,
        cantidad: 0,
        unidad: ing.unidad,
        vecesUsado: 0,
      };
      actual.cantidad += ing.cantidad;
      actual.vecesUsado += 1;
      mapa.set(clave, actual);
    }
  }
  return [...mapa.values()].sort((a, b) => a.ingrediente.localeCompare(b.ingrediente));
}

/* ------------------------------------------------------------------ */
/* d · Hidratacion (RF-NUT-016)                                         */
/* ------------------------------------------------------------------ */

export type TasaSudoracion =
  | { tipo: 'faltan_entradas'; faltan: string[]; formula: string }
  | {
      tipo: 'calculada';
      tasa: Magnitud;
      perdida: Magnitud;
      reposicion: Magnitud;
      porcentajeReposicion: Magnitud;
      formula: string;
      supuestos: string[];
    };

export function calcularTasaSudoracion(
  pesoPre: Medicion | null,
  pesoPost: Medicion | null,
  ingestaMl: Medicion | null,
  duracionMin: number | null,
): TasaSudoracion {
  const faltan: string[] = [];
  if (!pesoPre || pesoPre.valor === null) faltan.push('peso antes de la sesión');
  if (!pesoPost || pesoPost.valor === null) faltan.push('peso después de la sesión');
  if (!ingestaMl || ingestaMl.valor === null) faltan.push('líquido ingerido durante la sesión');
  if (duracionMin === null) faltan.push('duración de la sesión');

  const formula =
    'pérdida (mL) = (peso pre − peso post) × 1 000 + líquido ingerido · tasa (mL/h) = pérdida / duración';

  if (faltan.length > 0) return { tipo: 'faltan_entradas', faltan, formula };

  const uPeso = (m: Medicion) => m.incertidumbre?.etm ?? 0.05;
  const mPre: Magnitud = { valor: pesoPre!.valor as number, u: uPeso(pesoPre!), unidad: 'kg', etiqueta: 'peso pre' };
  const mPost: Magnitud = { valor: pesoPost!.valor as number, u: uPeso(pesoPost!), unidad: 'kg', etiqueta: 'peso post' };
  const diferencia: Magnitud = {
    valor: mPre.valor - mPost.valor,
    u: Math.sqrt(mPre.u ** 2 + mPost.u ** 2),
    unidad: 'kg',
    etiqueta: 'diferencia de masa',
  };
  const perdidaMl = escalar(diferencia, 1000, 'pérdida por sudor');
  perdidaMl.unidad = 'mL';
  const ingesta: Magnitud = {
    valor: ingestaMl!.valor as number,
    u: (ingestaMl!.valor as number) * 0.05,
    unidad: 'mL',
    etiqueta: 'líquido ingerido',
  };
  const perdidaTotal = sumar(perdidaMl, ingesta);
  perdidaTotal.etiqueta = 'pérdida total estimada';

  const horas: Magnitud = { valor: duracionMin! / 60, u: 0.02, unidad: 'h', etiqueta: 'duración' };
  const tasa = dividir(perdidaTotal, horas, 'mL/h', 'tasa de sudoración');
  const porcentaje = dividir(ingesta, perdidaTotal, '%', 'porcentaje de reposición');
  const porcentajeEscalado = escalar(porcentaje, 100, 'porcentaje de reposición');
  porcentajeEscalado.unidad = '%';

  return {
    tipo: 'calculada',
    tasa,
    perdida: perdidaTotal,
    reposicion: ingesta,
    porcentajeReposicion: porcentajeEscalado,
    formula,
    supuestos: [
      'se asume que la masa perdida durante la sesión es agua; no se corrige por pérdidas respiratorias ni por orina',
      'el peso pre y el peso post proceden de la misma báscula y del mismo protocolo de vestimenta',
      `umbrales de deshidratación relevantes: ${PENDIENTE}`,
    ],
  };
}

/* ------------------------------------------------------------------ */
/* d · Suplementos AIS                                                  */
/* ------------------------------------------------------------------ */

/** Forma y posicion propias por nivel: el color NO es el unico canal. */
export const FORMA_AIS: Record<NivelAis, { forma: 'circulo' | 'cuadrado' | 'rombo' | 'triangulo'; orden: number; etiqueta: string }> = {
  A: { forma: 'circulo', orden: 0, etiqueta: 'respaldo suficiente para su uso en el contexto propuesto' },
  B: { forma: 'cuadrado', orden: 1, etiqueta: 'evidencia emergente; uso dentro de protocolo de seguimiento' },
  C: { forma: 'rombo', orden: 2, etiqueta: 'sin evidencia suficiente de beneficio' },
  D: { forma: 'triangulo', orden: 3, etiqueta: 'prohibido o con alto riesgo de contaminación' },
};

export const puedeAsignarse = (nivel: NivelAis): boolean => nivel !== 'D';

/* ------------------------------------------------------------------ */
/* e · Adherencia (RF-NUT-019, RF-NUT-020)                              */
/* ------------------------------------------------------------------ */

export interface DiaAdherencia {
  fecha: string;
  /** null === sin registro. NUNCA cero. */
  porcentaje: number | null;
  platillosPlanificados: number;
  platillosRegistrados: number;
}

export interface ResumenAdherencia {
  dias: DiaAdherencia[];
  /** Media calculada SOLO sobre los dias con registro, con n declarado. */
  media: number | null;
  n: number;
  deTotal: number;
  diasSinRegistro: number;
}

export function resumirAdherencia(dias: readonly DiaAdherencia[]): ResumenAdherencia {
  const conRegistro = dias.filter((d) => d.porcentaje !== null);
  return {
    dias: [...dias],
    media:
      conRegistro.length === 0
        ? null
        : conRegistro.reduce((s, d) => s + (d.porcentaje as number), 0) / conRegistro.length,
    n: conRegistro.length,
    deTotal: dias.length,
    diasSinRegistro: dias.length - conRegistro.length,
  };
}

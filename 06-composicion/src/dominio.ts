import type { Magnitud, Medicion } from '@ah/kernel';
import { PENDIENTE, dividir, escalar, lineal, multiplicar } from '@ah/kernel';

/**
 * Derivados de composicion corporal.
 *
 * REGLA DEL MODULO: ningun derivado se calcula «como se pueda». Cada calculo
 * declara sus entradas, y si falta alguna DEVUELVE la lista de lo que falta
 * en vez de estimar en silencio (RF-CMP-006, RF-NUT-001).
 */

export interface EntradaDerivado {
  clave: string;
  etiqueta: string;
  unidad: string;
  medicion: Medicion | null;
}

export type ResultadoDerivado =
  | { tipo: 'calculado'; magnitud: Magnitud; entradas: EntradaDerivado[]; formula: string; supuestos: string[] }
  | { tipo: 'faltan_entradas'; faltan: EntradaDerivado[]; entradas: EntradaDerivado[]; formula: string; supuestos: string[] };

const aMagnitud = (m: Medicion, etiqueta: string): Magnitud => ({
  valor: m.valor as number,
  u: m.incertidumbre?.etm ?? (m.incertidumbre?.cvPorcentual ? Math.abs((m.valor as number) * m.incertidumbre.cvPorcentual) / 100 : 0),
  unidad: m.unidad,
  etiqueta,
});

function exigir(entradas: EntradaDerivado[]): EntradaDerivado[] {
  return entradas.filter((e) => e.medicion === null || e.medicion.valor === null);
}

/* ------------------------------------------------------------------ */
/* Indices derivados                                                   */
/* ------------------------------------------------------------------ */

export function calcularFfmi(ffm: Medicion | null, talla: Medicion | null): ResultadoDerivado {
  const entradas: EntradaDerivado[] = [
    { clave: 'ffm', etiqueta: 'masa libre de grasa', unidad: 'kg', medicion: ffm },
    { clave: 'talla', etiqueta: 'estatura', unidad: 'cm', medicion: talla },
  ];
  const formula = 'FFMI = FFM (kg) / estatura (m)²';
  const supuestos = [
    'el índice usa la FFM del método declarado; no es intercambiable entre DXA, BIA y pliegues',
    'no se ajusta por estatura (índice sin corrección de Kouri); interpretación específica del deporte',
  ];
  const faltan = exigir(entradas);
  if (faltan.length > 0) return { tipo: 'faltan_entradas', faltan, entradas, formula, supuestos };

  const mFfm = aMagnitud(ffm as Medicion, 'FFM');
  const mTalla = escalar(aMagnitud(talla as Medicion, 'estatura'), 0.01, 'estatura (m)');
  const talla2 = multiplicar(mTalla, mTalla, 'm2', 'estatura²');
  const magnitud = dividir(mFfm, talla2, 'kg/m2', 'FFMI');
  return { tipo: 'calculado', magnitud, entradas, formula, supuestos };
}

export function calcularFmi(
  peso: Medicion | null,
  ffm: Medicion | null,
  talla: Medicion | null,
): ResultadoDerivado {
  const entradas: EntradaDerivado[] = [
    { clave: 'peso', etiqueta: 'masa corporal', unidad: 'kg', medicion: peso },
    { clave: 'ffm', etiqueta: 'masa libre de grasa', unidad: 'kg', medicion: ffm },
    { clave: 'talla', etiqueta: 'estatura', unidad: 'cm', medicion: talla },
  ];
  const formula = 'FMI = (masa corporal − FFM) / estatura (m)²';
  const supuestos = [
    'la masa grasa se obtiene por diferencia; hereda el error de las dos entradas',
    'masa corporal y FFM deben proceder de la misma sesión de medición',
  ];
  const faltan = exigir(entradas);
  if (faltan.length > 0) return { tipo: 'faltan_entradas', faltan, entradas, formula, supuestos };

  const mPeso = aMagnitud(peso as Medicion, 'masa corporal');
  const mFfm = aMagnitud(ffm as Medicion, 'FFM');
  const grasa: Magnitud = {
    valor: mPeso.valor - mFfm.valor,
    u: Math.sqrt(mPeso.u ** 2 + mFfm.u ** 2),
    unidad: 'kg',
    etiqueta: 'masa grasa',
  };
  const mTalla = escalar(aMagnitud(talla as Medicion, 'estatura'), 0.01, 'estatura (m)');
  const talla2 = multiplicar(mTalla, mTalla, 'm2', 'estatura²');
  return { tipo: 'calculado', magnitud: dividir(grasa, talla2, 'kg/m2', 'FMI'), entradas, formula, supuestos };
}

export function calcularIct(cintura: Medicion | null, talla: Medicion | null): ResultadoDerivado {
  const entradas: EntradaDerivado[] = [
    { clave: 'cintura', etiqueta: 'perímetro de cintura', unidad: 'cm', medicion: cintura },
    { clave: 'talla', etiqueta: 'estatura', unidad: 'cm', medicion: talla },
  ];
  const formula = 'ICT = perímetro de cintura / estatura';
  const supuestos = [
    `punto de corte de 0,5 citado en población general; aplicabilidad en deportistas ${PENDIENTE}`,
  ];
  const faltan = exigir(entradas);
  if (faltan.length > 0) return { tipo: 'faltan_entradas', faltan, entradas, formula, supuestos };
  const magnitud = dividir(
    aMagnitud(cintura as Medicion, 'cintura'),
    aMagnitud(talla as Medicion, 'estatura'),
    '',
    'ICT',
  );
  return { tipo: 'calculado', magnitud, entradas, formula, supuestos };
}

/* ------------------------------------------------------------------ */
/* Fraccionamiento en masas                                            */
/* ------------------------------------------------------------------ */

/** Medidas ISAK que exige el fraccionamiento de Kerr-Ross (perfil completo). */
export const ENTRADAS_KERR_ROSS = [
  'talla', 'peso', 'pliegue_triceps', 'pliegue_subescapular', 'pliegue_supraespinal',
  'pliegue_abdominal', 'pliegue_muslo', 'pliegue_pantorrilla', 'pliegue_biceps', 'pliegue_iliocrestal',
  'perimetro_brazo_relajado', 'perimetro_brazo_flexionado', 'perimetro_cintura', 'perimetro_cadera',
  'perimetro_muslo', 'perimetro_pantorrilla', 'perimetro_torax', 'perimetro_antebrazo',
  'diametro_biacromial', 'diametro_biiliocrestal', 'diametro_torax_transverso',
  'diametro_torax_anteroposterior', 'diametro_humeral', 'diametro_femoral', 'diametro_muneca',
] as const;

/** Medidas que exige la ecuacion de Poortmans para masa muscular. */
export const ENTRADAS_POORTMANS = [
  'talla', 'perimetro_brazo_flexionado', 'perimetro_muslo', 'perimetro_pantorrilla',
  'pliegue_triceps', 'pliegue_muslo', 'pliegue_pantorrilla',
] as const;

export interface EstadoFraccionamiento {
  ecuacion: 'Kerr-Ross' | 'Poortmans';
  requeridas: readonly string[];
  presentes: string[];
  faltantes: string[];
  puedeCalcular: boolean;
  formula: string;
  supuestos: string[];
}

export function evaluarFraccionamiento(
  ecuacion: 'Kerr-Ross' | 'Poortmans',
  disponibles: ReadonlySet<string>,
): EstadoFraccionamiento {
  const requeridas = ecuacion === 'Kerr-Ross' ? ENTRADAS_KERR_ROSS : ENTRADAS_POORTMANS;
  const presentes = requeridas.filter((r) => disponibles.has(r));
  const faltantes = requeridas.filter((r) => !disponibles.has(r));
  return {
    ecuacion,
    requeridas,
    presentes: [...presentes],
    faltantes: [...faltantes],
    puedeCalcular: faltantes.length === 0,
    formula:
      ecuacion === 'Kerr-Ross'
        ? 'Fraccionamiento en cinco masas (piel, adiposa, muscular, ósea, residual) mediante el modelo del phantom'
        : 'Masa muscular esquelética = estatura × (0,0553·PMC² + 0,0987·PAC² + 0,0331·PPC²) − 2 445',
    supuestos:
      ecuacion === 'Kerr-Ross'
        ? [
            `las constantes del phantom y el procedimiento exacto requieren la referencia original: ${PENDIENTE}`,
            'exige el perfil ISAK completo de 25 medidas tomado por un evaluador acreditado',
          ]
        : [
            `coeficientes de la ecuación pendientes de verificación contra la publicación original: ${PENDIENTE}`,
            'los perímetros son corregidos por el pliegue correspondiente antes de entrar en la ecuación',
          ],
  };
}

/* ------------------------------------------------------------------ */
/* Somatotipo de Heath-Carter                                          */
/* ------------------------------------------------------------------ */

export interface Somatotipo {
  endomorfia: number;
  mesomorfia: number;
  ectomorfia: number;
  fecha: string;
  /** Coordenadas de la somatocarta. */
  x: number;
  y: number;
  confianza: 'alta' | 'baja';
}

/** Proyeccion canonica de la somatocarta. */
export const coordenadasSomatocarta = (
  endo: number,
  meso: number,
  ecto: number,
): { x: number; y: number } => ({
  x: ecto - endo,
  y: 2 * meso - (endo + ecto),
});

export function construirSomatotipos(
  endo: readonly Medicion[],
  meso: readonly Medicion[],
  ecto: readonly Medicion[],
): Somatotipo[] {
  const porFecha = new Map<string, Partial<Somatotipo> & { confianza?: 'alta' | 'baja' }>();
  const anotar = (lista: readonly Medicion[], clave: 'endomorfia' | 'mesomorfia' | 'ectomorfia') => {
    for (const m of lista) {
      if (m.valor === null) continue;
      const f = m.fechaMedicion.slice(0, 10);
      const actual = porFecha.get(f) ?? {};
      actual[clave] = m.valor;
      actual.fecha = f;
      actual.confianza = m.confianza === 'baja' ? 'baja' : (actual.confianza ?? 'alta');
      porFecha.set(f, actual);
    }
  };
  anotar(endo, 'endomorfia');
  anotar(meso, 'mesomorfia');
  anotar(ecto, 'ectomorfia');

  return [...porFecha.values()]
    .filter(
      (s): s is Somatotipo & { fecha: string } =>
        typeof s.endomorfia === 'number' &&
        typeof s.mesomorfia === 'number' &&
        typeof s.ectomorfia === 'number' &&
        typeof s.fecha === 'string',
    )
    .map((s) => ({
      ...s,
      ...coordenadasSomatocarta(s.endomorfia, s.mesomorfia, s.ectomorfia),
      confianza: s.confianza ?? 'alta',
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/* ------------------------------------------------------------------ */
/* BIVA                                                                */
/* ------------------------------------------------------------------ */

export interface PuntoBiva {
  fecha: string;
  rh: number;
  xcH: number;
  confianza: 'alta' | 'baja';
}

/**
 * Elipses de tolerancia de la poblacion de referencia.
 *
 * Los centros y semiejes se declaran como parametros de la POBLACION DE
 * REFERENCIA, con su fuente. No hay elipse sin poblacion declarada: una
 * elipse sin referencia no significa nada (RF-CMP-002).
 */
export interface PoblacionBiva {
  id: string;
  nombre: string;
  fuente: string;
  sexo: 'femenino' | 'masculino';
  centro: { rh: number; xcH: number };
  /** Semiejes de las elipses de tolerancia al 50, 75 y 95 %. */
  ejes: { p50: [number, number]; p75: [number, number]; p95: [number, number] };
  /** Inclinacion de la elipse, en grados. */
  rotacion: number;
}

export const POBLACIONES_BIVA: PoblacionBiva[] = [
  {
    id: 'ref-deportiva-f',
    nombre: 'población deportiva femenina de referencia',
    fuente: `${PENDIENTE} · elipses de tolerancia de población deportiva femenina; confirmar publicación y equipo de medición`,
    sexo: 'femenino',
    centro: { rh: 330, xcH: 34 },
    ejes: { p50: [34, 5.2], p75: [48, 7.4], p95: [70, 10.8] },
    rotacion: -18,
  },
  {
    id: 'ref-deportiva-m',
    nombre: 'población deportiva masculina de referencia',
    fuente: `${PENDIENTE} · elipses de tolerancia de población deportiva masculina; confirmar publicación y equipo de medición`,
    sexo: 'masculino',
    centro: { rh: 268, xcH: 31 },
    ejes: { p50: [30, 4.8], p75: [43, 6.8], p95: [62, 9.9] },
    rotacion: -16,
  },
];

export const poblacionBiva = (sexo: 'femenino' | 'masculino'): PoblacionBiva =>
  POBLACIONES_BIVA.find((p) => p.sexo === sexo) ?? (POBLACIONES_BIVA[0] as PoblacionBiva);

export function construirBiva(rh: readonly Medicion[], xcH: readonly Medicion[]): PuntoBiva[] {
  const mapa = new Map<string, Partial<PuntoBiva>>();
  for (const m of rh) {
    if (m.valor === null) continue;
    const f = m.fechaMedicion.slice(0, 10);
    mapa.set(f, { ...(mapa.get(f) ?? {}), fecha: f, rh: m.valor, confianza: m.confianza });
  }
  for (const m of xcH) {
    if (m.valor === null) continue;
    const f = m.fechaMedicion.slice(0, 10);
    mapa.set(f, { ...(mapa.get(f) ?? {}), fecha: f, xcH: m.valor });
  }
  return [...mapa.values()]
    .filter((p): p is PuntoBiva => typeof p.rh === 'number' && typeof p.xcH === 'number' && typeof p.fecha === 'string')
    .map((p) => ({ ...p, confianza: p.confianza ?? 'alta' }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/* ------------------------------------------------------------------ */
/* GER de Cunningham sobre FFM MEDIDA (RF-NUT-001)                     */
/* ------------------------------------------------------------------ */

export function gerCunningham(ffm: Medicion | null): ResultadoDerivado {
  const entradas: EntradaDerivado[] = [
    { clave: 'ffm', etiqueta: 'masa libre de grasa MEDIDA', unidad: 'kg', medicion: ffm },
  ];
  const formula = 'GER (kcal/día) = 500 + 22 × FFM (kg)';
  const supuestos = [
    'la ecuación exige FFM MEDIDA; estimarla a partir del peso invalida el cálculo',
    `constantes de la ecuación de Cunningham pendientes de verificación contra la publicación original: ${PENDIENTE}`,
  ];
  const faltan = exigir(entradas);
  if (faltan.length > 0) return { tipo: 'faltan_entradas', faltan, entradas, formula, supuestos };
  const magnitud = lineal(aMagnitud(ffm as Medicion, 'FFM medida'), 22, 500, 'kcal', 'GER (Cunningham)');
  return { tipo: 'calculado', magnitud, entradas, formula, supuestos };
}

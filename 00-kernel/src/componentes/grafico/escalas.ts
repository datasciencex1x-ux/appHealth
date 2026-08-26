import { scaleLinear, scaleUtc } from 'd3-scale';
import { aFecha, deFecha, diasEntre } from '../../dominio/fechas';

/** Margenes del trazado. Identicos entre planchas => alineacion al pixel (RF-FIR-001). */
export interface Margen {
  arriba: number;
  derecha: number;
  abajo: number;
  izquierda: number;
}

export const MARGEN_DEFECTO: Margen = { arriba: 10, derecha: 18, abajo: 26, izquierda: 62 };

export interface Geometria {
  ancho: number;
  alto: number;
  margen: Margen;
  anchoTrazado: number;
  altoTrazado: number;
  /** Fecha ISO -> pixel. */
  x(t: string): number;
  /** Pixel -> fecha ISO (dia mas proximo). */
  xInversa(px: number): string;
  /** Valor -> pixel. */
  y(v: number): number;
  yInversa(px: number): number;
  /** Ancho en pixeles de un dia. */
  anchoDia: number;
  dominioX: [string, string];
  dominioY: [number, number];
  /** Marcas del eje temporal, calculadas para no solaparse jamas. */
  marcasX: { t: string; etiqueta: string; etiquetaEn: string }[];
  marcasY: { v: number }[];
}

const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Marcas del eje temporal. La cadencia se elige por el numero de dias visibles
 * y por el ancho disponible, de modo que NUNCA se solapan dos etiquetas.
 */
function calcularMarcasX(
  dominio: [string, string],
  anchoTrazado: number,
): { t: string; etiqueta: string; etiquetaEn: string }[] {
  const dias = Math.max(1, diasEntre(dominio[0], dominio[1]));
  const anchoEtiqueta = 62;
  const maximas = Math.max(2, Math.floor(anchoTrazado / anchoEtiqueta));

  const candidatos: { paso: number; unidad: 'dia' | 'semana' | 'mes' }[] = [
    { paso: 1, unidad: 'dia' },
    { paso: 2, unidad: 'dia' },
    { paso: 7, unidad: 'semana' },
    { paso: 14, unidad: 'semana' },
    { paso: 1, unidad: 'mes' },
    { paso: 2, unidad: 'mes' },
    { paso: 3, unidad: 'mes' },
    { paso: 6, unidad: 'mes' },
    { paso: 12, unidad: 'mes' },
  ];

  const salida: { t: string; etiqueta: string; etiquetaEn: string }[] = [];
  for (const c of candidatos) {
    salida.length = 0;
    if (c.unidad === 'mes') {
      const d0 = aFecha(dominio[0]);
      const cursor = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1));
      if (cursor < d0) cursor.setUTCMonth(cursor.getUTCMonth() + c.paso);
      const fin = aFecha(dominio[1]);
      while (cursor <= fin) {
        const mes = cursor.getUTCMonth();
        salida.push({
          t: deFecha(cursor),
          etiqueta:
            mes === 0
              ? `${MESES_ES[mes]} ${cursor.getUTCFullYear()}`
              : (MESES_ES[mes] ?? ''),
          etiquetaEn:
            mes === 0
              ? `${MESES_EN[mes]} ${cursor.getUTCFullYear()}`
              : (MESES_EN[mes] ?? ''),
        });
        cursor.setUTCMonth(cursor.getUTCMonth() + c.paso);
      }
    } else {
      for (let i = 0; i <= dias; i += c.paso) {
        const d = aFecha(dominio[0]);
        d.setUTCDate(d.getUTCDate() + i);
        const mes = d.getUTCMonth();
        salida.push({
          t: deFecha(d),
          etiqueta: `${d.getUTCDate()} ${MESES_ES[mes] ?? ''}`,
          etiquetaEn: `${MESES_EN[mes] ?? ''} ${d.getUTCDate()}`,
        });
      }
    }
    if (salida.length <= maximas) break;
  }
  return [...salida];
}

/**
 * Marcas del eje de valor. Se filtran al dominio REAL del eje: una marca fuera
 * del trazado se dibujaria encima de la cabecera de la figura, y una etiqueta
 * numerica flotando sobre un titulo es exactamente el tipo de solapamiento que
 * §7.3 prohibe.
 */
function calcularMarcasY(dominio: [number, number], altoTrazado: number): { v: number }[] {
  const n = Math.max(2, Math.min(6, Math.floor(altoTrazado / 34)));
  const [min, max] = dominio;
  const epsilon = (max - min) * 1e-9;
  return scaleLinear()
    .domain(dominio)
    .ticks(n)
    .filter((v) => v >= min - epsilon && v <= max + epsilon)
    .map((v) => ({ v }));
}

export interface OpcionesGeometria {
  ancho: number;
  alto: number;
  dominioX: [string, string];
  dominioY: [number, number];
  margen?: Partial<Margen>;
  /** `true` para escala de barras: el punto se centra en la banda del dia. */
  banda?: boolean;
}

export function crearGeometria(o: OpcionesGeometria): Geometria {
  const margen: Margen = { ...MARGEN_DEFECTO, ...o.margen };
  const anchoTrazado = Math.max(1, o.ancho - margen.izquierda - margen.derecha);
  const altoTrazado = Math.max(1, o.alto - margen.arriba - margen.abajo);

  const dias = Math.max(1, diasEntre(o.dominioX[0], o.dominioX[1]));
  const anchoDia = anchoTrazado / (dias + (o.banda ? 1 : 0));

  const ex = scaleUtc()
    .domain([aFecha(o.dominioX[0]), aFecha(o.dominioX[1])])
    .range([margen.izquierda, margen.izquierda + anchoTrazado - (o.banda ? anchoDia : 0)]);

  const ey = scaleLinear()
    .domain(o.dominioY)
    .range([margen.arriba + altoTrazado, margen.arriba]);

  return {
    ancho: o.ancho,
    alto: o.alto,
    margen,
    anchoTrazado,
    altoTrazado,
    x: (t) => ex(aFecha(t)) + (o.banda ? anchoDia / 2 : 0),
    xInversa: (px) => deFecha(ex.invert(px - (o.banda ? anchoDia / 2 : 0))),
    y: (v) => ey(v),
    yInversa: (px) => ey.invert(px),
    anchoDia,
    dominioX: o.dominioX,
    dominioY: o.dominioY,
    marcasX: calcularMarcasX(o.dominioX, anchoTrazado),
    marcasY: calcularMarcasY(o.dominioY, altoTrazado),
  };
}

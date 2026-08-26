/**
 * RF-KRN-010 / RF-INF-004 · Exportacion de figura.
 *
 * Reglas que la exportacion aplica SIEMPRE, sin excepcion:
 *  - fondo blanco;
 *  - etiquetas en ingles (atributo `data-fig-en` de cada nodo de texto);
 *  - paleta de modo claro resuelta a color explicito (el SVG exportado no
 *    depende de variables CSS del documento de origen);
 *  - pie con la naturaleza del producto y la marca de dato sintetico.
 */

/** Paleta de modo claro. Es la unica valida para material exportable. */
export const TOKENS_EXPORTACION: Record<string, string> = {
  '--fondo': '#ffffff',
  '--superficie-0': '#ffffff',
  '--superficie-1': '#f7f9fb',
  '--superficie-2': '#eef2f7',
  '--superficie-3': '#e4eaf2',
  '--texto-1': '#14202e',
  '--texto-2': '#4e5d72',
  '--texto-3': '#5d6673',
  '--marca-no-medido': '#8593a6',
  '--linea': 'rgba(18,34,56,0.11)',
  '--linea-fuerte': 'rgba(18,34,56,0.22)',
  '--linea-sutil': 'rgba(18,34,56,0.06)',
  '--acento': '#c9800c',
  '--acento-texto': '#9a6108',
  '--acento-suave': 'rgba(201,128,12,0.10)',
  '--dom-C': '#c9800c',
  '--dom-R': '#12876f',
  '--dom-K': '#5b48d8',
  '--dom-P': '#c33f6d',
  '--dom-C-suave': 'rgba(201,128,12,0.12)',
  '--dom-R-suave': 'rgba(18,135,111,0.12)',
  '--dom-K-suave': 'rgba(91,72,216,0.12)',
  '--dom-P-suave': 'rgba(195,63,109,0.12)',
  '--sem-normal': '#107561',
  '--sem-atencion': '#8f5c08',
  '--sem-riesgo': '#ab391b',
  '--sem-esperable': '#5b48d8',
  '--sem-insuficiente': '#8f5c08',
  '--sem-no-medido': '#8593a6',
  '--sem-normal-suave': 'rgba(18,135,111,0.11)',
  '--sem-atencion-suave': 'rgba(184,118,10,0.12)',
  '--sem-riesgo-suave': 'rgba(192,64,31,0.11)',
  '--sem-esperable-suave': 'rgba(91,72,216,0.10)',
  '--sem-insuficiente-suave': 'rgba(184,118,10,0.09)',
  '--dato-reticula': 'rgba(18,34,56,0.09)',
  '--dato-eje': 'rgba(18,34,56,0.34)',
  '--dato-trama': 'rgba(18,34,56,0.26)',
  '--dato-banda-ic': 'rgba(18,34,56,0.11)',
  '--dato-banda-ref': 'rgba(18,135,111,0.10)',
  '--dato-cursor': '#14202e',
  '--prescrito': '#6f7f95',
  '--ejecutado': '#12876f',
  '--desviacion': '#b8760a',
};

/** Sustituye `var(--token[, alterno])` por su color de modo claro. */
export function resolverVariables(markup: string): string {
  return markup.replace(/var\(\s*(--[a-z0-9-]+)\s*(?:,[^)]*)?\)/gi, (coincidencia, token: string) => {
    return TOKENS_EXPORTACION[token] ?? coincidencia;
  });
}

export interface OpcionesExportacion {
  /** Titulo de la figura, ya en ingles. */
  titulo: string;
  /** Pie: supuestos, metodo, unidad. En ingles. */
  pie?: string[];
  /** Puntos por pulgada del PNG. Los informes exigen 600 (RF-INF-004). */
  ppp?: number;
  /** Marca de dato sintetico. */
  sintetico?: boolean;
}

const ALTO_TITULO = 26;
const ALTO_LINEA_PIE = 13;

/**
 * Clona el SVG en vivo y lo convierte en una figura autonoma, blanca y en
 * ingles. No muta el nodo original.
 */
export function prepararSvgExportable(
  origen: SVGSVGElement,
  o: OpcionesExportacion,
): SVGSVGElement {
  const clon = origen.cloneNode(true) as SVGSVGElement;
  const doc = origen.ownerDocument;
  const NS = 'http://www.w3.org/2000/svg';

  // 1. Etiquetas en ingles: cada nodo que declara `data-fig-en` cambia su texto.
  clon.querySelectorAll<SVGElement>('[data-fig-en]').forEach((nodo) => {
    const en = nodo.getAttribute('data-fig-en');
    if (en !== null) nodo.textContent = en;
  });

  // 2. Nada marcado como "solo pantalla" viaja a la figura.
  clon.querySelectorAll('[data-solo-pantalla="true"]').forEach((n) => n.remove());

  const anchoBase = Number(clon.getAttribute('width') ?? origen.clientWidth ?? 640);
  const altoBase = Number(clon.getAttribute('height') ?? origen.clientHeight ?? 320);
  const lineasPie = o.pie ?? [];
  const altoPie = lineasPie.length * ALTO_LINEA_PIE + (o.sintetico ? ALTO_LINEA_PIE : 0);
  const alto = altoBase + ALTO_TITULO + altoPie + 16;

  const salida = doc.createElementNS(NS, 'svg') as SVGSVGElement;
  salida.setAttribute('xmlns', NS);
  salida.setAttribute('width', String(anchoBase));
  salida.setAttribute('height', String(alto));
  salida.setAttribute('viewBox', `0 0 ${anchoBase} ${alto}`);
  salida.setAttribute('font-family', 'IBM Plex Mono, monospace');

  // 3. Fondo blanco explicito. Toda figura exportable es blanca.
  const fondo = doc.createElementNS(NS, 'rect');
  fondo.setAttribute('x', '0');
  fondo.setAttribute('y', '0');
  fondo.setAttribute('width', String(anchoBase));
  fondo.setAttribute('height', String(alto));
  fondo.setAttribute('fill', '#ffffff');
  salida.appendChild(fondo);

  const titulo = doc.createElementNS(NS, 'text');
  titulo.setAttribute('x', '8');
  titulo.setAttribute('y', '17');
  titulo.setAttribute('font-size', '13');
  titulo.setAttribute('font-weight', '600');
  titulo.setAttribute('fill', '#14202e');
  titulo.setAttribute('font-family', 'Space Grotesk, sans-serif');
  titulo.textContent = o.titulo;
  salida.appendChild(titulo);

  const grupo = doc.createElementNS(NS, 'g');
  grupo.setAttribute('transform', `translate(0, ${ALTO_TITULO})`);
  while (clon.firstChild) grupo.appendChild(clon.firstChild);
  salida.appendChild(grupo);

  let y = ALTO_TITULO + altoBase + 14;
  for (const linea of lineasPie) {
    const p = doc.createElementNS(NS, 'text');
    p.setAttribute('x', '8');
    p.setAttribute('y', String(y));
    p.setAttribute('font-size', '9.5');
    p.setAttribute('fill', '#4e5d72');
    p.textContent = linea;
    salida.appendChild(p);
    y += ALTO_LINEA_PIE;
  }
  if (o.sintetico !== false) {
    const s = doc.createElementNS(NS, 'text');
    s.setAttribute('x', '8');
    s.setAttribute('y', String(y));
    s.setAttribute('font-size', '9.5');
    s.setAttribute('fill', '#8593a6');
    s.textContent = 'Synthetic demonstration data · Decision-support product. Not a diagnostic device.';
    salida.appendChild(s);
  }

  return salida;
}

/**
 * Compone varias figuras alineadas en una sola, conservando su alineacion
 * horizontal. Es lo que exige una vista de planchas apiladas sobre un unico
 * eje temporal (RF-FIR-010).
 */
export function prepararSvgCompuesto(
  origenes: readonly SVGSVGElement[],
  o: OpcionesExportacion & { subtitulos?: string[] },
): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const doc = document;
  const preparados = origenes.map((s) => {
    const clon = s.cloneNode(true) as SVGSVGElement;
    clon.querySelectorAll<SVGElement>('[data-fig-en]').forEach((n) => {
      const en = n.getAttribute('data-fig-en');
      if (en !== null) n.textContent = en;
    });
    clon.querySelectorAll('[data-solo-pantalla="true"]').forEach((n) => n.remove());
    return clon;
  });

  const ancho = Math.max(...preparados.map((s) => Number(s.getAttribute('width') ?? 640)));
  const altos = preparados.map((s) => Number(s.getAttribute('height') ?? 200));
  const separacionSubtitulo = 15;
  const altoCuerpo = altos.reduce((a, b) => a + b, 0) + preparados.length * separacionSubtitulo;
  const lineasPie = o.pie ?? [];
  const alto = ALTO_TITULO + altoCuerpo + lineasPie.length * ALTO_LINEA_PIE + 28;

  const salida = doc.createElementNS(NS, 'svg') as SVGSVGElement;
  salida.setAttribute('xmlns', NS);
  salida.setAttribute('width', String(ancho));
  salida.setAttribute('height', String(alto));
  salida.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
  salida.setAttribute('font-family', 'IBM Plex Mono, monospace');

  const fondo = doc.createElementNS(NS, 'rect');
  fondo.setAttribute('width', String(ancho));
  fondo.setAttribute('height', String(alto));
  fondo.setAttribute('fill', '#ffffff');
  salida.appendChild(fondo);

  const titulo = doc.createElementNS(NS, 'text');
  titulo.setAttribute('x', '8');
  titulo.setAttribute('y', '17');
  titulo.setAttribute('font-size', '13');
  titulo.setAttribute('font-weight', '600');
  titulo.setAttribute('fill', '#14202e');
  titulo.setAttribute('font-family', 'Space Grotesk, sans-serif');
  titulo.textContent = o.titulo;
  salida.appendChild(titulo);

  let y = ALTO_TITULO;
  preparados.forEach((svg, i) => {
    const sub = o.subtitulos?.[i];
    if (sub) {
      const st = doc.createElementNS(NS, 'text');
      st.setAttribute('x', '8');
      st.setAttribute('y', String(y + 10));
      st.setAttribute('font-size', '10');
      st.setAttribute('font-weight', '600');
      st.setAttribute('fill', '#4e5d72');
      st.textContent = sub;
      salida.appendChild(st);
    }
    y += separacionSubtitulo;
    const g = doc.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(0, ${y})`);
    while (svg.firstChild) g.appendChild(svg.firstChild);
    salida.appendChild(g);
    y += altos[i] ?? 0;
  });

  y += 16;
  for (const linea of lineasPie) {
    const pt = doc.createElementNS(NS, 'text');
    pt.setAttribute('x', '8');
    pt.setAttribute('y', String(y));
    pt.setAttribute('font-size', '9.5');
    pt.setAttribute('fill', '#4e5d72');
    pt.textContent = linea;
    salida.appendChild(pt);
    y += ALTO_LINEA_PIE;
  }
  const marca = doc.createElementNS(NS, 'text');
  marca.setAttribute('x', '8');
  marca.setAttribute('y', String(y));
  marca.setAttribute('font-size', '9.5');
  marca.setAttribute('fill', '#8593a6');
  marca.textContent =
    'Synthetic demonstration data · Decision-support product. Not a diagnostic device.';
  salida.appendChild(marca);

  return salida;
}

export function serializarSvg(svg: SVGSVGElement): string {
  const bruto = new XMLSerializer().serializeToString(svg);
  return resolverVariables(bruto);
}

/** Descarga la figura como SVG vectorial. */
export function descargarSvg(origen: SVGSVGElement, nombre: string, o: OpcionesExportacion): void {
  const markup = serializarSvg(prepararSvgExportable(origen, o));
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  descargar(blob, `${nombre}.svg`);
}

/** Rasteriza a PNG a los ppp indicados (600 por defecto para informe). */
export async function descargarPng(
  origen: SVGSVGElement,
  nombre: string,
  o: OpcionesExportacion,
): Promise<void> {
  const svg = prepararSvgExportable(origen, o);
  const markup = serializarSvg(svg);
  const ancho = Number(svg.getAttribute('width'));
  const alto = Number(svg.getAttribute('height'));
  const escala = (o.ppp ?? 600) / 96;

  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('la figura no pudo rasterizarse'));
      img.src = url;
    });
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(ancho * escala);
    lienzo.height = Math.round(alto * escala);
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('el navegador no expone contexto 2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise<Blob | null>((res) => lienzo.toBlob(res, 'image/png'));
    if (blob) descargar(blob, `${nombre}.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Exporta la tabla anexa de la figura (RF-INF-008). */
export function descargarCsv(
  nombre: string,
  columnas: readonly { clave: string; tituloEn: string }[],
  filas: readonly Record<string, string | number | null>[],
): void {
  const esc = (v: string | number | null): string => {
    const s = v === null ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lineas = [
    columnas.map((c) => esc(c.tituloEn)).join(','),
    ...filas.map((f) => columnas.map((c) => esc(f[c.clave] ?? null)).join(',')),
  ];
  descargar(new Blob([`﻿${lineas.join('\n')}`], { type: 'text/csv;charset=utf-8' }), `${nombre}.csv`);
}

function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

#!/usr/bin/env node
/**
 * A-Health · RF-KRN-018 · verifica-invariantes
 *
 * Rompe el build cuando el codigo viola una invariante no negociable del §2
 * del preambulo. No es un linter de estilo: cada regla corresponde a una
 * afirmacion clinica que la interfaz no puede permitirse incumplir.
 *
 *   R01  interpolacion de nulos / sustitucion de un hueco por cero
 *   R02  relleno de huecos con media, arrastre o imputacion
 *   R03  codificacion solo por color (color sin forma, glifo o etiqueta)
 *   R04  valor sin unidad · numero desnudo en <ValorMedido>
 *   R05  grafico sin alternativa tabular ni pregunta en lenguaje natural
 *   R06  construccion de una Serie fuera de `construirSerie` (mezcla de metodos)
 *   R07  texto visible fuera de t()
 *   R08  objetivo numerico sin honrar `salvaguardaActiva`
 *   R09  modulo de datos sin resolver los estados del dato
 *   R10  curva de interpolacion suavizada sobre datos clinicos
 *
 * Escotilla de escape: una linea que contenga `invariante-ok: <razon>` queda
 * exenta, y el informe DECLARA cuantas exenciones hay y donde. Una exencion
 * silenciosa no existe.
 *
 * Uso:  node scripts/verifica-invariantes.mjs [--modulo NN-nombre] [--json]
 */

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));

const argumentos = process.argv.slice(2);
const soloModulo = (() => {
  const i = argumentos.indexOf('--modulo');
  return i >= 0 ? argumentos[i + 1] : null;
})();
const salidaJson = argumentos.includes('--json');

const MODULOS = readdirSync(RAIZ)
  .filter((n) => /^\d{2}-/.test(n) && statSync(join(RAIZ, n)).isDirectory())
  .sort();

const CARPETAS = soloModulo ? [soloModulo] : [...MODULOS, 'app'];

/* ------------------------------------------------------------------ */
/* Recoleccion de archivos                                             */
/* ------------------------------------------------------------------ */

const IGNORAR = new Set(['node_modules', 'dist', 'coverage', '.git', 'playwright-report']);

function archivos(dir, salida = []) {
  if (!existsSync(dir)) return salida;
  for (const nombre of readdirSync(dir)) {
    if (IGNORAR.has(nombre)) continue;
    const ruta = join(dir, nombre);
    const info = statSync(ruta);
    if (info.isDirectory()) archivos(ruta, salida);
    else if (['.ts', '.tsx'].includes(extname(ruta))) salida.push(ruta);
  }
  return salida;
}

const TODOS = CARPETAS.flatMap((c) => archivos(join(RAIZ, c)));

/* ------------------------------------------------------------------ */
/* Infraestructura de reglas                                           */
/* ------------------------------------------------------------------ */

const incidencias = [];
const exenciones = [];

const anotar = (regla, ruta, linea, texto, detalle) =>
  incidencias.push({ regla, archivo: relative(RAIZ, ruta), linea, texto: texto.trim().slice(0, 160), detalle });

const esTest = (ruta) => /[\\/](tests|e2e)[\\/]/.test(ruta) || /\.(test|spec)\.tsx?$/.test(ruta);
const esKernelGrafico = (ruta) => ruta.includes(join('00-kernel', 'src', 'componentes', 'grafico'));

/** Elimina comentarios de bloque y de linea para que no disparen reglas. */
function sinComentarios(fuente) {
  return fuente
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(Math.max(0, m.length - p1.length)));
}

/* ------------------------------------------------------------------ */
/* R01 · interpolacion de nulos / hueco convertido en cero             */
/* ------------------------------------------------------------------ */

const R01 = [
  { re: /\bvalor\s*(\?\?|\|\|)\s*0\b/, detalle: 'un hueco sustituido por cero' },
  { re: /\bvalor\s*(\?\?|\|\|)\s*['"]/, detalle: 'un hueco sustituido por una cadena' },
  { re: /medicion(\?)?\.valor\s*(\?\?|\|\|)\s*[-\d]/, detalle: 'un hueco sustituido por un numero' },
  { re: /\.filter\([^)]*valor\s*!==\s*null[^)]*\)\s*\/\/?\s*$/, detalle: '' },
  { re: /\binterpolado\s*:\s*true\b/, detalle: 'un punto marcado como interpolado' },
];

/* ------------------------------------------------------------------ */
/* R02 · relleno con media / arrastre / imputacion                      */
/* ------------------------------------------------------------------ */

const R02 = [
  /\b(fillMissing|fillNa|fillna|forwardFill|ffill|bfill|rellenarHuecos|imputar|imputacion|interpolarHuecos)\b/i,
  /\brellena(r)?\s*(los\s*)?huecos\b/i,
];

/* ------------------------------------------------------------------ */
/* R10 · curvas suavizadas sobre datos clinicos                         */
/* ------------------------------------------------------------------ */

const R10 = /\bcurve(Basis|Cardinal|CatmullRom|MonotoneX|MonotoneY|Natural|Bundle)\b/;

/* ------------------------------------------------------------------ */
/* R07 · texto visible fuera de t()                                     */
/* ------------------------------------------------------------------ */

/** Simbolos, acronimos y unidades que no son prosa traducible. */
const PERMITIDO_TEXTO = new Set([
  'SVG', 'PNG', 'CSV', 'PDF', 'DXA', 'BIA', 'ISAK', 'NIRS', 'GPS', 'HRV', 'RMSSD',
  'ACWR', 'CMJ', 'SJ', 'RSI', 'ETM', 'IC', 'GER', 'GET', 'FFM', 'FMI', 'FFMI', 'ICT',
  'CHO', 'AIS', 'OSTRC', 'IOC', 'RTP', 'LEA', 'PHQ', 'GAD', 'ABQ', 'POMS', 'SMHAT',
  'RESTQ', 'DMO', 'CK', 'FC', 'IA', 'kcal', 'kg', 'ua', 'ms', 'lpm', 'cm', 'mm',
  'A-Health', 'BIVA', 'TRIMP', 'sRPE', 'Z', 'P', 'C', 'R', 'K',
]);

const LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/;

function textoSospechoso(bruto) {
  const texto = bruto.replace(/&[a-z]+;/gi, '').trim();
  if (texto.length < 3) return false;
  if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/.test(texto)) return false;
  if (PERMITIDO_TEXTO.has(texto)) return false;
  // Acronimos cortos en mayusculas y codigos tipo RF-KRN-001
  if (/^[A-ZÁÉÍÓÚÑ0-9·+/%,.:\-\s]{1,14}$/.test(texto) && !/[a-záéíóúñ]/.test(texto)) return false;
  if (/^[\s·×–—✕✓+\-–—|/\\().,:;%°ºª0-9]+$/.test(texto)) return false;
  // Fragmentos de codigo que el barrido de JSX puede confundir con texto:
  // genericos `Foo>`, plantillas, selectores y literales.
  if (/[`$\[\]="]/.test(texto)) return false;
  return true;
}

/* ------------------------------------------------------------------ */
/* Recorrido                                                           */
/* ------------------------------------------------------------------ */

for (const ruta of TODOS) {
  const fuenteBruta = readFileSync(ruta, 'utf8');
  const fuente = sinComentarios(fuenteBruta);
  const lineas = fuenteBruta.split('\n');
  const lineasLimpias = fuente.split('\n');
  const esTsx = extname(ruta) === '.tsx';
  const test = esTest(ruta);

  // Una exencion cubre su propia linea y la inmediatamente siguiente, para que
  // pueda escribirse como comentario encima del codigo que exime.
  let exentaSiguiente = false;
  for (let i = 0; i < lineasLimpias.length; i += 1) {
    const linea = lineasLimpias[i] ?? '';
    const original = lineas[i] ?? '';
    if (original.includes('invariante-ok:')) {
      exenciones.push({
        archivo: relative(RAIZ, ruta),
        linea: i + 1,
        razon: (original.split('invariante-ok:')[1] ?? '').trim(),
      });
      exentaSiguiente = true;
      continue;
    }
    if (exentaSiguiente) {
      exentaSiguiente = false;
      continue;
    }

    /* --- R01 --- */
    for (const { re, detalle } of R01) {
      if (detalle && re.test(linea)) anotar('R01', ruta, i + 1, original, detalle);
    }

    /* --- R02 --- */
    for (const re of R02) {
      if (re.test(linea)) anotar('R02', ruta, i + 1, original, 'relleno de huecos por imputacion');
    }

    /* --- R10 --- */
    if (R10.test(linea)) {
      anotar('R10', ruta, i + 1, original, 'curva de interpolacion suavizada sobre datos medidos');
    }

    /* --- R07 · texto visible fuera de t() --- */
    if (esTsx && !test) {
      // El `>` de cierre de etiqueta, nunca el de `=>` ni el de un generico.
      const patron = /(?<![=\-!<>])>([^<>{}\n]+)(?=[<{])/g;
      let coincidencia;
      while ((coincidencia = patron.exec(linea)) !== null) {
        const bruto = coincidencia[1] ?? '';
        if (textoSospechoso(bruto)) {
          anotar('R07', ruta, i + 1, original, `texto visible fuera de t(): «${bruto.trim()}»`);
        }
      }
    }
  }

  /* --- R03 · color como canal unico --- */
  if (esTsx && !test) {
    const usaColorSemantico =
      /--sem-(normal|atencion|riesgo|esperable|insuficiente)/.test(fuente) ||
      /data-sem=/.test(fuente);
    const tieneCanalRedundante =
      /Glifo/.test(fuente) ||
      /Pastilla/.test(fuente) ||
      /forma=/.test(fuente) ||
      /aria-label/.test(fuente) ||
      /data-estado=/.test(fuente);
    if (usaColorSemantico && !tieneCanalRedundante) {
      anotar('R03', ruta, 1, basename(ruta), 'usa color semantico sin forma, glifo ni etiqueta');
    }
  }

  /* --- R04 · numero desnudo / valor sin unidad --- */
  if (esTsx && !test) {
    const conValorDesnudo = /<ValorMedido[^>]*\svalor=/.test(fuente);
    if (conValorDesnudo) {
      anotar('R04', ruta, 1, basename(ruta), '<ValorMedido> no acepta un numero desnudo: pasa una Medicion');
    }
    if (/data-dato="valor"/.test(fuente) && !/data-dato="unidad"/.test(fuente)) {
      anotar('R04', ruta, 1, basename(ruta), 'un valor se renderiza sin su unidad al lado');
    }
  }

  /* --- R05 · grafico sin alternativa tabular --- */
  if (esTsx && !test && !esKernelGrafico(ruta)) {
    let desde = 0;
    for (;;) {
      const i = fuente.indexOf('<Grafico', desde);
      if (i === -1) break;
      const fin = fuente.indexOf('{(', i);
      const bloque = fuente.slice(i, fin === -1 ? i + 2400 : fin);
      const linea = fuente.slice(0, i).split('\n').length;
      if (!/\btabla=/.test(bloque)) {
        anotar('R05', ruta, linea, '<Grafico', 'grafico sin alternativa tabular');
      }
      if (!/\bpregunta=/.test(bloque)) {
        anotar('R05', ruta, linea, '<Grafico', 'grafico sin pregunta en lenguaje natural');
      }
      if (!/\bpreguntaEn=/.test(bloque)) {
        anotar('R05', ruta, linea, '<Grafico', 'grafico sin etiqueta inglesa para exportacion');
      }
      desde = i + 8;
    }
  }

  /* --- R06 · Serie construida a mano fuera del kernel --- */
  if (!ruta.includes('00-kernel') && !test) {
    // Se busca una `Serie` construida a mano, no cualquier objeto con puntos.
    const literalSerie = /:\s*Serie\s*=|<Serie>|\bas\s+Serie\b|:\s*Serie\s*\|/.test(fuente);
    if (literalSerie && !/construirSerie/.test(fuente)) {
      anotar(
        'R06',
        ruta,
        1,
        basename(ruta),
        'Serie construida a mano: usa construirSerie(), que bloquea la mezcla de metodos',
      );
    }
  }

  /* --- R08 · objetivo numerico sin salvaguarda --- */
  if (esTsx && !test) {
    const declaraObjetivo = /\bobjetivo(Peso|Grasa|Kcal|Calorico|Numerico)\b/i.test(fuente);
    if (declaraObjetivo && !/salvaguarda/i.test(fuente)) {
      anotar('R08', ruta, 1, basename(ruta), 'muestra un objetivo numerico sin honrar salvaguardaActiva');
    }
  }
}

/* --- R09 · cada modulo de datos resuelve los estados del dato ------ */
if (!soloModulo) {
  // 00-kernel define los patrones; 01-shell es contenedor y no tiene logica de
  // dominio (es su anti-requisito explicito). Ninguno de los dos renderiza datos.
  const SIN_DATOS_PROPIOS = new Set(['00-kernel', '01-shell']);
  for (const modulo of MODULOS) {
    if (SIN_DATOS_PROPIOS.has(modulo)) continue;
    const src = join(RAIZ, modulo, 'src');
    if (!existsSync(src)) continue;
    const fuentes = archivos(src).map((f) => readFileSync(f, 'utf8')).join('\n');
    if (fuentes.trim() === '') continue;
    if (!/RegionDato|EstadoDato/.test(fuentes)) {
      incidencias.push({
        regla: 'R09',
        archivo: `${modulo}/src`,
        linea: 0,
        texto: modulo,
        detalle: 'ningun componente del modulo resuelve los estados del dato',
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Informe                                                             */
/* ------------------------------------------------------------------ */

const DESCRIPCION = {
  R01: 'interpolacion de nulos o hueco convertido en cero',
  R02: 'relleno de huecos con media, arrastre o imputacion',
  R03: 'codificacion solo por color',
  R04: 'valor sin unidad o numero desnudo',
  R05: 'grafico sin alternativa tabular o sin pregunta',
  R06: 'Serie construida fuera de construirSerie (riesgo de mezclar metodos)',
  R07: 'texto visible fuera de t()',
  R08: 'objetivo numerico sin honrar la salvaguarda',
  R09: 'modulo de datos sin resolver los estados del dato',
  R10: 'curva de interpolacion suavizada sobre datos medidos',
};

if (salidaJson) {
  console.log(JSON.stringify({ incidencias, exenciones, archivos: TODOS.length }, null, 2));
} else {
  const gris = (s) => `\x1b[90m${s}\x1b[0m`;
  const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
  const verde = (s) => `\x1b[32m${s}\x1b[0m`;
  const negrita = (s) => `\x1b[1m${s}\x1b[0m`;

  console.log(negrita('\nA-Health · verificacion de invariantes'));
  console.log(gris(`${TODOS.length} archivos analizados en ${CARPETAS.length} carpetas\n`));

  if (incidencias.length === 0) {
    console.log(verde('  ✓ ninguna invariante violada'));
  } else {
    const porRegla = new Map();
    for (const inc of incidencias) {
      if (!porRegla.has(inc.regla)) porRegla.set(inc.regla, []);
      porRegla.get(inc.regla).push(inc);
    }
    for (const [regla, lista] of [...porRegla.entries()].sort()) {
      console.log(rojo(`  ${regla}  ${DESCRIPCION[regla]}  (${lista.length})`));
      for (const inc of lista.slice(0, 24)) {
        console.log(`      ${inc.archivo}:${inc.linea}  ${gris(inc.detalle)}`);
        if (inc.texto) console.log(gris(`          ${inc.texto}`));
      }
      if (lista.length > 24) console.log(gris(`      … y ${lista.length - 24} mas`));
      console.log('');
    }
  }

  if (exenciones.length > 0) {
    console.log(gris(`\n  ${exenciones.length} exencion(es) declarada(s) con «invariante-ok:»`));
    for (const e of exenciones) console.log(gris(`      ${e.archivo}:${e.linea}  ${e.razon}`));
  }
  console.log('');
}

process.exit(incidencias.length === 0 ? 0 : 1);

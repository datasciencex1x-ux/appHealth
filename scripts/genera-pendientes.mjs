/**
 * Lista todas las fuentes marcadas `PENDIENTE_VERIFICAR`.
 *
 * El spec prohibe inventar referencias bibliograficas: donde un umbral
 * necesita fuente y no la tenemos, el codigo escribe `PENDIENTE_VERIFICAR` y el
 * hecho se declara. Este script convierte esas marcas en una lista revisable
 * para que ninguna se quede escondida en el codigo.
 *
 * Uso:  node scripts/genera-pendientes.mjs [--md]
 */

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const COMO_MD = process.argv.includes('--md');

const IGNORAR = new Set(['node_modules', 'dist', 'coverage', '.git', 'playwright-report', 'test-results']);

function archivos(dir, salida = []) {
  if (!existsSync(dir)) return salida;
  for (const nombre of readdirSync(dir)) {
    if (IGNORAR.has(nombre)) continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) archivos(ruta, salida);
    else if (/\.(ts|tsx)$/.test(ruta)) salida.push(ruta);
  }
  return salida;
}

const carpetas = readdirSync(RAIZ).filter(
  (n) => /^\d{2}-/.test(n) && statSync(join(RAIZ, n)).isDirectory(),
);

const hallazgos = [];
for (const c of carpetas) {
  for (const f of archivos(join(RAIZ, c, 'src'))) {
    const lineas = readFileSync(f, 'utf8').split('\n');
    lineas.forEach((linea, i) => {
      if (!linea.includes('PENDIENTE_VERIFICAR') && !/\$\{PENDIENTE\}/.test(linea)) return;
      hallazgos.push({
        modulo: c,
        archivo: relative(RAIZ, f),
        linea: i + 1,
        texto: linea.trim().replace(/\s+/g, ' ').slice(0, 180),
      });
    });
  }
}

if (COMO_MD) {
  console.log('| Módulo | Dónde | Qué falta verificar |');
  console.log('|---|---|---|');
  for (const h of hallazgos) {
    console.log(`| \`${h.modulo}\` | \`${h.archivo}:${h.linea}\` | ${h.texto.replace(/\|/g, '·')} |`);
  }
} else {
  for (const h of hallazgos) console.log(`${h.archivo}:${h.linea}  ${h.texto}`);
  console.log(`\n${hallazgos.length} fuente(s) pendiente(s) de verificar.`);
}

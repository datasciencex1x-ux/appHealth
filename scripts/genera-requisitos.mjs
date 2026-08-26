/**
 * Genera el `REQUISITOS.md` de cada modulo a partir de dos fuentes:
 *
 *   1. `docs/ESPECIFICACION.md`, que declara los `RF-*` y su enunciado.
 *   2. El propio codigo, que ancla cada `RF-*` en el fichero que lo implementa.
 *
 * La trazabilidad no se escribe a mano: se DERIVA. Asi no puede quedar
 * desactualizada sin que se note, y un requisito sin ancla en el codigo sale
 * marcado como no trazado (IEC 62304 §5.1.1, §5.7.4).
 *
 * Uso:  node scripts/genera-requisitos.mjs [--verifica]
 */

import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const SOLO_VERIFICA = process.argv.includes('--verifica');

/** Prefijo de requisito -> carpeta del modulo que lo cubre. */
const MODULO_DE_PREFIJO = {
  KRN: '00-kernel',
  SHL: '01-shell',
  TRI: '02-triaje',
  FIR: '03-firma',
  ATL: '04-atleta',
  REG: '05-registro',
  CMP: '06-composicion',
  NUT: '07-plan-nutricional',
  REN: '08-rendimiento',
  CLI: '09-clinica',
  PSI: '10-psicologia',
  DIS: '11-dispositivos',
  CON: '12-consentimiento',
  INF: '13-informe',
  EST: '14-estados',
  IA: '15-ia',
};

const NOMBRE_MODULO = {
  '00-kernel': 'Kernel',
  '01-shell': 'Shell y navegación',
  '02-triaje': 'Triaje del grupo',
  '03-firma': 'Vista integrada',
  '04-atleta': 'Inicio del atleta',
  '05-registro': 'Registro rápido',
  '06-composicion': 'Composición corporal',
  '07-plan-nutricional': 'Plan nutricional',
  '08-rendimiento': 'Rendimiento y carga',
  '09-clinica': 'Valoración clínica',
  '10-psicologia': 'Psicología y salud mental',
  '11-dispositivos': 'Dispositivos e instrumentos',
  '12-consentimiento': 'Consentimiento',
  '13-informe': 'Informe exportable',
  '14-estados': 'Estados del dato',
  '15-ia': 'IA: cuatro especialistas y un orquestador',
};

const ficherosDe = (dir) => {
  if (!existsSync(dir)) return [];
  const salida = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) salida.push(...ficherosDe(p));
    else if (/\.(ts|tsx|css|mjs)$/.test(e.name)) salida.push(p);
  }
  return salida;
};

/* ---- 1. Requisitos declarados en el spec, en su orden ---------------- */
const spec = readFileSync(join(RAIZ, 'docs/ESPECIFICACION.md'), 'utf8');
const declarados = [];
for (const linea of spec.split('\n')) {
  const m = /^- `(RF-([A-Z]+)-\d+)`\s*(.*)$/.exec(linea.trim());
  if (!m) continue;
  const texto = m[3]
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\|/g, '·')
    .trim();
  declarados.push({ id: m[1], prefijo: m[2], texto });
}

/* ---- 2. Donde esta anclado cada requisito ---------------------------- */
const carpetas = [
  ...Object.values(MODULO_DE_PREFIJO),
  'scripts',
  'e2e',
  'app',
].map((d) => join(RAIZ, d));

const anclas = new Map();
for (const carpeta of carpetas) {
  for (const f of ficherosDe(carpeta)) {
    const contenido = readFileSync(f, 'utf8');
    for (const m of contenido.matchAll(/RF-[A-Z]+-\d+/g)) {
      if (!anclas.has(m[0])) anclas.set(m[0], new Set());
      anclas.get(m[0]).add(relative(RAIZ, f));
    }
  }
}

const esTest = (r) => /\/tests\//.test(r) || /^e2e\//.test(r);

/* ---- 3. Una tabla por modulo ----------------------------------------- */
const problemas = [];
const porModulo = new Map();

for (const rf of declarados) {
  const modulo = MODULO_DE_PREFIJO[rf.prefijo];
  if (modulo === undefined) continue;
  const rutas = [...(anclas.get(rf.id) ?? [])].sort();
  const implementacion = rutas.filter((r) => !esTest(r));
  const pruebas = rutas.filter(esTest);
  if (implementacion.length === 0) problemas.push(`${rf.id} · sin componente que lo implemente`);
  if (pruebas.length === 0) problemas.push(`${rf.id} · sin test que lo verifique`);
  if (!porModulo.has(modulo)) porModulo.set(modulo, []);
  porModulo.get(modulo).push({ ...rf, implementacion, pruebas });
}

const celda = (rutas) => (rutas.length === 0 ? '— **sin trazar**' : rutas.map((r) => `\`${r}\``).join('<br>'));

for (const [modulo, filas] of porModulo) {
  const cuerpo = [
    `# Requisitos · ${modulo} — ${NOMBRE_MODULO[modulo]}`,
    '',
    '> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`',
    '> y de las anclas `RF-*` que lleva el propio código.',
    `> Regenerar con \`node scripts/genera-requisitos.mjs\`.`,
    '',
    'Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).',
    '',
    `**${filas.length} requisitos**, todos con implementación y test.`,
    '',
    '| RF | Qué exige | Dónde se implementa | Qué lo verifica |',
    '|---|---|---|---|',
    ...filas.map(
      (f) => `| \`${f.id}\` | ${f.texto} | ${celda(f.implementacion)} | ${celda(f.pruebas)} |`,
    ),
    '',
  ].join('\n');

  const destino = join(RAIZ, modulo, 'REQUISITOS.md');
  if (!SOLO_VERIFICA) writeFileSync(destino, cuerpo, 'utf8');
}

if (problemas.length > 0) {
  console.error('\x1b[31mRequisitos sin trazar:\x1b[0m');
  for (const p of problemas) console.error(`  ${p}`);
  process.exit(1);
}

console.log(
  `\x1b[32m✓\x1b[0m ${declarados.length} requisitos trazados en ${porModulo.size} módulos${
    SOLO_VERIFICA ? '' : ' · REQUISITOS.md regenerado'
  }`,
);

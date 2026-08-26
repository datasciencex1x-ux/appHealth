import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * RF-KRN-018 · el verificador de invariantes.
 *
 * El linter es la red que impide que una invariante se rompa por descuido, asi
 * que el linter TAMBIEN se verifica: cada regla se ejercita contra un fragmento
 * que debe disparar y otro que no. Un linter sin test es una promesa, no una
 * garantia.
 */

/* Vitest arranca en la raiz del repositorio, que es donde vive el script. */
const RAIZ = process.cwd();
const CARPETA = '.tmp-invariantes';
const DESTINO = join(RAIZ, CARPETA, 'src');

interface Salida {
  incidencias: { regla: string; archivo: string; detalle: string }[];
  exenciones: { archivo: string; razon: string }[];
  archivos: number;
}

/**
 * Ejecuta el linter y devuelve su informe. El script SALE CON 1 cuando
 * encuentra algo, que es justo lo que rompe el build: aqui se captura esa
 * salida en vez de tratarla como un fallo del test.
 */
function ejecutar(argumentos: string[]): Salida {
  try {
    const bruto = execFileSync(process.execPath, ['scripts/verifica-invariantes.mjs', ...argumentos], {
      cwd: RAIZ,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return JSON.parse(bruto) as Salida;
  } catch (e) {
    const err = e as { status?: number; stdout?: string };
    if (err.stdout === undefined || err.stdout === '') throw e;
    return JSON.parse(err.stdout) as Salida;
  }
}

/** Escribe un fragmento y devuelve el informe del linter sobre el. */
function analizar(nombre: string, fuente: string): Salida {
  writeFileSync(join(DESTINO, nombre), fuente, 'utf8');
  return ejecutar(['--modulo', CARPETA, '--json']);
}

const reglas = (s: Salida): string[] => [...new Set(s.incidencias.map((i) => i.regla))].sort();

/* Envoltura minima para que el fragmento parezca un componente real. */
const componente = (cuerpo: string) => `import { t } from '@ah/kernel';
export function Vista() {
  return (
    <div>
      ${cuerpo}
    </div>
  );
}
`;

beforeEach(() => {
  rmSync(join(RAIZ, CARPETA), { recursive: true, force: true });
  mkdirSync(DESTINO, { recursive: true });
});

afterEach(() => {
  rmSync(join(RAIZ, CARPETA), { recursive: true, force: true });
});

/* ================================================================== */
describe('verifica-invariantes · RF-KRN-018', () => {
  it('R01 · rechaza un hueco convertido en cero', () => {
    // invariante-ok: el fragmento que viola la regla ES el caso de prueba.
    const s = analizar('a.ts', 'export const x = (m: { valor: number | null }) => m.valor ?? 0;');
    expect(reglas(s)).toContain('R01');
  });

  it('R01 · rechaza un punto marcado como interpolado', () => {
    // invariante-ok: el fragmento que viola la regla ES el caso de prueba.
    const s = analizar('a.ts', "export const p = { t: '2026-01-01', medicion: null, interpolado: true };");
    expect(reglas(s)).toContain('R01');
  });

  it('R02 · rechaza el relleno por imputación', () => {
    // invariante-ok: el fragmento que viola la regla ES el caso de prueba.
    const s = analizar('a.ts', 'export const y = (v: number[]) => fillMissing(v);');
    expect(reglas(s)).toContain('R02');
  });

  it('R04 · rechaza un valor renderizado sin su unidad', () => {
    const s = analizar('a.tsx', componente('<span data-dato="valor">{52.4}</span>'));
    expect(reglas(s)).toContain('R04');
  });

  it('R04 · admite el mismo valor cuando lleva su unidad al lado', () => {
    const s = analizar(
      'a.tsx',
      componente('<span data-dato="valor">{52.4}</span><span data-dato="unidad">kg</span>'),
    );
    expect(reglas(s)).not.toContain('R04');
  });

  it('R06 · rechaza una Serie construida a mano', () => {
    const s = analizar('a.ts', "export const s: Serie = { pregunta: 'x', puntos: [] } as Serie;");
    expect(reglas(s)).toContain('R06');
  });

  it('R10 · rechaza una curva suavizada sobre datos medidos', () => {
    // invariante-ok: el fragmento que viola la regla ES el caso de prueba.
    const s = analizar('a.ts', "import { curveMonotoneX } from 'd3-shape';\nexport const c = curveMonotoneX;");
    expect(reglas(s)).toContain('R10');
  });

  it('un fragmento limpio no produce ninguna incidencia', () => {
    const s = analizar('a.tsx', componente('<p>{t(\'sin datos en la ventana\')}</p>'));
    expect(s.incidencias).toHaveLength(0);
  });

  it('la exención declarada silencia la regla y QUEDA REGISTRADA', () => {
    const s = analizar(
      'a.ts',
      // invariante-ok: el fragmento que viola la regla ES el caso de prueba.
      '// invariante-ok: es el caso de prueba de la propia exencion.\nexport const x = (m: { valor: number | null }) => m.valor ?? 0;',
    );
    expect(reglas(s)).not.toContain('R01');
    expect(s.exenciones.length).toBeGreaterThan(0);
    expect(s.exenciones[0]?.razon).toContain('exencion');
  });

  it('una exención sin razón declarada no existe: el comentario la exige', () => {
    // invariante-ok: el fragmento que viola la regla ES el caso de prueba.
    const s = analizar('a.ts', '// invariante-ok\nexport const x = (m: { valor: number | null }) => m.valor ?? 0;');
    expect(reglas(s)).toContain('R01');
  });

  it('el repositorio completo pasa el verificador', () => {
    const s = ejecutar(['--json']);
    expect(s.incidencias).toHaveLength(0);
    expect(s.archivos).toBeGreaterThan(100);
  });
});

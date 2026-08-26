import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Apoyo compartido de los `a11y.spec.ts` de cada modulo.
 *
 * La regla del §10 del spec es «verificado, no declarado»: cero violaciones
 * criticas o serias. El helper NO relaja reglas ni excluye selectores; si algo
 * falla, se arregla la interfaz.
 */

export type Rol = 'atleta' | 'entrenador' | 'nutricionista' | 'medico' | 'psicologo' | 'admin';

/** Rol con el que cada ruta muestra su contenido, no su bloqueo. */
export const ROL_DE_RUTA: Record<string, Rol> = {
  '/triaje': 'entrenador',
  '/firma': 'medico',
  '/atleta': 'atleta',
  '/registro': 'atleta',
  '/comp': 'nutricionista',
  '/plan': 'nutricionista',
  '/rend': 'entrenador',
  '/clin': 'medico',
  '/psi': 'psicologo',
  '/disp': 'medico',
  '/estados': 'medico',
  '/consent': 'atleta',
  '/informe': 'medico',
  '/kernel-demo': 'medico',
};

/**
 * Identificador del enlace de navegacion de cada ruta. Se usa `data-ruta` y no
 * el nombre accesible porque este ultimo cambia cuando la ruta esta bloqueada
 * (lleva candado y texto solo para lector de pantalla), que es justamente uno
 * de los casos que hay que poder visitar.
 */
export const ID_DE_RUTA: Record<string, string> = {
  '/triaje': 'triaje',
  '/firma': 'firma',
  '/atleta': 'atleta',
  '/registro': 'registro',
  '/comp': 'comp',
  '/plan': 'plan',
  '/rend': 'rend',
  '/clin': 'clin',
  '/psi': 'psi',
  '/disp': 'disp',
  '/estados': 'estados',
  '/consent': 'consent',
  '/informe': 'informe',
};

/**
 * Sigue el enlace de navegacion de `ruta` sin recargar la pagina.
 *
 * En movil el menu vive detras del conmutador, asi que se abre primero: es lo
 * que haria una persona, y es la unica forma de que el recorrido de prueba se
 * parezca al real.
 */
export async function navegarPorMenu(page: Page, ruta: string): Promise<void> {
  const id = ID_DE_RUTA[ruta];
  if (id === undefined) throw new Error(`la ruta ${ruta} no tiene entrada en el menú`);
  const enlace = page.locator(`a[data-ruta="${id}"]`).first();
  if (!(await enlace.isVisible())) {
    await page.getByRole('button', { name: /Navegación/ }).first().click();
    await expect(enlace).toBeVisible();
  }
  await enlace.click();
  await page.waitForFunction((r) => window.location.pathname === r, ruta);
}

/**
 * Navega a `ruta` con el rol que la hace visible.
 *
 * El rol activo vive en memoria: una recarga lo devuelve al de por defecto.
 * Por eso se cambia el rol PRIMERO y luego se llega a la ruta navegando por la
 * propia interfaz, sin recargar. Es ademas como llega una persona de verdad.
 */
export async function irA(page: Page, ruta: string, rol?: Rol): Promise<void> {
  const destino = rol ?? ROL_DE_RUTA[ruta] ?? 'medico';
  await page.goto('/triaje');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Rol activo').selectOption(destino);

  const id = ID_DE_RUTA[ruta];
  if (id === undefined) {
    // Rutas sin entrada en el menu (p. ej. el banco del kernel).
    await page.goto(ruta);
  } else if (new URL(page.url()).pathname !== ruta) {
    await navegarPorMenu(page, ruta);
  }

  await page.waitForFunction((r) => window.location.pathname === r, ruta);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('main')).toBeVisible();
}

/** Cero violaciones criticas o serias. Las demas se listan para que consten. */
export async function sinViolacionesSerias(page: Page, contexto: string): Promise<void> {
  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  const graves = resultado.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  const detalle = graves
    .map((v) => `${v.id} (${v.impact}) · ${v.nodes.length} nodo(s) · ${v.help}`)
    .join('\n');

  expect(graves, `${contexto}\n${detalle}`).toHaveLength(0);
}

/**
 * Tabula por el documento y exige que el elemento con foco tenga un indicador
 * visible. Se usa el teclado de verdad: `:focus-visible` solo se activa con
 * foco por teclado, y `getComputedStyle` no acepta pseudoclases.
 */
export async function focoSiempreVisible(page: Page, saltos = 25): Promise<void> {
  const fallos: string[] = [];
  await page.locator('body').click({ position: { x: 2, y: 2 } });
  for (let i = 0; i < saltos; i += 1) {
    await page.keyboard.press('Tab');
    const estado = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (el === null || el === document.body) return null;
      const e = getComputedStyle(el);
      return {
        descripcion: `${el.tagName.toLowerCase()}«${(el.textContent ?? '').trim().slice(0, 24)}»`,
        contorno: parseFloat(e.outlineWidth || '0'),
        estiloContorno: e.outlineStyle,
        sombra: e.boxShadow,
        enfocadoPorTeclado: el.matches(':focus-visible'),
      };
    });
    if (estado === null) continue;
    const conIndicador =
      (estado.contorno >= 1 && estado.estiloContorno !== 'none') ||
      (estado.sombra !== 'none' && estado.sombra !== '');
    if (estado.enfocadoPorTeclado && !conIndicador) fallos.push(estado.descripcion);
  }
  expect(fallos, `elementos enfocables sin indicador de foco: ${fallos.join(', ')}`).toHaveLength(0);
}

/** RF-ATL-005 / RF-REG-007 · objetivo tactil >=44 px en viewport movil. */
export async function objetivosTactiles(page: Page): Promise<void> {
  const pequenos = await page.evaluate(() => {
    const fallos: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('button, a[href], select, [role="tab"]')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      // Un enlace dentro de un parrafo hereda la altura de la linea: se excluye
      // el texto en flujo y se exige el tamano a los controles.
      if (el.tagName === 'A' && el.closest('p') !== null) continue;
      if (r.height < 44 || r.width < 24) {
        fallos.push(`${el.tagName.toLowerCase()} «${(el.textContent ?? '').trim().slice(0, 30)}» ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return fallos;
  });
  expect(pequenos, `controles por debajo de 44 px de alto: ${pequenos.join(' | ')}`).toHaveLength(0);
}

/** El documento no desborda horizontalmente en ningun ancho. */
export async function sinDesbordeHorizontal(page: Page): Promise<void> {
  const desborde = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desborde, 'la página desborda horizontalmente').toBeLessThanOrEqual(1);
}

/** Toda figura lleva su tabla de datos en el DOM, no tras un conmutador. */
export async function todaFiguraLlevaTabla(page: Page): Promise<void> {
  const sinTabla = await page.evaluate(() => {
    const fallos: string[] = [];
    for (const f of document.querySelectorAll('figure')) {
      if (f.querySelector('table') === null) {
        fallos.push((f.querySelector('figcaption')?.textContent ?? 'figura sin pie').slice(0, 60));
      }
    }
    return fallos;
  });
  expect(sinTabla, `figuras sin alternativa tabular: ${sinTabla.join(' | ')}`).toHaveLength(0);
}

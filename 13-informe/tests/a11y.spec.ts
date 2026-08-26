import { test } from '@playwright/test';
import {
  focoSiempreVisible,
  irA,
  objetivosTactiles,
  sinDesbordeHorizontal,
  sinViolacionesSerias,
  todaFiguraLlevaTabla,
} from '../../e2e/apoyo';

/**
 * §10 · Accesibilidad verificada, no declarada. Cero violaciones criticas o
 * serias en Informe exportable (RF-INF-*).
 */

const RUTA = '/informe';

test('Informe exportable · sin violaciones críticas ni serias', async ({ page }) => {
  await irA(page, RUTA);
  await sinViolacionesSerias(page, 'axe en /informe');
});

test('Informe exportable · foco visible en todo control enfocable', async ({ page }) => {
  await irA(page, RUTA);
  await focoSiempreVisible(page);
});

test('Informe exportable · toda figura lleva su tabla de datos', async ({ page }) => {
  await irA(page, RUTA);
  await todaFiguraLlevaTabla(page);
});

test('Informe exportable · sin desborde horizontal', async ({ page }) => {
  await irA(page, RUTA);
  await sinDesbordeHorizontal(page);
});

test('Informe exportable · objetivos táctiles de al menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'el tamaño táctil se verifica en el proyecto móvil');
  await irA(page, RUTA);
  await objetivosTactiles(page);
});

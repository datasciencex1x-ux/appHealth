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
 * serias en Vista integrada (RF-FIR-*).
 */

const RUTA = '/firma';

test('Vista integrada · sin violaciones críticas ni serias', async ({ page }) => {
  await irA(page, RUTA);
  await sinViolacionesSerias(page, 'axe en /firma');
});

test('Vista integrada · foco visible en todo control enfocable', async ({ page }) => {
  await irA(page, RUTA);
  await focoSiempreVisible(page);
});

test('Vista integrada · toda figura lleva su tabla de datos', async ({ page }) => {
  await irA(page, RUTA);
  await todaFiguraLlevaTabla(page);
});

test('Vista integrada · sin desborde horizontal', async ({ page }) => {
  await irA(page, RUTA);
  await sinDesbordeHorizontal(page);
});

test('Vista integrada · objetivos táctiles de al menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'el tamaño táctil se verifica en el proyecto móvil');
  await irA(page, RUTA);
  await objetivosTactiles(page);
});

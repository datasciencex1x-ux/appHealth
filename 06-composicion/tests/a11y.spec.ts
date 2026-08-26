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
 * serias en Composición corporal (RF-COM-*).
 */

const RUTA = '/comp';

test('Composición corporal · sin violaciones críticas ni serias', async ({ page }) => {
  await irA(page, RUTA);
  await sinViolacionesSerias(page, 'axe en /comp');
});

test('Composición corporal · foco visible en todo control enfocable', async ({ page }) => {
  await irA(page, RUTA);
  await focoSiempreVisible(page);
});

test('Composición corporal · toda figura lleva su tabla de datos', async ({ page }) => {
  await irA(page, RUTA);
  await todaFiguraLlevaTabla(page);
});

test('Composición corporal · sin desborde horizontal', async ({ page }) => {
  await irA(page, RUTA);
  await sinDesbordeHorizontal(page);
});

test('Composición corporal · objetivos táctiles de al menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'el tamaño táctil se verifica en el proyecto móvil');
  await irA(page, RUTA);
  await objetivosTactiles(page);
});

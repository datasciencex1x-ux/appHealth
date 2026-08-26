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
 * serias en Banco del kernel (RF-KRN-*).
 */

const RUTA = '/kernel-demo';

test('Banco del kernel · sin violaciones críticas ni serias', async ({ page }) => {
  await irA(page, RUTA);
  await sinViolacionesSerias(page, 'axe en /kernel-demo');
});

test('Banco del kernel · foco visible en todo control enfocable', async ({ page }) => {
  await irA(page, RUTA);
  await focoSiempreVisible(page);
});

test('Banco del kernel · toda figura lleva su tabla de datos', async ({ page }) => {
  await irA(page, RUTA);
  await todaFiguraLlevaTabla(page);
});

test('Banco del kernel · sin desborde horizontal', async ({ page }) => {
  await irA(page, RUTA);
  await sinDesbordeHorizontal(page);
});

test('Banco del kernel · objetivos táctiles de al menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'el tamaño táctil se verifica en el proyecto móvil');
  await irA(page, RUTA);
  await objetivosTactiles(page);
});

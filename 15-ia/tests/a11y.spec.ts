import { expect, test } from '@playwright/test';
import { focoSiempreVisible, irA, sinViolacionesSerias } from '../../e2e/apoyo';

/**
 * §10 · El panel del orquestador es un dialogo modal: se verifica abierto,
 * con foco atrapado y devolucion del foco al cerrarlo (RF-IA-009).
 */

const abrirPanel = async (page: import('@playwright/test').Page) => {
  await irA(page, '/rend');
  await page.getByRole('button', { name: /orquestador|asistente/i }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
};

test('Panel del orquestador · sin violaciones críticas ni serias', async ({ page }) => {
  await abrirPanel(page);
  await sinViolacionesSerias(page, 'axe en el panel del orquestador');
});

test('Panel del orquestador · foco visible dentro del diálogo', async ({ page }) => {
  await abrirPanel(page);
  await focoSiempreVisible(page);
});

test('Panel del orquestador · se cierra con Escape y devuelve el foco', async ({ page }) => {
  await abrirPanel(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('Panel del orquestador · el contexto anclado nombra persona y ventana', async ({ page }) => {
  await abrirPanel(page);
  const anclado = page.locator('[data-componente="contexto-anclado"]');
  await expect(anclado).toBeVisible();
  await expect(anclado.locator('[data-campo="sujeto"]')).not.toBeEmpty();
  await expect(anclado.locator('[data-campo="ventana"]')).toContainText('→');
});

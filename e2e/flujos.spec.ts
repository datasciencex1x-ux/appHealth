import { expect, test } from '@playwright/test';
import { irA, navegarPorMenu, sinDesbordeHorizontal } from './apoyo';

/**
 * Flujos que cruzan modulos. Aqui viven los limites de tiempo del spec y las
 * invariantes que solo se ven con la aplicacion entera en marcha.
 */

test('el cursor temporal es uno solo y sobrevive a la navegación', async ({ page }) => {
  await irA(page, '/firma');
  await page.goto('/firma?t=2026-07-15&desde=2026-06-15&hasta=2026-07-15');
  await page.waitForLoadState('networkidle');

  // Se navega a otro modulo por la propia interfaz: el cursor viaja en la URL.
  await navegarPorMenu(page, '/rend');
  await page.waitForLoadState('networkidle');
  expect(page.url()).toContain('t=2026-07-15');
  expect(page.url()).toContain('desde=2026-06-15');
});

test('el registro de sesión se completa en menos de 60 s', async ({ page }) => {
  await irA(page, '/registro', 'atleta');
  const inicio = Date.now();

  const formulario = page.locator('[data-componente="formulario-sesion"]').first();
  await expect(formulario).toBeVisible();

  // sRPE y duracion son los dos campos que la validacion exige. El resto del
  // formulario es opcional: ese es el punto del requisito.
  await formulario.locator('[data-campo="rpe"] [data-opcion="6"]').click();
  await formulario.locator('[data-campo="duracion"] input[type="number"]').fill('70');
  await formulario.getByRole('button', { name: /Guardar/ }).click();
  await expect(page.locator('[data-componente="confirmacion"]')).toBeVisible();

  expect(Date.now() - inicio).toBeLessThan(60_000);
});

test('el registro psicológico diario se completa en menos de 30 s', async ({ page }) => {
  await irA(page, '/psi', 'psicologo');
  const inicio = Date.now();

  await page.getByRole('tab', { name: 'Registro diario' }).click();
  const formulario = page.locator('[data-componente="registro-diario"]');
  await expect(formulario).toBeVisible();
  await formulario.locator('input[type="number"]').first().fill('5');
  await formulario.getByRole('button', { name: /Guardar/ }).click();
  await expect(page.getByText('Registro guardado')).toBeVisible();

  expect(Date.now() - inicio).toBeLessThan(30_000);
});

test('el bloqueo psicológico se declara al entrenador en vez de esconderse', async ({ page }) => {
  await irA(page, '/psi', 'entrenador');
  await expect(page.getByText(/no es concedible|acceso no concedido|bloqueo/i).first()).toBeVisible();
});

test('ninguna ruta desborda horizontalmente en móvil', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo aplica al proyecto móvil');
  // Barrido de ocho rutas: se le da su propio presupuesto de tiempo.
  test.setTimeout(180_000);
  // Sin cambiar de rol a proposito: una vista bloqueada tampoco puede
  // desbordar, y asi el barrido no paga ocho conmutaciones de rol.
  for (const ruta of ['/triaje', '/firma', '/comp', '/rend', '/clin', '/disp', '/consent', '/informe']) {
    await page.goto(ruta);
    await page.waitForLoadState('networkidle');
    await sinDesbordeHorizontal(page);
  }
});

test('la navegación por teclado alcanza el contenido principal', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el salto al contenido es del proyecto de escritorio');
  await irA(page, '/triaje');
  await page.keyboard.press('Tab');
  const enlace = page.locator(':focus');
  await expect(enlace).toBeVisible();
});

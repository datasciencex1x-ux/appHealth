import { defineConfig, devices } from '@playwright/test';

/**
 * El contenedor trae Chromium preinstalado; se usa ese binario en vez de
 * descargar otro. Si la variable no esta, Playwright resuelve por su cuenta.
 */
const EJECUTABLE = process.env.PLAYWRIGHT_CHROMIUM ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

export default defineConfig({
  // Cada modulo guarda su propio `tests/a11y.spec.ts`, como pide el §11 del
  // spec. `e2e/` guarda los flujos que cruzan modulos.
  testDir: '.',
  testMatch: ['*/tests/*.spec.ts', 'e2e/*.spec.ts'],
  testIgnore: ['node_modules/**', 'dist/**'],
  timeout: 60_000,
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    // Objetivos tactiles >=44px se verifican en viewport movil real (RF-ATL-005, RF-REG-007)
  },
  projects: [
    {
      name: 'escritorio',
      use: { ...devices['Desktop Chrome'], launchOptions: { executablePath: EJECUTABLE } },
    },
    {
      name: 'movil',
      use: { ...devices['Pixel 7'], launchOptions: { executablePath: EJECUTABLE } },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});

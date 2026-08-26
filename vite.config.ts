import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Superficie publica de cada modulo. Ningun modulo importa por ruta relativa a otro. */
export const alias = {
  // Mas especifico primero: la demo del kernel no forma parte de su superficie.
  '@ah/kernel/demo': r('./00-kernel/src/demo/KernelDemo.tsx'),
  '@ah/kernel': r('./00-kernel/src/index.ts'),
  '@ah/shell': r('./01-shell/src/index.ts'),
  '@ah/triaje': r('./02-triaje/src/index.ts'),
  '@ah/firma': r('./03-firma/src/index.ts'),
  '@ah/atleta': r('./04-atleta/src/index.ts'),
  '@ah/registro': r('./05-registro/src/index.ts'),
  '@ah/composicion': r('./06-composicion/src/index.ts'),
  '@ah/plan': r('./07-plan-nutricional/src/index.ts'),
  '@ah/rendimiento': r('./08-rendimiento/src/index.ts'),
  '@ah/clinica': r('./09-clinica/src/index.ts'),
  '@ah/psicologia': r('./10-psicologia/src/index.ts'),
  '@ah/dispositivos': r('./11-dispositivos/src/index.ts'),
  '@ah/consentimiento': r('./12-consentimiento/src/index.ts'),
  '@ah/informe': r('./13-informe/src/index.ts'),
  '@ah/estados': r('./14-estados/src/index.ts'),
  '@ah/ia': r('./15-ia/src/index.ts'),
};

export default defineConfig({
  plugins: [react()],
  resolve: { alias },
  server: { port: 5173, host: true },
  preview: { port: 4173, host: true },
  build: { outDir: 'dist', sourcemap: true },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./app/test-setup.ts'],
    include: ['**/tests/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'dist', 'e2e', '**/node_modules/**'],
    css: true,
    typecheck: {
      enabled: true,
      include: ['**/tests/**/*.test-d.ts'],
      tsconfig: './tsconfig.json',
    },
  },
});

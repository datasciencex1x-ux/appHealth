#!/usr/bin/env node
/**
 * Verificacion de invariantes acotada a este modulo.
 * Delega en el verificador canonico de la raiz (RF-KRN-018) para que exista
 * UNA sola implementacion de las reglas y no dieciseis copias divergentes.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const canonico = fileURLToPath(new URL('../../scripts/verifica-invariantes.mjs', import.meta.url));
const r = spawnSync(process.execPath, [canonico, '--modulo', '07-plan-nutricional', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(r.status ?? 1);

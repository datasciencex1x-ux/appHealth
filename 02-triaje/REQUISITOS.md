# Requisitos · 02-triaje — Triaje del grupo

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**11 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-TRI-001` | Tabla del grupo ordenada por necesidad de atención, con el criterio de orden declarado y conmutable. | `02-triaje/src/componentes/Triaje.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-002` | Columna por dominio (C·R·K·P) con glifo de dominio + glifo semántico. Nunca solo color. | `02-triaje/src/componentes/Triaje.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-003` | La columna P muestra exclusivamente el derivado consentido verde·ambar·rojo. Es imposible por tipos renderizar aquí una puntuación. | `02-triaje/src/componentes/Triaje.tsx`<br>`02-triaje/src/criterio.ts` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-004` | Celdas sin medición reciente: caducado con antigüedad en la propia celda. Celdas sin dato: no_medido tramado. | `02-triaje/src/componentes/Triaje.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-005` | Semáforo de disponibilidad por atleta con el porqué a un clic: lista de señales que lo determinan, cada una con chip navegable. | `01-shell/src/componentes/CabeceraSujeto.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-006` | Filtros por categoría, posición, alerta activa y antigüedad del dato; conteo de la selección siempre visible. | `02-triaje/src/componentes/Triaje.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-007` | Fila de atleta con salvaguardaActiva marcada y sin ninguna cifra de composición corporal visible en la tabla. | `02-triaje/src/componentes/Triaje.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-008` | Densidad alta real: fila compacta legible, retícula mínima, sin cebra decorativa. | `02-triaje/src/componentes/Triaje.module.css` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-009` | Selección de atleta lleva a firma conservando el cursor temporal. | `02-triaje/src/componentes/Triaje.tsx` | `00-kernel/tests/estado-global.test.ts`<br>`02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-010` | Alternativa tabular ya es la vista nativa; añade exportación CSV con procedencia y método por columna. | `02-triaje/src/componentes/Triaje.tsx` | `02-triaje/tests/triaje.test.tsx` |
| `RF-TRI-011` | Estado parcial del grupo: nombra cuántos atletas y qué dominios faltan, no promedia el grupo sobre los presentes sin declararlo. | `02-triaje/src/componentes/Triaje.tsx`<br>`02-triaje/src/criterio.ts` | `02-triaje/tests/triaje.test.tsx` |

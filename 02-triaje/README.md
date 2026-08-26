# 02-triaje · Triaje del grupo

Tabla del grupo ordenada por necesidad de atención, con el criterio de orden
declarado y conmutable, una columna por dominio y filtros con conteo visible.

**Ruta:** `/triaje`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 02-triaje          # unitarios y de integración
npm run test:e2e -- 02-triaje      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### La columna psicológica no puede contener un número

`CeldaPsicologica` es un union de `derivado | no_medido | sin_permiso`: no hay variante que lleve una puntuación. El bloqueo no depende de acordarse de comprobarlo.

### El orden es necesidad de atención, no mérito

no hay ranking motivacional, y la puntuación de orden nunca se muestra sin su desglose completo.

## Qué queda fuera

- no muestra el detalle de ningún dominio: enlaza a él con la fecha ya fijada

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

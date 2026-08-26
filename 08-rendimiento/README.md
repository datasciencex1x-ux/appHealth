# 08-rendimiento · Rendimiento y carga

Carga externa e interna, prescrito frente a ejecutado, testing con protocolo
declarado, asimetrías, ACWR y métricas compuestas.

**Ruta:** `/rend`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 08-rendimiento          # unitarios y de integración
npm run test:e2e -- 08-rendimiento      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### El ACWR lleva sus cuatro limitaciones pegadas

y la etiqueta literal «no es un umbral de lesión». Sin cobertura suficiente de la ventana crónica, no se emite valor.

### Una asimetría por debajo del error del test no es una asimetría

`evaluarAsimetria` devuelve `por_debajo_del_error` en vez de un porcentaje que invita a actuar.

## Qué queda fuera

- no predice lesiones, y lo dice donde podría parecer que lo hace

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

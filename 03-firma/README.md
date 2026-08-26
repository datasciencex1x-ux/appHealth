# 03-firma · Vista integrada

Cuatro planchas apiladas sobre un mismo eje temporal, alineadas al píxel, con
vínculos de evidencia conmutables entre dominios y exportación conjunta.

**Ruta:** `/firma`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 03-firma          # unitarios y de integración
npm run test:e2e -- 03-firma      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### La alineación es estructural, no visual

las cuatro planchas comparten `dominioX` y el mismo margen izquierdo, y el test lo comprueba leyendo `data-dominio-x` y `data-margen-izquierda`. No se alinean «a ojo».

### Los vínculos van detrás del contenido

la capa de vínculos vive en `z-index: 0`; si fuera por encima, taparía los encabezados que explican qué se está mirando.

## Qué queda fuera

- no permite editar datos: es una vista de lectura y de navegación

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

# 04-atleta · Inicio del atleta

Lo que a la persona le toca hoy: sesión, comidas marcables, hidratación y
acceso al registro en un toque.

**Ruta:** `/atleta`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 04-atleta          # unitarios y de integración
npm run test:e2e -- 04-atleta      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Sin rachas, sin insignias, sin felicitaciones

sentirse bien no se premia. Un registro diario no es una racha que romper.

## Qué queda fuera

- no muestra métricas comparativas ni posición relativa dentro del grupo

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

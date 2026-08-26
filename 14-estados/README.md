# 14-estados · Estados del dato

Pantalla de referencia del sistema: los diez estados, cada uno con ejemplo
renderizado real en tres contextos, y el componente del kernel que lo implementa.

**Ruta:** `/estados`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 14-estados          # unitarios y de integración
npm run test:e2e -- 14-estados      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Es el contrato vivo del kernel

si un estado cambia de comportamiento, esta pantalla lo enseña antes que ninguna otra.

## Qué queda fuera

- no consulta datos de ninguna persona concreta: es el banco de pruebas del contrato

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

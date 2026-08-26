# 06-composicion · Composición corporal

Antropometría ISAK, bioimpedancia y DXA como tres series separadas, con
fraccionamiento, somatocarta y BIVA.

**Ruta:** `/comp`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 06-composicion          # unitarios y de integración
npm run test:e2e -- 06-composicion      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Tres métodos, tres series

DXA, bioimpedancia y antropometría no comparten serie. `construirSerie` lanza si se intentan mezclar.

### El derivado que no se puede calcular lo dice

`ResultadoDerivado` es `{tipo:'calculado'} | {tipo:'faltan_entradas'}`: nunca se completa una medida ausente para poder mostrar un número.

## Qué queda fuera

- no fija objetivos de peso ni de grasa: eso es del bloque 07, y la salvaguarda los oculta

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

# 11-dispositivos · Dispositivos e instrumentos

Mapeo explícito de cada canal a una variable del expediente, estado de
calibración, resolución de conflictos entre fuentes y cola sin conexión.

**Ruta:** `/disp`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 11-dispositivos          # unitarios y de integración
npm run test:e2e -- 11-dispositivos      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Un canal sin mapeo declarado no entra

no se descarta: queda retenido hasta que alguien declare a qué variable corresponde y con qué método.

### Los conflictos no se promedian

tres salidas posibles, y ninguna inventa un valor que ningún instrumento midió.

### El sitio de medición forma parte del método

dos sitios NIRS distintos son dos series distintas, aunque los mida el mismo aparato.

## Qué queda fuera

- no transforma datos más allá del factor de conversión declarado en el mapeo

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

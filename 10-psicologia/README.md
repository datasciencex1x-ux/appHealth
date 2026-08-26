# 10-psicologia · Psicología y salud mental

Cribado con instrumentos validados, registro diario, habilidades,
intervención y contexto de carrera, tras el cortafuegos de confidencialidad.

**Ruta:** `/psi`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 10-psicologia          # unitarios y de integración
npm run test:e2e -- 10-psicologia      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### La vía de riesgo va antes que cualquier cifra

si el cribado la activa, la pantalla no muestra ni una puntuación hasta que una persona la resuelva, con nota escrita.

### El único derivado que sale del dominio es un semáforo de tres niveles

y solo mientras el titular lo consienta. Detrás del chip no hay nada que abrir.

### Las puntuaciones crudas llevan tipo nominal

`PuntuacionCruda` no es un `number` cualquiera: no puede salir del dominio por accidente.

## Qué queda fuera

- no hace terapia, no interpreta clínicamente y no gestiona una situación de riesgo

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

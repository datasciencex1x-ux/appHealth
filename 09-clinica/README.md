# 09-clinica · Valoración clínica

Reconocimiento preparticipativo, analítica con rangos y su fuente, lesiones
codificadas, retorno al juego por fases, farmacia y salud femenina.

**Ruta:** `/clin`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 09-clinica          # unitarios y de integración
npm run test:e2e -- 09-clinica      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Un rango de referencia sin fuente no es un rango

`RangoReferencia.fuente` es obligatoria; donde no la hay, dice `PENDIENTE_VERIFICAR` y sale en la lista de pendientes.

### Población deportiva se marca como tal

un valor fuera del rango general puede ser esperable en deportista, y eso se declara junto al valor.

## Qué queda fuera

- ninguna función automática emite el dictamen de aptitud, diagnostica ni prescribe

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

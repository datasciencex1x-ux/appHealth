# 07-plan-nutricional · Plan nutricional

Requerimiento con su incertidumbre propagada, distribución de macros contra
la carga real, plan semanal, catálogo de alimentos, hidratación y adherencia.

**Ruta:** `/plan`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 07-plan-nutricional          # unitarios y de integración
npm run test:e2e -- 07-plan-nutricional      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Sin masa libre de grasa medida no hay requerimiento

`calcularRequerimiento` devuelve `{tipo:'sin_ffm_medida'}` en vez de estimarla. Una estimación sobre una estimación no es un requerimiento.

### La salvaguarda oculta objetivos de verdad

no basta con avisar: los objetivos numéricos de peso, grasa e ingesta desaparecen de la interfaz mientras esté activa.

### El nivel AIS tiene forma y posición propias

A/B/C/D no se distinguen solo por color.

## Qué queda fuera

- no prescribe: propone y deja el reparto a la vista con sus supuestos

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

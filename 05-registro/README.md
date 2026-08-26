# 05-registro · Registro rápido

Formulario de sesión y formulario de estado diario, ambos pensados para
completarse de pie y con una mano.

**Ruta:** `/registro`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 05-registro          # unitarios y de integración
npm run test:e2e -- 05-registro      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### La ausencia declarada es opción de primera clase

no hay que dejar el formulario en blanco para decir que no hubo carga: se declara, con su motivo, y así queda.

### La cola sin conexión conserva la hora original

un registro tomado a las 07:12 y sincronizado a las 19:40 sigue siendo un dato de las 07:12.

## Qué queda fuera

- no interpreta lo registrado: eso vive en los módulos de dominio

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

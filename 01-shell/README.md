# 01-shell · Shell y navegación

El contenedor persistente: navegación por las trece rutas, cursor temporal
único, cabecera de sujeto, bandas permanentes y el hueco donde el bloque 15
inyecta el panel del orquestador.

**Ruta:** `cualquiera (es el marco)`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 01-shell          # unitarios y de integración
npm run test:e2e -- 01-shell      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### El cursor temporal no se duplica

la shell lo lee del kernel y lo escribe en el kernel. Vive además en la URL (`?t=`, `?desde=`, `?hasta=`), de modo que un enlace compartido lleva la misma ventana.

### El registro de rutas es la única fuente de la navegación

ni la shell ni ningún módulo declaran rutas por su cuenta.

## Qué queda fuera

- no contiene lógica de dominio ni fixtures propias
- no decide permisos: los lee del kernel

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

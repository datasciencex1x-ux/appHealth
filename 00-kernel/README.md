# 00-kernel · Kernel

El sustrato del que hereda todo lo demás: el contrato de tipos, los diez
estados del dato, los componentes que representan un valor medido, el sistema
de figuras SVG propias y los repositorios con fixtures de semilla fija.

**Ruta:** `—`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 00-kernel          # unitarios y de integración
npm run test:e2e -- 00-kernel      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### El cortafuegos psicológico es de tipos, no de tiempo de ejecución

`NivelPermitido<D, R>` y el union distribuido `PermisoRegistrado` hacen que `{dominio:'P', rol:'entrenador', nivel:'crudo'}` no sea representable. `tests/tipos.test-d.ts` lo prueba con `@ts-expect-error`: si alguien lo hiciera posible, el test dejaría de compilar y fallaría.

### `PuntoSerie.interpolado` es del tipo literal `false`

no hay forma de escribir un punto interpolado. El hueco se dibuja como hueco porque el modelo no admite otra cosa.

### `valorDe()` lanza sobre un hueco

así ningún módulo necesita escribir `?? 0`, que es la forma habitual de convertir una ausencia en un cero.

### `NoVacio<T>` en `Afirmacion`

una afirmación sin chips de evidencia ni supuestos no compila. Sin fuente visible, no hay afirmación.

## Qué queda fuera

- no contiene ninguna pantalla de dominio: solo el banco de pruebas `/kernel-demo`
- no conoce las rutas de la aplicación; las declara el bloque 01

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

# 12-consentimiento · Consentimiento

Matriz dominio × rol operada por el titular, con explicación por celda,
revocación en un clic, auditoría visible, minimización y derechos.

**Ruta:** `/consent`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 12-consentimiento          # unitarios y de integración
npm run test:e2e -- 12-consentimiento      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### El bloqueo estructural tiene patrón propio

no se dibuja como una opción desactivada, porque no lo es: la combinación no existe en el modelo de datos.

### Cada celda enseña un ejemplo renderizado

«qué verá exactamente esta persona» no se explica con palabras abstractas, se enseña.

## Qué queda fuera

- no elimina el contenido de un dominio: eso se ejerce donde vive el dato

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

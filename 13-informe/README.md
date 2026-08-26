# 13-informe · Informe exportable

Compositor por destinatario, filtro de permisos que declara lo ausente,
figuras a 600 ppp con tabla anexa y pie permanente.

**Ruta:** `/informe`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 13-informe          # unitarios y de integración
npm run test:e2e -- 13-informe      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Un dominio sin consentimiento se declara dentro del informe

omitirlo en silencio haría creer al lector que allí no hay nada, que es peor que el bloqueo.

### Las fuentes no trazables quedan fuera por construcción

`admisibles()` no ofrece una opción de «incluir de todos modos».

### `aValorInforme` lanza si falta procedencia

preferimos romper la exportación a emitir un número sin origen.

## Qué queda fuera

- no genera contenido: el texto de IA llega del bloque 15 y necesita validación humana

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

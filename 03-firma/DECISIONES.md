# Decisiones · 03-firma

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Agregación semanal de las series

El spec pide un eje común pero no la granularidad. Se añadió `agrupacion: 'semana'` a `construirSerie`, que agrupa por inicio de semana ISO. Sin ello, las medidas que caen en martes no coincidían con una rejilla anclada en lunes y la serie salía entera vacía.

*Dónde:* `00-kernel/src/dominio/series.ts`

## 2. Los vínculos de evidencia van por debajo

Se resolvió con `z-index`: la capa de vínculos en 0 y las planchas en 1. Dibujados por encima, tapaban los encabezados que dan sentido a la figura.

*Dónde:* `03-firma/src/componentes/Plancha.module.css`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

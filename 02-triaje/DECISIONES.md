# Decisiones · 02-triaje

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Qué variable representa a cada dominio en la tabla

El spec pide una columna por dominio sin fijar la variable. Se eligieron las que tienen criterio declarado y no requieren interpretación: C → disponibilidad energética, R → RMSSD clasificado contra la banda individual de la propia persona, K → ferritina. Con cualquier otra elección, media tabla quedaba en `insuficiente` sin que eso dijera nada útil.

*Dónde:* `02-triaje/src/criterio.ts`

## 2. El orden no es una puntuación de mérito

«Necesidad de atención» se calcula sumando aportaciones declaradas, y la cifra nunca se muestra sin su desglose. Es explícitamente lo contrario de un ranking.

*Dónde:* `02-triaje/src/criterio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

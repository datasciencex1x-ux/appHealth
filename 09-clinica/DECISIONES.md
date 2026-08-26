# Decisiones · 09-clinica

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Criterios de ECG y de codificación de lesiones

El spec nombra «criterios internacionales» y «OSTRC-H2 / consenso COI» sin citar edición. No se inventó ninguna: la fuente dice `PENDIENTE_VERIFICAR` con la nota de confirmar la edición vigente.

*Dónde:* `09-clinica/src/datos.ts`

## 2. Rangos de referencia de población deportiva

Se marcan como tales y llevan su fuente. Un valor fuera del rango general puede ser esperable en deportista, y la interfaz lo distingue de un valor alterado en vez de pintarlo en rojo.

*Dónde:* `09-clinica/src/componentes/ValorLaboratorio.tsx`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

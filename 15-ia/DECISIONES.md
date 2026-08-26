# Decisiones · 15-ia

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Las guardas se aplican a la salida, no al prompt

El §RF-IA-005 pide restricciones y no instrucciones. `evaluarSalida()` inspecciona el texto antes de renderizarlo y, si lo bloquea, la interfaz explica qué límite se cruzó y por qué existe. Un bloqueo explicado enseña; uno silencioso solo frustra.

*Dónde:* `15-ia/src/dominio.ts`, `15-ia/src/componentes/PanelIA.tsx`

## 2. La hipótesis canónica lleva intervalo

El ejemplo del spec menciona una disponibilidad energética «estimada». `evaluarIntervalo()` exige intervalo y calibración a toda afirmación con lenguaje probabilístico, así que la hipótesis viaja con su rango y su identificador de calibración. Sin eso, la propia guarda la habría rechazado.

*Dónde:* `15-ia/src/dominio.ts`

## 3. Umbral de tres mediciones para hablar de tendencia

Con menos, la respuesta es «los datos no bastan» y se enumera cuántas faltan. El número es un supuesto del producto, no una regla estadística; está en una constante con nombre para poder discutirlo.

*Dónde:* `15-ia/src/dominio.ts`

## 4. Las calibraciones son de datos sintéticos

El panel de rendimiento del modelo lo dice en sus limitaciones y su fuente es `PENDIENTE_VERIFICAR`: no existe validación externa de este tipo de afirmación, y presentarla como si la hubiera sería el error que el panel pretende evitar.

*Dónde:* `15-ia/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

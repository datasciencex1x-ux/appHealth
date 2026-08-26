# Decisiones · 11-dispositivos

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. El bloqueo por calibración gana al «sin mapear»

Si el instrumento tiene la calibración vencida, el canal sale bloqueado aunque además le falte el mapeo. El orden importa: lo que hay que arreglar primero es el instrumento.

*Dónde:* `11-dispositivos/src/dominio.ts`

## 2. Los agregadores no se pueden rescatar con un mapeo

`estadoDeCanal` devuelve `no_trazable` para Apple Health y Google Fit incluso con el canal mapeado. Declarar la variable no añade el protocolo que nunca hubo.

*Dónde:* `11-dispositivos/src/dominio.ts`

## 3. Tres salidas de conflicto, y ninguna promedia

`SALIDAS_CONFLICTO` tiene exactamente tres entradas y un test comprueba que su texto no contiene «promedi» ni «media». Promediar dos instrumentos inventa un valor que ninguno midió.

*Dónde:* `11-dispositivos/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

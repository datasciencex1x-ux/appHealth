# Decisiones · 08-rendimiento

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. El ACWR no se emite sin cobertura suficiente

Por debajo del 60 % de días con dato en la ventana crónica, el cociente sale de una media que no representa nada. Se devuelve «sin valor» con el motivo.

*Dónde:* `08-rendimiento/src/dominio.ts`

## 2. Ecuaciones de 1RM con su error declarado

Epley y Brzycki llevan el porcentaje de error de su estimación. Donde no hay fuente verificada para ese error, dice `PENDIENTE_VERIFICAR`.

*Dónde:* `08-rendimiento/src/dominio.ts`

## 3. Asimetría por debajo del error del test

No se muestra el porcentaje: se dice `por_debajo_del_error`. Un 4 % de asimetría con un error de test del 6 % invita a intervenir sobre ruido.

*Dónde:* `08-rendimiento/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

# Decisiones · 00-kernel

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. `EstadoDato` no incluye «completo», pero las regiones de datos lo necesitan

El §3 enumera diez estados y ninguno describe «hay datos y están bien». Se añadió `EstadoDatoResuelto = EstadoDato | 'completo'` **solo como tipo de salida** de `useSerie`/`useMediciones`. Los diez estados del spec siguen siendo los diez; `completo` es la ausencia de todos ellos, y existe para que un módulo no tenga que inventarse un undécimo.

*Dónde:* `00-kernel/src/hooks/useDatos.ts`

## 2. Dónde se resuelven los diez estados

En un solo sitio: `useSerie` y `useMediciones`. Si cada módulo los resolviera por su cuenta, acabarían discrepando. La regla R09 del verificador comprueba que ningún módulo de datos se salte esa resolución.

*Dónde:* `00-kernel/src/hooks/useDatos.ts`, `scripts/verifica-invariantes.mjs`

## 3. El bloqueo psicológico se hace con tipos, no con comprobaciones

El §4 pide que la combinación «psicología cruda para entrenador» sea imposible. Una comprobación en tiempo de ejecución se puede olvidar en una rama nueva. `PermisoRegistrado` se construye como union distribuido para que la combinación no sea representable **ni siquiera dentro de un array**. La guarda de tiempo de ejecución se mantiene, pero es la segunda línea.

*Dónde:* `00-kernel/src/tipos.ts`, `00-kernel/tests/tipos.test-d.ts`

## 4. `num()` con enteros

El formateo por magnitud daba «46,0» para un entero. Se decidió que un valor entero se imprime sin decimales cuando no se pide una precisión concreta: los decimales falsos sugieren una resolución que la medida no tiene.

*Dónde:* `00-kernel/src/dominio/formato.ts`

## 5. Marcas de Y calculadas sobre el dominio real

`.nice()` de d3 extiende el dominio y dibujaba marcas por encima del área de trazado. Se filtran las marcas al dominio declarado: una escala declarada que luego se amplía sola deja de ser declarada.

*Dónde:* `00-kernel/src/componentes/grafico/escalas.ts`

## 6. Valores sin rango de referencia

Marcarlos `insuficiente` era engañoso: el dato puede ser perfecto y ser el rango el que falta. Se añadió `sinReferencia`, que no pinta glifo semántico y anota «sin rango de referencia declarado». Solo aplica a valores realmente medidos, para que `no_medido` siga ganando.

*Dónde:* `00-kernel/src/componentes/ValorMedido.tsx`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

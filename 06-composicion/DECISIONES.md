# Decisiones · 06-composicion

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Coordenadas de la somatocarta

`x = ecto − endo`, `y = 2·meso − (endo + ecto)`. Es la convención de Heath-Carter; queda escrita aquí porque el spec no la fija y cualquier otra haría irreconocible la figura.

*Dónde:* `06-composicion/src/dominio.ts`

## 2. Elipses de referencia BIVA

Se usan poblaciones declaradas con su origen. Donde no hay fuente verificada, el texto dice `PENDIENTE_VERIFICAR` y aparece en `npm run pendientes`.

*Dónde:* `06-composicion/src/dominio.ts`

## 3. Kerr-Ross exige 25 medidas y Poortmans 7

Si falta una sola, no se calcula: `{tipo:'faltan_entradas'}` con la lista de las que faltan. Completar una medida ausente para poder mostrar un número es exactamente lo que el §2 prohíbe.

*Dónde:* `06-composicion/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

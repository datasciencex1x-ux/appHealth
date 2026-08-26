# Decisiones · 07-plan-nutricional

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Sin masa libre de grasa medida no hay requerimiento

El spec pide calcularlo sobre FFM. Cuando no hay FFM medida, se devuelve `{tipo:'sin_ffm_medida'}` en vez de estimarla a partir del peso: una estimación sobre una estimación no es un requerimiento, es un número.

*Dónde:* `07-plan-nutricional/src/dominio.ts`

## 2. Cuando el reparto de macros es imposible

Con proteína constante y CHO por tramo de carga, el resto para grasa puede quedar por debajo del mínimo fisiológico. El reparto devuelve `{imposible}` con el motivo, en vez de recortar la proteína en silencio.

*Dónde:* `07-plan-nutricional/src/dominio.ts`

## 3. La salvaguarda oculta, no avisa

La primera versión mostraba un aviso y seguía enseñando los objetivos. Eso incumplía la promesa del §5. Ahora los objetivos numéricos desaparecen de la interfaz mientras la salvaguarda esté activa.

*Dónde:* `07-plan-nutricional/src/componentes/PaginaPlan.tsx`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

# Decisiones · 12-consentimiento

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. La matriz solo la opera el titular

Un rol profesional ve el estado y puede solicitar acceso; los controles de nivel salen deshabilitados. El spec dice «operada por el titular» y aquí eso incluye que nadie más pueda tocarla, ni siquiera «en su nombre».

*Dónde:* `12-consentimiento/src/componentes/Consentimiento.tsx`

## 2. Titularidad de menores

El spec pide contemplarla sin fijar los tramos. Se resolvió: menos de 14 años, la ejerce el representante legal; de 14 a 17, de forma compartida y con asentimiento adicional de la persona menor para el dominio psicológico; desde los 18, propia. Los tramos son un supuesto, no una cita normativa.

*Dónde:* `12-consentimiento/src/dominio.ts`

## 3. Vigencia del consentimiento psicológico

Seis meses frente a doce del resto. Es una decisión del producto: el dominio más sensible se renueva más a menudo.

*Dónde:* `12-consentimiento/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

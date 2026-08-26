# Decisiones · 05-registro

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Duración en pasos de cinco minutos

El campo declara `step=5`. Es una decisión de precisión declarada: nadie recuerda una sesión con precisión de minuto, y fingir esa resolución contamina después todos los derivados de carga.

*Dónde:* `05-registro/src/dominio.ts`

## 2. Un campo de formulario vacío no es un hueco de dato

El verificador marca `valor ?? ''` como sustitución de un hueco. En un control controlado de React, la cadena vacía **es** «aún sin escribir», no la representación de una ausencia medida. Se declaró la exención con `invariante-ok:` en vez de relajar la regla.

*Dónde:* `05-registro/src/componentes/Registro.tsx`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

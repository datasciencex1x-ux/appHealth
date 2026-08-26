# Decisiones · 04-atleta

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Qué se le enseña y qué no

La vista del atleta no incluye comparación con el grupo ni posición relativa. El spec lo pide como anti-requisito y aquí se toma en serio: no hay una sección «cómo vas respecto a…» ni siquiera plegada.

*Dónde:* `04-atleta/src/componentes/Atleta.tsx`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

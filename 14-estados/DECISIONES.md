# Decisiones · 14-estados

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Los ejemplos son reales, no capturas

Cada ficha renderiza el componente del kernel de verdad. Si un estado cambia de comportamiento, esta pantalla se rompe o cambia con él; una captura no.

*Dónde:* `14-estados/src/componentes/Estados.tsx`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

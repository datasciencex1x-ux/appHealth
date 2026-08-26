# Decisiones · 01-shell

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. El rol activo vive en memoria y no en la URL

Es un conmutador de demostración, no autenticación. Se dejó fuera de la URL a propósito para que un enlace compartido no parezca conceder un rol. Los tests de accesibilidad cambian el rol y navegan por la interfaz, sin recargar.

*Dónde:* `01-shell/src/componentes/Controles.tsx`, `e2e/apoyo.ts`

## 2. Enrutador propio

El spec fija la pila y no incluye router. Se escribió uno mínimo sobre `history` que **siempre** preserva `?t=`, `?desde=` y `?hasta=`: el cursor temporal es global, y perderlo al navegar sería perder el contexto de lectura.

*Dónde:* `00-kernel/src/hooks/useRuta.ts`

## 3. Navegación móvil con velo

Sin él, el menú abierto dejaba la página desplazable por detrás y el foco se escapaba. El velo cierra al tocar fuera y evita el desbordamiento horizontal.

*Dónde:* `01-shell/src/componentes/Shell.module.css`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

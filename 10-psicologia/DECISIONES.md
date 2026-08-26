# Decisiones · 10-psicologia

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. La vía de riesgo la cierra una persona

El cierre exige una nota humana de al menos diez caracteres. No hay cierre automático ni por caducidad. Además se consulta la vía **registrada** y no la detección, para que un cribado ya atendido no vuelva a bloquear la pantalla.

*Dónde:* `10-psicologia/src/componentes/ViaDeRiesgo.tsx`

## 2. El derivado se calcula dentro del dominio

`repositorioPsicologia.derivado()` computa el semáforo en el repositorio, de modo que un rol sin acceso al crudo nunca recibe el crudo para derivarlo por su cuenta.

*Dónde:* `10-psicologia/src/datos.ts`

## 3. Léxico prohibido

Se comprueba el tono con expresiones regulares, incluidos los rangos de emoji. Es una guarda tosca y deliberadamente estricta: en este dominio prefiero un falso positivo a una felicitación por «buen ánimo».

*Dónde:* `10-psicologia/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

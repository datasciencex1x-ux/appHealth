# Decisiones · 13-informe

Supuestos tomados, ambigüedades del spec y cómo se resolvieron. Lo que aquí no
esté declarado, no se decidió en silencio: se implementó como dice el spec.

## 1. Rol con el que se evalúa el permiso de cada plantilla

El informe se compone para un destinatario, no para quien lo genera. Federación se evalúa como `admin`, médico externo como `medico` y el propio titular como `atleta`. Sin esto, un médico podría exportar a la federación más de lo que la federación puede ver.

*Dónde:* `13-informe/src/componentes/Informe.tsx`

## 2. La figura del informe elige un método y lo nombra

La masa libre de grasa existe por DXA, por bioimpedancia y por antropometría. La figura toma el método con más mediciones en la ventana y lo declara en el título y en los supuestos, en vez de mezclarlos.

*Dónde:* `13-informe/src/componentes/Informe.tsx`

## 3. `aValorInforme` lanza en vez de degradar

Si falta unidad, instrumento, autor o fecha, se lanza `ProcedenciaIncompletaError`. Un informe con un número sin origen es peor que un informe que no sale.

*Dónde:* `13-informe/src/dominio.ts`

---

## Fuentes pendientes de verificar

El spec prohíbe inventar referencias. Donde un umbral necesita fuente y no la tenemos, el código escribe `PENDIENTE_VERIFICAR`.

```bash
npm run pendientes        # lista todas, con fichero y línea
```

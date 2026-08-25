# Requisitos · 08-rendimiento — Rendimiento y carga

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**12 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-REN-001` | Carga externa (GPS/LPS: distancia, alta velocidad, aceleraciones, carga mecánica) e interna (sRPE, TRIMP, FC), con instrumento y frecuencia de muestreo declarados. | `08-rendimiento/src/componentes/Rendimiento.tsx` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-002` | Planificación en microciclo, mesociclo y temporada, con prescrito / ejecutado / desviación distinguidos visualmente en todas las vistas (no solo por color: posición y forma). | `00-kernel/src/componentes/grafico/primitivas.tsx`<br>`08-rendimiento/src/componentes/Rendimiento.tsx`<br>`08-rendimiento/src/dominio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-003` | Testing de fuerza: 1RM estimado (con ecuación y su error), perfil fuerza-velocidad, CMJ/SJ, RSI, asimetrías. | `08-rendimiento/src/dominio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-004` | Testing de velocidad, resistencia, cambio de dirección y rango de movimiento, cada uno con su protocolo y versión. | `08-rendimiento/src/dominio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-005` | Monitorización HRV: RMSSD con ventana móvil y banda de referencia individual derivada del histórico del sujeto, no poblacional; la banda declara cuántos días la sostienen. | `00-kernel/src/dominio/series.ts`<br>`00-kernel/src/tipos.ts`<br>`02-triaje/src/datos.ts`<br>`08-rendimiento/src/componentes/Rendimiento.tsx` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-006` | FC de reposo, bienestar autorreportado y sueño en el mismo eje temporal. | `08-rendimiento/src/componentes/Rendimiento.tsx` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-007` | Asimetrías: representación bilateral con el error del test marcado. Una asimetría por debajo del error no se presenta como hallazgo ni se colorea como alarma. | `00-kernel/src/datos/fixtures.ts`<br>`08-rendimiento/src/dominio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-008` | Métricas compuestas: fórmula y entradas a un clic, incluyendo el recuento de entradas faltantes y el efecto de esas ausencias. | `00-kernel/src/componentes/primitivos/index.tsx`<br>`08-rendimiento/src/componentes/Rendimiento.tsx`<br>`08-rendimiento/src/dominio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-009` | ACWR acompañado en la propia interfaz de sus limitaciones metodológicas: sensibilidad a la ventana, ausencia de validación causal, dependencia de un sRPE incompleto. Etiquetado explícito: no es un umbral de lesión. | `08-rendimiento/src/componentes/Rendimiento.tsx`<br>`08-rendimiento/src/dominio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-010` | Días sin carga externa medible marcados como ausencia declarada; nunca cero, nunca promediados. | `08-rendimiento/src/componentes/Rendimiento.tsx` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-011` | Vista de equipo de triaje ordenada por necesidad de atención (consume el mismo criterio que el módulo 02, no lo duplica). | `02-triaje/src/criterio.ts` | `08-rendimiento/tests/rendimiento.test.tsx` |
| `RF-REN-012` | Alternativas tabulares y exportación en inglés con fondo blanco. | `08-rendimiento/src/componentes/Rendimiento.tsx` | `08-rendimiento/tests/rendimiento.test.tsx` |

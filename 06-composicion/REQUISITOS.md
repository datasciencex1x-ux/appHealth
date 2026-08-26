# Requisitos · 06-composicion — Composición corporal

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**12 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-CMP-001` | Antropometría ISAK: perfil restringido y completo, con evaluador, nivel ISAK y ETM del evaluador almacenado y mostrado. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-002` | Bioimpedancia con vector BIVA y elipses de tolerancia (50/75/95 %), con población de referencia declarada. | `06-composicion/src/componentes/Biva.tsx`<br>`06-composicion/src/componentes/Composicion.tsx`<br>`06-composicion/src/dominio.ts` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-003` | DXA: masa grasa, magra, DMO, Z-score, con instrumento y fecha de calibración. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-004` | Fraccionamiento en masas (Kerr-Ross y Poortmans) con la ecuación y sus supuestos a un clic. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-005` | Somatotipo de Heath-Carter con somatocarta; trayectoria longitudinal con puntos medidos distinguidos. | `06-composicion/src/componentes/Composicion.tsx`<br>`06-composicion/src/componentes/Somatocarta.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-006` | Índices derivados FFMI, FMI, ICT; fórmula y entradas a un clic, incluyendo recuento de entradas faltantes. | `00-kernel/src/componentes/primitivos/index.tsx`<br>`06-composicion/src/componentes/Composicion.tsx`<br>`06-composicion/src/dominio.ts` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-007` | Comparación entre métodos bloqueada por código: DXA, BIA y pliegues son series separadas con advertencia visible; el conmutador de método no funde series. | `00-kernel/src/datos/fixtures.ts`<br>`06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-008` | Todo valor con valor + banda de error + ETM. Diferencia < ETM ⇒ "sin cambio detectable", sin color de cambio. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-009` | Serie longitudinal que excluye los puntos baja_confianza (visibles pero fuera de la serie) y no interpola huecos. | `00-kernel/src/dominio/series.ts`<br>`14-estados/src/catalogo.ts` | `00-kernel/tests/series.test.ts` |
| `RF-CMP-010` | Salvaguarda: sin objetivos de peso/grasa como meta motivacional; con salvaguardaActiva se ocultan los objetivos numéricos y aparece la vía de derivación chilena. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-011` | Trazabilidad completa por medición: evaluador, instrumento, fecha, versión de protocolo; correcciones como enmienda. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |
| `RF-CMP-012` | Alternativa tabular y exportación con fondo blanco y etiquetas en inglés. | `06-composicion/src/componentes/Composicion.tsx` | `06-composicion/tests/composicion.test.tsx` |

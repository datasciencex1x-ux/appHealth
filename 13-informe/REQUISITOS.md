# Requisitos · 13-informe — Informe exportable

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**10 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-INF-001` | Compositor de informe por secciones, con selección de dominios, ventana temporal (heredada del cursor) y destinatario. | `13-informe/src/componentes/Informe.tsx` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-002` | Filtro de permisos aplicado a la exportación: un dominio sin consentimiento no se exporta y se declara su ausencia en el informe, no se omite en silencio. | `13-informe/src/componentes/Informe.tsx`<br>`13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-003` | Ninguna sección puede sostenerse en fuentes no trazables (agregadores de wearables): bloqueado por construcción, con explicación. | `13-informe/src/componentes/Informe.tsx`<br>`13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-004` | Todas las figuras se exportan con fondo blanco y etiquetas en inglés, a 600 ppp, sin leyendas embebidas cuando el etiquetado directo sea posible. | `00-kernel/src/componentes/grafico/exportar.ts`<br>`00-kernel/src/estilos/base.css`<br>`00-kernel/src/i18n/figEn.ts`<br>`00-kernel/src/i18n/index.ts`<br>`13-informe/src/componentes/Informe.tsx`<br>`13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-005` | Cada valor del informe lleva unidad, incertidumbre, método, instrumento, autor y fecha. | `13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-006` | El contenido generado por IA se marca visiblemente como tal y requiere validación humana explícita, con nombre y fecha, antes de poder incluirse como validado. | `13-informe/src/componentes/Informe.tsx`<br>`13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-007` | Pie permanente: producto de apoyo a la decisión, no dispositivo diagnóstico; versión de la plataforma y de los protocolos usados. | `13-informe/src/componentes/Informe.tsx`<br>`13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-008` | Salida a PDF e impresión con paginación correcta, sin cortes de figura y con tabla de datos anexa por cada figura. | `00-kernel/src/componentes/grafico/exportar.ts`<br>`13-informe/src/componentes/Informe.tsx`<br>`13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-009` | Cada exportación queda en el registro de auditoría del titular. | `13-informe/src/componentes/Informe.tsx` | `13-informe/tests/informe.test.tsx` |
| `RF-INF-010` | Plantillas de informe por destinatario (federación, médico externo, atleta) con distinto grado de detalle y la misma trazabilidad. | `13-informe/src/dominio.ts` | `13-informe/tests/informe.test.tsx` |

# Requisitos · 15-ia — IA: cuatro especialistas y un orquestador

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**12 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-IA-001` | Cada afirmación lleva un chip navegable al dato y a la referencia que la sustentan. Sin fuente visible, no hay afirmación: el componente rechaza renderizar una afirmación sin chips. | `00-kernel/src/tipos.ts` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-002` | Toda respuesta incluye rango, supuestos y nivel de confianza. Nunca una cifra desnuda. | `00-kernel/src/tipos.ts`<br>`15-ia/src/dominio.ts` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-003` | Prohibido presentar predicciones como certezas: toda afirmación probabilística lleva calibración e intervalo, y la interfaz permite ver el rendimiento histórico del modelo. | `00-kernel/src/tipos.ts`<br>`15-ia/src/dominio.ts` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-004` | Distinción visual clara entre contenido generado y contenido validado por un humano, con autoría y fecha de la validación. | `00-kernel/src/componentes/AfirmacionIA.tsx` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-005` | Los límites se implementan como guardas de código verificadas por test (una salida que contenga prescripción cerrada o dictamen de aptitud no se renderiza), no como texto de instrucción. | `15-ia/src/componentes/PanelIA.tsx`<br>`15-ia/src/dominio.ts` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-006` | Hipótesis con evidencia (salida por defecto). Ejemplo canónico a reproducir: *"la caída de velocidad de las últimas tres semanas coincide con ferritina descendente y disponibilidad energética estimada por debajo del umbral; el estado de ánimo no muestra cambio"*, con cada elemento como chip navegable al dato original. | `15-ia/src/componentes/PanelIA.tsx`<br>`15-ia/src/dominio.ts` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-007` | "Los datos no bastan." Enumera qué falta y cuánto haría falta para responder. Diseñado con el mismo cuidado visual que una respuesta completa: no es un error ni un vacío. | `15-ia/src/componentes/PanelIA.tsx` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-008` | Dominio bloqueado por consentimiento. Lo declara explícitamente ("no puedo consultar datos psicológicos para este atleta") en lugar de omitirlo en silencio, y ofrece solicitar acceso al titular. | `15-ia/src/componentes/PanelIA.tsx` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-009` | Patrón de conversación: panel lateral persistente, contexto anclado (atleta y ventana temporal visibles y editables), sugerencias iniciales específicas del módulo desde el que se abrió, historial por sujeto. | `15-ia/src/componentes/PanelIA.tsx` | `15-ia/tests/a11y.spec.ts`<br>`15-ia/tests/ia.test.tsx` |
| `RF-IA-010` | Insertar la respuesta en un informe con un clic, arrastrando su procedencia (generado) y sus chips de evidencia al módulo 13. | `15-ia/src/componentes/PanelIA.tsx` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-011` | El orquestador nunca ve el crudo psicológico si no hay consentimiento: la restricción se aplica en la capa de datos, no en el prompt. | `15-ia/src/dominio.ts` | `15-ia/tests/ia.test.tsx` |
| `RF-IA-012` | Panel de rendimiento histórico del modelo: calibración, intervalo y tasa de acierto por tipo de afirmación, accesible desde cualquier afirmación probabilística. | `00-kernel/src/componentes/AfirmacionIA.tsx`<br>`00-kernel/src/tipos.ts`<br>`15-ia/src/componentes/PanelIA.tsx`<br>`15-ia/src/dominio.ts` | `15-ia/tests/ia.test.tsx` |

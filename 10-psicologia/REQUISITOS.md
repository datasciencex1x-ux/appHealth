# Requisitos · 10-psicologia — Psicología y salud mental

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**11 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-PSI-001` | Cribado con herramientas validadas: SMHAT-1, PHQ-9, GAD-7, ABQ, RESTQ-Sport, POMS y escalas de sueño, con instrumento, versión y fecha junto a cada resultado. | `10-psicologia/src/datos.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-002` | Vía de riesgo (crítico): cuando un cribado detecta riesgo, se activa una pantalla dedicada antes de mostrar cualquier resultado numérico. Sin métricas, sin gráficos. Contacto humano identificado, línea local configurable por país (Chile por defecto) y contacto de confianza registrado. | `10-psicologia/src/componentes/Psicologia.tsx`<br>`10-psicologia/src/componentes/ViaDeRiesgo.tsx`<br>`10-psicologia/src/dominio.ts`<br>`10-psicologia/src/tipos.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-003` | En la vía de riesgo, el asistente de IA no gestiona la situación: escala a un profesional identificado y el escalado consta en el registro. | `10-psicologia/src/componentes/ViaDeRiesgo.tsx`<br>`10-psicologia/src/tipos.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-004` | Habilidades psicológicas, registro diario en <30 s, seguimiento de intervención y contexto de carrera. | `10-psicologia/src/componentes/Psicologia.tsx` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-005` | Tono sobrio. Sin emojis de humor, sin gamificación, sin rachas, sin felicitaciones por buen ánimo. Sentirse bien no se premia. | `10-psicologia/src/dominio.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-006` | Series de ánimo sin lenguaje de rendimiento: no hay objetivo, ni récord, ni "peor semana", ni "mejor racha". Los huecos se dibujan como huecos. | `10-psicologia/src/dominio.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-007` | Recordatorio de visibilidad repetido en cada registro, no una sola vez en el alta: quién verá qué, exactamente. | `05-registro/src/componentes/Registro.tsx`<br>`10-psicologia/src/dominio.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-008` | El único derivado exportable fuera del dominio es verde·ambar·rojo, y solo si hay consentimiento vigente. Implementado por tipos, no por condicional. | `00-kernel/src/tipos.ts`<br>`10-psicologia/src/dominio.ts`<br>`10-psicologia/src/tipos.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-009` | Notas de sesión visibles solo para el psicólogo y el titular; cada acceso queda en el registro de auditoría del titular. | `10-psicologia/src/tipos.ts` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-010` | Vista del atleta sobre sus propios datos, con exportación y eliminación por el titular. | `10-psicologia/src/componentes/Psicologia.tsx` | `10-psicologia/tests/psicologia.test.tsx` |
| `RF-PSI-011` | Estados del dato completos: un cuestionario no respondido es no_medido tramado, nunca cero ni "normal". | `10-psicologia/src/componentes/Psicologia.tsx` | `10-psicologia/tests/psicologia.test.tsx` |

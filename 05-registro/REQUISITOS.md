# Requisitos · 05-registro — Registro rápido

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**10 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-REG-001` | Formulario de sesión: sRPE, duración, bienestar, sueño, dolor/molestia con localización. Menos de 60 s medidos en test E2E. | `05-registro/src/componentes/Registro.tsx` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-002` | Registro diario psicológico en menos de 30 s, con recordatorio de visibilidad antes de enviar. | `05-registro/src/componentes/Registro.tsx` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-003` | Cada campo declara su instrumento y versión de escala. | `00-kernel/src/componentes/primitivos/index.tsx`<br>`05-registro/src/dominio.ts` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-004` | Guardado offline con cola: confirma "medición guardada, se enviará al recuperar conexión", conservando la hora original. | `05-registro/src/componentes/Registro.tsx` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-005` | Marcar ausencia declarada como opción de primera clase ("hoy piscina: sin carga externa medible"), nunca dejar en cero. | `05-registro/src/componentes/Registro.tsx`<br>`05-registro/src/dominio.ts` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-006` | Corrección de un registro previo genera enmienda: el valor anterior permanece consultable y visible como historial. | `05-registro/src/componentes/Registro.tsx` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-007` | Objetivos táctiles ≥44 px, entrada numérica con teclado adecuado, uso con una mano, alto contraste bajo sol. | `05-registro/src/componentes/Registro.module.css` | `05-registro/tests/registro.test.tsx`<br>`e2e/apoyo.ts` |
| `RF-REG-008` | Copy de confirmación en voz activa: "Medición guardada". Errores que explican qué pasó y cómo se arregla. | `05-registro/src/componentes/Registro.tsx` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-009` | Si salvaguardaActiva, el registro no solicita ni muestra peso ni objetivos calóricos. | `05-registro/src/componentes/Registro.tsx`<br>`05-registro/src/dominio.ts` | `05-registro/tests/registro.test.tsx` |
| `RF-REG-010` | Toda entrada manual queda marcada origen: 'manual' y no es sobrescribible por dato de dispositivo. | `05-registro/src/dominio.ts` | `05-registro/tests/registro.test.tsx` |

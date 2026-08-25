# Requisitos · 12-consentimiento — Consentimiento

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**10 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-CON-001` | Matriz dominio × rol con nivel ninguno · derivado · crudo, operada por el titular. | `12-consentimiento/src/componentes/Consentimiento.tsx` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-002` | Las celdas crudo para psicología × {entrenador, admin/dirección técnica} están estructuralmente bloqueadas: no son seleccionables y no son representables en el modelo de datos. Se muestran con un patrón de bloqueo estructural distinto del de "deshabilitado". | `00-kernel/src/hooks/usePermisos.ts`<br>`00-kernel/src/tipos.ts`<br>`12-consentimiento/src/dominio.ts`<br>`14-estados/src/catalogo.ts` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-003` | Explicación por celda: qué verá exactamente ese rol con ese nivel, con ejemplo concreto renderizado. | `12-consentimiento/src/componentes/Consentimiento.tsx`<br>`12-consentimiento/src/dominio.ts` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-004` | Revocación en un clic por el titular, con efecto inmediato en todas las vistas y confirmación sobria. | `00-kernel/src/tipos.ts`<br>`12-consentimiento/src/componentes/Consentimiento.tsx` | `00-kernel/tests/estado-global.test.ts`<br>`12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-005` | Registro de auditoría visible para el titular: quién consultó qué y cuándo, filtrable, exportable. | `00-kernel/src/hooks/useAuditoria.ts`<br>`12-consentimiento/src/componentes/Consentimiento.tsx` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-006` | Consentimiento informado por dominio y por rol, con versión del texto consentido, fecha y renovación. | `00-kernel/src/tipos.ts`<br>`12-consentimiento/src/componentes/Consentimiento.tsx`<br>`12-consentimiento/src/dominio.ts` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-007` | Exportación y eliminación por el titular (GDPR / Ley 21.719), con confirmación de alcance y constancia del ejercicio del derecho. | `12-consentimiento/src/componentes/Consentimiento.tsx` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-008` | Minimización: el módulo declara qué datos se recogen, para qué finalidad y cuánto se conservan. | `12-consentimiento/src/componentes/Consentimiento.tsx`<br>`12-consentimiento/src/dominio.ts` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-009` | Solicitud de acceso: un profesional bloqueado puede solicitar acceso al titular; la solicitud llega, se puede rechazar sin justificación y queda registrada. | `00-kernel/src/hooks/usePermisos.ts`<br>`12-consentimiento/src/componentes/Consentimiento.tsx` | `12-consentimiento/tests/consentimiento.test.tsx` |
| `RF-CON-010` | Menores de edad y representación legal contemplados en el modelo de titularidad. | `00-kernel/src/tipos.ts`<br>`12-consentimiento/src/dominio.ts` | `12-consentimiento/tests/consentimiento.test.tsx` |

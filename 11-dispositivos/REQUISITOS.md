# Requisitos · 11-dispositivos — Dispositivos e instrumentos

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**10 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-DIS-001` | Correspondencia de campos explícita: cada canal del dispositivo se declara mapeado a una variable concreta del expediente. Un canal sin instrumento declarado no entra al expediente. Editor de mapeo con validación. | `11-dispositivos/src/componentes/Dispositivos.tsx`<br>`11-dispositivos/src/dominio.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-002` | El dato de dispositivo no sobrescribe el manual. Conviven, marcados por origen. | `11-dispositivos/src/dominio.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-003` | Resolución de conflictos: cuando dos fuentes aportan el mismo canal en la misma sesión, no se promedian. Se ofrecen tres salidas: fuente preferida por protocolo, la alternativa, o conservar ambas marcando la sesión como baja_confianza. | `11-dispositivos/src/componentes/Dispositivos.tsx`<br>`11-dispositivos/src/dominio.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-004` | Calibración como bloqueo: una calibración vencida bloquea la entrada de ese canal hasta registrar la nueva; el bloqueo se declara en el módulo de origen del dato. | `00-kernel/src/datos/repositorios.ts`<br>`00-kernel/src/tipos.ts`<br>`11-dispositivos/src/dominio.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-005` | Sitio de medición como método: en NIRS, dos series con sitios distintos no son comparables y se separan como métodos distintos (Metodo.sitio forma parte de la identidad). | `00-kernel/src/tipos.ts`<br>`11-dispositivos/src/componentes/Dispositivos.tsx`<br>`11-dispositivos/src/dominio.ts`<br>`11-dispositivos/src/tipos.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-006` | Cola sin conexión propia del dispositivo, que envía al recuperar conexión conservando la hora original de la medición. | `11-dispositivos/src/componentes/Dispositivos.tsx` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-007` | Ausencia declarada: los días de piscina no tienen carga externa medible; se marcan como tales, no en cero. | `00-kernel/src/tipos.ts`<br>`11-dispositivos/src/componentes/Dispositivos.tsx`<br>`11-dispositivos/src/tipos.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-008` | Fuentes no trazables: los agregadores de wearables (Apple Health / Google Fit) aportan contexto y no pueden sostener una decisión clínica ni entrar en un informe. Marcados por tipo y excluidos del módulo 13 por construcción. | `00-kernel/src/datos/instrumentos.ts`<br>`00-kernel/src/tipos.ts` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-009` | Panel de estado por dispositivo: última sincronización, versión de firmware, estado de calibración con fecha de vencimiento, canales activos y bloqueados. | `11-dispositivos/src/componentes/Dispositivos.tsx` | `11-dispositivos/tests/dispositivos.test.tsx` |
| `RF-DIS-010` | Registro de auditoría de sincronizaciones y de resoluciones de conflicto, con autor de la decisión. | `11-dispositivos/src/componentes/Dispositivos.tsx` | `11-dispositivos/tests/dispositivos.test.tsx` |

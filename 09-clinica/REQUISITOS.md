# Requisitos · 09-clinica — Valoración clínica

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**13 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-CLI-001` | Reconocimiento pre-participación: anamnesis, exploración, ECG con criterios internacionales, ecocardiografía, espirometría. | `09-clinica/src/tipos.ts` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-002` | Dictamen apto / apto con condiciones / no apto, con firma, fecha de emisión y fecha de caducidad; la caducidad es visible en la cabecera de sujeto. | `09-clinica/src/componentes/Clinica.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-003` | Analítica en paneles seriados con rangos de referencia específicos de población deportiva cuando existan, marcados como tales, y su fuente. | `00-kernel/src/datos/referencias.ts`<br>`00-kernel/src/tipos.ts` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-004` | Patrón de valor de laboratorio (componente reutilizable): valor, unidades, rango de referencia con fuente, delta respecto al previo, estado con glifo, y trazabilidad completa (laboratorio, instrumento, autor, fecha). | `09-clinica/src/componentes/ValorLaboratorio.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-005` | Estado "fuera de rango pero clínicamente esperable en este deporte" como categoría propia (esperable, glifo ◆), visualmente distinta de riesgo. | `09-clinica/src/componentes/ValorLaboratorio.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-006` | Trazabilidad visible por dato: autor, fecha, instrumento y versión. Las correcciones se muestran como enmienda, no sobrescriben, y el valor anterior permanece consultable. | `00-kernel/src/tipos.ts` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-007` | Lesiones con codificación estándar OSTRC-H2 / consenso IOC: mecanismo, tejido, gravedad, días perdidos, recidiva. | `09-clinica/src/componentes/Clinica.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-008` | Línea de tiempo de lesiones cruzada con la carga de entrenamiento en el mismo eje temporal, compartiendo cursor con firma y rend. | `09-clinica/src/componentes/Clinica.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-009` | Retorno al juego por fases, con criterios cumplidos/pendientes y decisión compartida documentada (quién, cuándo, con qué desacuerdos registrados). | `09-clinica/src/componentes/Clinica.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-010` | Medicación, alergias, vacunas y autorizaciones de uso terapéutico, con vigencia. | `09-clinica/src/componentes/Clinica.tsx` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-011` | Salud femenina como dominio clínico de primer nivel: ciclo menstrual, anticoncepción hormonal, síntomas; integrada en el eje temporal común, no como pestaña secundaria. | `09-clinica/src/tipos.ts` | `09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-012` | Escalado de valores críticos: ante un valor crítico la interfaz notifica al profesional responsable sin depender de que alguien abra la aplicación (canal externo simulado + registro del escalado y su acuse). | `00-kernel/src/hooks/useAuditoria.ts`<br>`00-kernel/src/tipos.ts`<br>`09-clinica/src/tipos.ts` | `00-kernel/tests/estado-global.test.ts`<br>`09-clinica/tests/clinica.test.tsx` |
| `RF-CLI-013` | Toda serie clínica distingue medido de interpolado y no conecta a través de ausencias. | `09-clinica/src/componentes/Clinica.tsx` | `09-clinica/tests/clinica.test.tsx` |

# Requisitos · 01-shell — Shell y navegación

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**12 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-SHL-001` | Navegación persistente agrupada en Contexto · Dominios · Instrumentos · Gobierno del dato, con las 13 rutas: triaje, firma, atleta, registro, comp, plan, rend, clin, psi, disp, consent, informe, estados. | `01-shell/src/componentes/Navegacion.tsx`<br>`01-shell/src/componentes/Shell.tsx`<br>`01-shell/src/rutas.ts` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-002` | La navegación se adapta al rol activo: cada rol entra por su vista de entrada (atleta→atleta, entrenador→triaje, nutricionista→plan, médico→clin, psicólogo→psi). | `01-shell/src/componentes/Controles.tsx`<br>`01-shell/src/rutas.ts` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-003` | Cabecera de sujeto siempre visible en contexto de atleta: identidad, deporte/posición, edad, categoría, estado de disponibilidad, alertas activas. | `01-shell/src/componentes/CabeceraSujeto.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-004` | La cabecera muestra la antigüedad de la última medición de cada dominio (C·R·K·P) con glifo de dominio y estado caducado cuando supere el umbral configurado por dominio. | `00-kernel/src/dominio/fechas.ts`<br>`01-shell/src/componentes/CabeceraSujeto.tsx`<br>`01-shell/src/componentes/Shell.tsx`<br>`14-estados/src/catalogo.ts` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-005` | Cursor temporal global en la cabecera: selector de fecha y de rango; cualquier cambio se propaga a todos los módulos; sincronizado con la URL. | `01-shell/src/componentes/CursorGlobal.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-006` | Panel del orquestador de IA invocable desde cualquier pantalla, lateral persistente, con memoria del contexto en que se abrió (pantalla, sujeto, ventana temporal). | `01-shell/src/componentes/Shell.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-007` | Conmutador de densidad (cómoda/compacta) que altera --densidad global, y conmutador claro/oscuro con paleta de datos calibrada aparte. Ambos persistidos. | `00-kernel/src/hooks/usePreferencias.ts`<br>`01-shell/src/componentes/Controles.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-008` | Banda persistente de aviso de producto de apoyo a la decisión, no descartable permanentemente. | `01-shell/src/componentes/Bandas.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-009` | Indicador de conexión y de cola offline pendiente, con recuento. | `01-shell/src/componentes/Bandas.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-010` | Si salvaguardaActiva, marca global visible en la shell en todos los roles, incluida la vista del atleta. | `01-shell/src/componentes/Bandas.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-011` | Navegación completa por teclado: saltar al contenido, mover el cursor temporal con flechas, abrir el panel de IA por atajo, foco visible siempre. | `00-kernel/src/estilos/base.css`<br>`00-kernel/src/hooks/useRuta.ts`<br>`01-shell/src/componentes/CursorGlobal.tsx`<br>`01-shell/src/componentes/Shell.tsx` | `01-shell/tests/shell.test.tsx` |
| `RF-SHL-012` | Rutas con estado sin_permiso se muestran en la navegación declaradas como bloqueadas, no ocultas. | `01-shell/src/componentes/Navegacion.tsx`<br>`01-shell/src/componentes/Shell.module.css` | `01-shell/tests/shell.test.tsx` |

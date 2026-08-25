# Requisitos · 07-plan-nutricional — Plan nutricional

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**21 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-NUT-001` | GER por Cunningham sobre FFM medida, nunca estimada por peso. Si no hay FFM medida, el módulo declara que no puede calcular; no estima en silencio. | `06-composicion/src/dominio.ts`<br>`07-plan-nutricional/src/componentes/Requerimiento.tsx`<br>`07-plan-nutricional/src/dominio.ts` | `06-composicion/tests/composicion.test.tsx`<br>`07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-002` | Factor de actividad y gasto de sesión por día de la semana, derivados de GPS + FC, con su método visible. | `07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-003` | GET del día con intervalo heredado del error de la FFM y del gasto de sesión (propagación de incertidumbre implementada, no decorativa). | `00-kernel/src/dominio/incertidumbre.ts` | `00-kernel/tests/incertidumbre.test.ts` |
| `RF-NUT-004` | Distribución de macros contra la carga real: CHO 5–8 g/kg según carga del día, proteína 1,8 g/kg constante, grasa por resto. La regla de asignación es visible y editable por el nutricionista. | `07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-005` | Aviso permanente: el GET no es un objetivo de ingesta. La disponibilidad energética se calcula sobre la ingesta registrada, no sobre el plan. | `07-plan-nutricional/src/componentes/Requerimiento.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-006` | Rejilla 7 días × 5 tiempos (desayuno, media mañana, pre/post entreno, almuerzo, cena). | `07-plan-nutricional/src/componentes/PlanSemanal.tsx`<br>`07-plan-nutricional/src/tipos.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-007` | Asignación por arrastrar y soltar desde el catálogo y por selección de celda destino + clic en el platillo. Ambas rutas obligatorias (la segunda es la alternativa accesible). | `07-plan-nutricional/src/componentes/PlanSemanal.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-008` | Retirar un platillo colocado con un clic sobre él, con deshacer. | `07-plan-nutricional/src/componentes/PlanSemanal.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-009` | Total diario comparado con el GET del día, con estado por color y por texto. | `07-plan-nutricional/src/componentes/PlanSemanal.tsx`<br>`07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-010` | Generador de dieta automática que llena la semana según objetivo calórico y carga del día; declara su regla y permite revertir. | `07-plan-nutricional/src/dominio.ts`<br>`07-plan-nutricional/src/tipos.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-011` | Lista de compras derivada del plan, con cantidades agregadas por ingrediente y exportable. | `07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-012` | Catálogo de plantillas de dieta reutilizables entre atletas del mismo perfil, con autoría y fecha. | `07-plan-nutricional/src/componentes/PlanSemanal.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-013` | Base editable por porción con kcal, proteína, carbohidrato y grasa. | `07-plan-nutricional/src/componentes/AlimentosHidratacion.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-014` | Cada platillo declara su fuente de composición (tabla nacional, USDA, etiqueta del fabricante) y si fue editado localmente. | `07-plan-nutricional/src/tipos.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-015` | Un platillo editado deja de heredar la tabla de composición y se marca como local de forma permanente y visible. | `07-plan-nutricional/src/componentes/AlimentosHidratacion.tsx`<br>`07-plan-nutricional/src/datos.ts`<br>`07-plan-nutricional/src/tipos.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-016` | Tasa de sudoración calculada de peso pre/post e ingesta durante la sesión; porcentaje de reposición visible con su incertidumbre. | `07-plan-nutricional/src/componentes/AlimentosHidratacion.tsx`<br>`07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-017` | Suplementación clasificada por marco AIS A/B/C/D; el nivel tiene forma y posición propias, no solo color. | `07-plan-nutricional/src/componentes/AlimentosHidratacion.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-018` | Grupos C y D se muestran con su ausencia de evidencia escrita al lado, no ocultos. D incluye alerta antidopaje y bloqueo de asignación. | `07-plan-nutricional/src/componentes/AlimentosHidratacion.tsx`<br>`07-plan-nutricional/src/tipos.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-019` | Barras por día del porcentaje de plan registrado. La interfaz declara "registrado ≠ ingerido". | `07-plan-nutricional/src/componentes/Adherencia.tsx`<br>`07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-020` | Días sin registro tramados, nunca cero, y excluidos del promedio salvo declaración explícita. | `07-plan-nutricional/src/componentes/Adherencia.tsx`<br>`07-plan-nutricional/src/dominio.ts` | `07-plan-nutricional/tests/plan.test.tsx` |
| `RF-NUT-021` | Vista del atleta en móvil: comidas del día marcables, pauta de hidratación y ausencia de objetivos numéricos mientras la salvaguarda esté activa. | `07-plan-nutricional/src/componentes/PaginaPlan.tsx` | `07-plan-nutricional/tests/plan.test.tsx` |

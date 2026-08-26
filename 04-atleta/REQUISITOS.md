# Requisitos · 04-atleta — Inicio del atleta

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**10 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-ATL-001` | Vista móvil primero: qué toca hoy (sesión prescrita, comidas, registros pendientes) en una sola pantalla sin scroll horizontal. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-002` | Estado propio en lenguaje llano, sin puntuación compuesta ni gamificación. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-003` | Comidas del día marcables; pauta de hidratación visible. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-004` | Con salvaguardaActiva: ausencia total de objetivos numéricos (peso, grasa, kcal objetivo) y vía de derivación visible. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-005` | Acceso a registro en un toque, con objetivos táctiles ≥44 px. | `04-atleta/src/componentes/Atleta.module.css` | `04-atleta/tests/atleta.test.tsx`<br>`e2e/apoyo.ts` |
| `RF-ATL-006` | Acceso al propio registro de auditoría y a la matriz de consentimiento desde la vista del atleta. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-007` | Recordatorio de visibilidad: quién puede ver qué, mostrado cada vez que el atleta va a registrar dato psicológico. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-008` | Funciona sin conexión: lo registrado hoy queda en cola con su hora original y el atleta lo ve. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-009` | Sin rachas, sin insignias, sin felicitaciones por buen ánimo, sin emojis de humor. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |
| `RF-ATL-010` | Estado vacio de primera vez: explica qué se va a medir y para qué antes de pedir nada. | `04-atleta/src/componentes/Atleta.tsx` | `04-atleta/tests/atleta.test.tsx` |

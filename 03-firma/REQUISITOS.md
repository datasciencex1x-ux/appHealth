# Requisitos · 03-firma — Vista integrada

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**12 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-FIR-001` | Cuatro planchas apiladas sobre el mismo eje temporal, alineadas al píxel, con eje compartido y una sola escala de tiempo declarada: | `00-kernel/src/componentes/grafico/Grafico.tsx`<br>`00-kernel/src/componentes/grafico/contexto.ts`<br>`00-kernel/src/componentes/grafico/escalas.ts` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-002` | Cursor temporal arrastrable y clicable; su valor es el estado global del kernel, no una copia. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-003` | Lectura numérica bajo el gráfico con el valor de cada dominio en la posición del cursor, con su incertidumbre y su glifo de estado; no_medido cuando no hay dato en esa fecha. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-004` | Vínculos de evidencia: al situar el cursor sobre un evento marcado, se trazan enlaces curvos entre señales que co-ocurren en distintas planchas. | `03-firma/src/dominio.ts` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-005` | Los vínculos son conmutables y cada extremo es navegable al dato original (chip → ruta del módulo de origen con la fecha ya fijada). | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-006` | Plancha psicológica en estado sin_permiso: se dibuja el carril declarando el bloqueo y ofreciendo solicitar acceso al titular. No desaparece. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-007` | Días sin carga externa medible (p. ej. piscina) se marcan como ausencia declarada, no como cero. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-008` | Cada plancha lleva su pregunta en lenguaje natural como título y su método/instrumento a la vista. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-009` | Alternativa tabular: una tabla con una fila por fecha y una columna por dominio, con estado y método. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-010` | Exportación de la figura con fondo blanco y etiquetas en inglés, incluyendo el pie con supuestos del umbral de disponibilidad energética. | `00-kernel/src/componentes/grafico/exportar.ts`<br>`03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-011` | Navegación por teclado del cursor (flechas = un día, mayúsculas+flechas = una semana) con anuncio en aria-live del valor bajo el cursor. | `03-firma/src/componentes/Plancha.tsx` | `03-firma/tests/firma.test.tsx` |
| `RF-FIR-012` | Rendimiento: 3 años de datos diarios se desplazan sin caída perceptible; el trazo clínico se pinta antes que los vínculos decorativos. | `00-kernel/src/datos/fixtures.ts`<br>`03-firma/src/componentes/Plancha.module.css`<br>`03-firma/src/componentes/Plancha.tsx` | `00-kernel/tests/estado-global.test.ts` |

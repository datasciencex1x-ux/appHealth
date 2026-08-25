# Requisitos · 14-estados — Estados del dato

> Fichero **generado**. No se edita a mano: sale de `docs/ESPECIFICACION.md`
> y de las anclas `RF-*` que lleva el propio código.
> Regenerar con `node scripts/genera-requisitos.mjs`.

Trazabilidad requisito → implementación → verificación (IEC 62304 §5.1.1 y §5.7.4).

**8 requisitos**, todos con implementación y test.

| RF | Qué exige | Dónde se implementa | Qué lo verifica |
|---|---|---|---|
| `RF-EST-001` | Los diez estados del §3 del preámbulo, cada uno con: nombre, comportamiento exigido, ejemplo renderizado real (no captura) y el componente del kernel que lo implementa. | `14-estados/src/catalogo.ts` | `14-estados/tests/estados.test.tsx` |
| `RF-EST-002` | Cada estado se muestra en tres contextos: valor suelto, celda de tabla y serie temporal. | `14-estados/src/componentes/Estados.tsx` | `14-estados/tests/estados.test.tsx` |
| `RF-EST-003` | Comparación lado a lado obligatoria de "no medido" vs. "medido y normal", con el test que lo verifica enlazado. | `00-kernel/src/dominio/semantica.ts`<br>`14-estados/src/componentes/Estados.tsx` | `00-kernel/tests/componentes.test.tsx`<br>`14-estados/tests/estados.test.tsx` |
| `RF-EST-004` | Demostración de baja_confianza: valor visible, marcado, y excluido de la serie longitudinal (se ve el punto fuera del trazo). | `14-estados/src/componentes/Estados.tsx` | `14-estados/tests/estados.test.tsx` |
| `RF-EST-005` | Demostración de sin_permiso: sección declarada, no escondida, con la ruta de solicitud. | `14-estados/src/componentes/Estados.tsx` | `14-estados/tests/estados.test.tsx` |
| `RF-EST-006` | Demostración de sin_conexion: cola con dos elementos y su hora original conservada tras sincronizar. | `14-estados/src/componentes/Estados.tsx` | `14-estados/tests/estados.test.tsx` |
| `RF-EST-007` | Conmutadores de densidad, tema y prefers-reduced-motion sobre todos los ejemplos a la vez. | `14-estados/src/componentes/Estados.tsx` | `14-estados/tests/estados.test.tsx` |
| `RF-EST-008` | La pantalla es la fuente de verdad de los patrones: cada ejemplo importa el componente real del kernel, nunca una copia local. | `14-estados/src/componentes/Estados.tsx` | `14-estados/tests/estados.test.tsx` |

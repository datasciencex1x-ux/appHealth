# Decisiones · A-Health

Supuestos tomados, ambigüedades del spec y cómo se resolvieron, a nivel de
plataforma. Los de cada bloque están en su propio `DECISIONES.md`.

Lo que aquí no esté declarado no se decidió en silencio: se implementó como
dice el spec.

## 1. La pila se respetó tal cual

Vite + React 18 + TypeScript estricto, Zustand para estado global, TanStack
Query para estado de servidor, figuras SVG propias sobre `d3-scale` y
`d3-shape`, CSS custom properties con CSS Modules, Vitest y Testing Library,
Playwright con `@axe-core/playwright`, fixtures locales con semilla 42 detrás de
interfaces `Repositorio*`. **No se cambió ninguna pieza.**

Dos añadidos, no sustituciones:

- **Un enrutador propio de unas cien líneas** (`00-kernel/src/hooks/useRuta.ts`).
  El spec fija la pila y no incluye router. Se escribió uno mínimo sobre
  `history` porque hacía falta una garantía que ninguno de los habituales da de
  serie: **preservar siempre** `?t=`, `?desde=` y `?hasta=`. El cursor temporal
  es global y perderlo al navegar sería perder el contexto de lectura.
- **`@testing-library/user-event` y `jsdom`**, que son el aparejo normal de
  Vitest + Testing Library.

## 2. Un estado resuelto que el §3 no enumera

El §3 lista diez estados del dato y ninguno describe «hay datos y están bien».
Se introdujo `EstadoDatoResuelto = EstadoDato | 'completo'` **solo como tipo de
salida** de `useSerie` y `useMediciones`. Los diez estados siguen siendo los
diez; `completo` es la ausencia de todos ellos y existe para que ningún módulo
tenga que inventarse un undécimo.

*Dónde:* `00-kernel/src/hooks/useDatos.ts`

## 3. Los tokens de color del §6 se oscurecieron para cumplir el §10

El §6 fija hexadecimales exactos. El §10 exige WCAG 2.2 AA **verificado, no
declarado**. Los dos requisitos entran en conflicto para texto pequeño:

| Token | §6 | Contraste | Usado | Contraste |
|---|---|---|---|---|
| `--texto-3` | `#8593a6` | 3,12:1 sobre blanco | `#5d6673` | 5,81:1 |
| `--sem-normal` | `#12876f` | 3,87:1 sobre su fondo suave | `#107561` | 4,63:1 |
| `--sem-atencion` | `#b8760a` | 3,26:1 | `#8f5c08` | 4,69:1 |
| `--sem-riesgo` | `#c0401f` | 4,48:1 | `#ab391b` | 4,62:1 |

Se conservó el tono de cada color y solo se bajó la luminosidad. El hexadecimal
literal del §6 **sobrevive** en `--marca-no-medido`, que es una marca gráfica y
no texto: ahí el mínimo exigible es 3:1 y lo cumple.

La regla que se aplicó: cuando un requisito de accesibilidad verificable choca
con un valor estético declarado, gana la accesibilidad, y el conflicto se
documenta en vez de resolverse a ojo. `--dom-C`, `--dom-R`, `--dom-K` y
`--dom-P` — la identidad de dominio — **no se tocaron**: son tintas de datos y
mantienen los valores del spec.

*Dónde:* `00-kernel/src/estilos/tokens.css`, `00-kernel/src/componentes/grafico/exportar.ts`

## 4. Los `a11y.spec.ts` viven en cada módulo, con un apoyo compartido

El §11 pide `tests/a11y.spec.ts` dentro de cada carpeta y así están.
`playwright.config.ts` usa `testDir: '.'` con `testMatch: ['*/tests/*.spec.ts',
'e2e/*.spec.ts']` para recogerlos, y el apoyo común (montaje con el rol
correcto, comprobaciones de foco, tabla por figura, desborde y objetivo táctil)
vive en `e2e/apoyo.ts`. Duplicar ese apoyo dieciséis veces habría hecho que las
comprobaciones divergieran.

`e2e/` guarda además los flujos que cruzan módulos: cursor único, registro de
sesión en menos de 60 s, registro psicológico en menos de 30 s y bloqueo
psicológico declarado.

## 5. El `verifica-invariantes.mjs` es uno, con copia por módulo

El §11 lo sitúa dentro de cada carpeta. La lógica vive en
`scripts/verifica-invariantes.mjs` y cada módulo tiene un
`scripts/verifica-invariantes.mjs` que delega en él con `--modulo`. Mantener
dieciséis implementaciones de las mismas diez reglas habría garantizado que se
separasen.

## 6. Trazabilidad derivada del código

`REQUISITOS.md` de cada módulo **se genera**: `scripts/genera-requisitos.mjs`
cruza los `RF-*` declarados en `docs/ESPECIFICACION.md` con las anclas que lleva
el propio código, y **falla** si algún requisito se queda sin implementación o
sin test. Escribir esa tabla a mano habría significado que envejeciera en
silencio, que es justo lo que la trazabilidad de IEC 62304 pretende evitar.

`npm run verifica` la comprueba junto con los tipos, las invariantes y los tests.

## 7. Ninguna referencia inventada

Donde un umbral necesita fuente y no la tenemos, el código escribe
`PENDIENTE_VERIFICAR` con una nota de qué hay que confirmar. Son **58 fuentes**
pendientes. `npm run pendientes` las lista con fichero y línea.

Ninguna cita bibliográfica de esta implementación debe darse por verificada
antes de contrastarla.

## 8. Los datos son sintéticos y lo dicen

Todas las fixtures salen de un generador con semilla 42, `Sujeto.sintetico` es
del tipo literal `true`, y una banda permanente lo declara en toda la
aplicación. Ninguna cifra clínica de esta implementación describe a una persona
real.

## 9. Prohibiciones de proceso respetadas

- No se simplificó ningún requisito en silencio: los 192 están implementados y
  trazados.
- No se inventaron referencias.
- No se generaron datos clínicos plausibles sin marcarlos como sintéticos.
- Los tres cambios que se apartan de la letra del spec — el estado `completo`,
  los tokens de contraste y la ubicación compartida del apoyo de accesibilidad y
  del linter — están declarados arriba.

---

## Fuentes pendientes de verificar

| Módulo | Dónde | Qué falta verificar |
|---|---|---|
| `00-kernel` | `00-kernel/src/datos/referencias.ts:7` | * verificada, la fuente es literalmente `PENDIENTE_VERIFICAR` y el caso queda |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:14` | export const PENDIENTE = 'PENDIENTE_VERIFICAR'; |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:32` | fuente: `${PENDIENTE} · rango de laboratorio para mujer adulta; confirmar con el laboratorio emisor`, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:39` | fuente: `${PENDIENTE} · rango de laboratorio para hombre adulto; confirmar con el laboratorio emisor`, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:46` | fuente: `${PENDIENTE} · umbral operativo en deporte de resistencia; requiere referencia verificada`, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:58` | { min: 12, max: 16, fuente: `${PENDIENTE} · rango de laboratorio, mujer adulta`, poblacion: 'general', sexo: 'femenino' }, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:59` | { min: 13.5, max: 17.5, fuente: `${PENDIENTE} · rango de laboratorio, hombre adulto`, poblacion: 'general', sexo: 'masculino' }, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:67` | { min: 30, max: 80, fuente: `${PENDIENTE} · umbral de suficiencia en discusión entre sociedades científicas`, poblacion: 'general', sexo: 'todos' }, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:75` | { min: 30, max: 200, fuente: `${PENDIENTE} · rango de laboratorio de población general`, poblacion: 'general', sexo: 'todos' }, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:79` | fuente: `${PENDIENTE} · rango observado en deporte de contacto tras sesión; requiere referencia verificada`, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:94` | fuente: `${PENDIENTE} · zona de disponibilidad energética óptima citada en la literatura de RED-S`, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:106` | { min: 1.0, max: 1.4, fuente: `${PENDIENTE} · referencia del fabricante del densitómetro; usar Z-score, no valor absoluto`, poblacion: 'general', sexo: 'todos' }, |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:114` | { min: 5.5, max: 8.5, fuente: `${PENDIENTE} · rango orientativo en población deportiva; depende del equipo y la frecuencia`, poblacion: 'deportiva', sexo: 'todos', especificoDeport |
| `00-kernel` | `00-kernel/src/datos/referencias.ts:149` | fuente: `${PENDIENTE} · confirmar edición vigente de la declaración de consenso sobre RED-S`, |
| `00-kernel` | `00-kernel/src/demo/KernelDemo.tsx:68` | const RANGO = { min: 30, max: 150, fuente: 'PENDIENTE_VERIFICAR', poblacion: 'general' as const }; |
| `00-kernel` | `00-kernel/src/demo/KernelDemo.tsx:476` | referencia: 'PENDIENTE_VERIFICAR', |
| `00-kernel` | `00-kernel/src/tipos.ts:182` | /** Obligatoria. Si no la tienes: 'PENDIENTE_VERIFICAR' y anotalo en DECISIONES.md. */ |
| `03-firma` | `03-firma/src/componentes/Plancha.tsx:435` | 'Source: PENDIENTE_VERIFICAR (see DECISIONES.md)', |
| `06-composicion` | `06-composicion/src/componentes/Composicion.tsx:603` | rango={{ min: -2, max: 2, fuente: 'PENDIENTE_VERIFICAR · criterio de Z-score en población joven', poblacion: 'general' }} |
| `06-composicion` | `06-composicion/src/dominio.ts:96` | `punto de corte de 0,5 citado en población general; aplicabilidad en deportistas ${PENDIENTE}`, |
| `06-composicion` | `06-composicion/src/dominio.ts:159` | `las constantes del phantom y el procedimiento exacto requieren la referencia original: ${PENDIENTE}`, |
| `06-composicion` | `06-composicion/src/dominio.ts:163` | `coeficientes de la ecuación pendientes de verificación contra la publicación original: ${PENDIENTE}`, |
| `06-composicion` | `06-composicion/src/dominio.ts:265` | fuente: `${PENDIENTE} · elipses de tolerancia de población deportiva femenina; confirmar publicación y equipo de medición`, |
| `06-composicion` | `06-composicion/src/dominio.ts:274` | fuente: `${PENDIENTE} · elipses de tolerancia de población deportiva masculina; confirmar publicación y equipo de medición`, |
| `06-composicion` | `06-composicion/src/dominio.ts:314` | `constantes de la ecuación de Cunningham pendientes de verificación contra la publicación original: ${PENDIENTE}`, |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:129` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR (confirmar edición vigente)', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:138` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:147` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:156` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:165` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:174` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:184` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:193` | fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:205` | fuente: 'AIS Sports Supplement Framework y lista de prohibiciones vigente · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/datos.ts:216` | fuente: 'AIS Sports Supplement Framework y lista de prohibiciones vigente · PENDIENTE_VERIFICAR', |
| `07-plan-nutricional` | `07-plan-nutricional/src/dominio.ts:124` | `coeficientes de la estimación del gasto por FC pendientes de verificación: ${PENDIENTE}`, |
| `07-plan-nutricional` | `07-plan-nutricional/src/dominio.ts:440` | `umbrales de deshidratación relevantes: ${PENDIENTE}`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:33` | fuente: `${PENDIENTE} · confirmar publicación original y su error estándar de estimación`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:42` | fuente: `${PENDIENTE} · confirmar publicación original y su error estándar de estimación`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:283` | `interpretación de los valores de monotonía: ${PENDIENTE}`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:305` | supuestos: [...m.supuestos, `interpretación de los valores de strain: ${PENDIENTE}`], |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:377` | fuente: `${PENDIENTE} · protocolo interno del centro; confirmar contra la guía del fabricante`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:387` | fuente: `${PENDIENTE} · protocolo interno del centro`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:397` | fuente: `${PENDIENTE} · protocolo interno del centro`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:407` | fuente: `${PENDIENTE} · protocolo interno del centro`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:417` | fuente: `${PENDIENTE} · protocolo interno del centro`, |
| `08-rendimiento` | `08-rendimiento/src/dominio.ts:427` | fuente: `${PENDIENTE} · protocolo interno del centro`, |
| `09-clinica` | `09-clinica/src/datos.ts:22` | const FUENTE_ECG = `${PENDIENTE} · criterios internacionales de interpretación del ECG en el deportista; confirmar edición vigente`; |
| `09-clinica` | `09-clinica/src/datos.ts:23` | const FUENTE_OSTRC = `${PENDIENTE} · OSTRC-H2 y declaración de consenso del COI sobre registro de lesiones y enfermedades; confirmar edición`; |
| `09-clinica` | `09-clinica/src/datos.ts:65` | { parametro: 'diámetro telediastólico del ventrículo izquierdo', valor: 49, unidad: 'mm', referencia: `${PENDIENTE} · referencia de laboratorio de imagen` }, |
| `09-clinica` | `09-clinica/src/datos.ts:66` | { parametro: 'grosor septal', valor: 9.5, unidad: 'mm', referencia: `${PENDIENTE}` }, |
| `09-clinica` | `09-clinica/src/datos.ts:67` | { parametro: 'fracción de eyección', valor: 62, unidad: '%', referencia: `${PENDIENTE}` }, |
| `09-clinica` | `09-clinica/src/datos.ts:316` | fuenteUmbral: `${PENDIENTE} · umbral crítico local del laboratorio emisor`, |
| `10-psicologia` | `10-psicologia/src/datos.ts:25` | `${PENDIENTE} · ${nombre}: confirmar versión validada en español de Chile y sus puntos de corte`; |
| `14-estados` | `14-estados/src/componentes/Estados.tsx:72` | const RANGO = { min: 30, max: 150, fuente: 'PENDIENTE_VERIFICAR', poblacion: 'general' as const }; |
| `15-ia` | `15-ia/src/dominio.ts:495` | fuente: `${PENDIENTE} · no existe validación externa de este tipo de afirmación`, |
| `15-ia` | `15-ia/src/dominio.ts:508` | fuente: `${PENDIENTE} · confirmar ETM de referencia por pliegue y evaluador`, |
| `15-ia` | `15-ia/src/dominio.ts:521` | fuente: `${PENDIENTE} · confirmar contra la literatura de monitorización de carga`, |

**58 fuentes** pendientes. `npm run pendientes` regenera esta lista.

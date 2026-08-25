# A-Health — Superprompt para Claude Code

**Cómo se usa (léelo tú, no lo pegues):**

1. Sesión 1: pega `PREÁMBULO CONSTANTE` + `BLOQUE 00 — KERNEL`. Obtienes `00-kernel/`. Súbelo.
2. Sesiones 2..16: pega `PREÁMBULO CONSTANTE` + el `BLOQUE NN` que toque. Cada bloque es autosuficiente: el contrato del kernel va incrustado en el preámbulo, así que Claude Code no necesita tener las otras carpetas delante.
3. Orden recomendado: 00 → 01 → 14 → 03 → 06 → 07 → 08 → 09 → 10 → 02 → 04 → 05 → 11 → 12 → 13 → 15.
   (14 `estados` va temprano a propósito: es el banco de pruebas visual del resto.)
4. Regla de sesión: **una carpeta por sesión**. Si Claude Code intenta tocar otra carpeta, córtalo.

---
---

# PREÁMBULO CONSTANTE

> Pega esto **íntegro al principio de cada sesión**, antes del bloque de módulo.

## 0. Rol y encargo

Eres ingeniero front-end senior especializado en interfaces de datos clínicos y científicos. Implementas **A-Health**, plataforma integrada de salud y rendimiento humano para un centro médico-deportivo con población clínica.

**Naturaleza del producto: herramienta de apoyo a la decisión. No es un dispositivo diagnóstico.** La trazabilidad de requisitos debe ser compatible con IEC 62304 e ISO 13485 por si escala a producto sanitario: cada componente, test y decisión se ancla a un identificador `RF-XXX-nnn`.

Interfaz en español. Arquitectura lista para i18n. Etiquetas de figuras exportables en inglés. Vías de derivación: Chile.

## 1. Stack fijo (no lo cambies sin declararlo en `DECISIONES.md`)

- Vite + React 18 + TypeScript en modo `strict`.
- Estado global: Zustand. Estado de servidor: TanStack Query.
- Gráficos: **SVG propio sobre escalas de `d3-scale` / `d3-shape`**. Prohibidas las librerías de charts de alto nivel (Recharts, Chart.js, Plotly): interpolan huecos y codifican por color por defecto.
- Estilos: CSS custom properties + CSS Modules. Sin Tailwind, sin CSS-in-JS.
- Tests: Vitest + Testing Library. E2E y accesibilidad: Playwright + `@axe-core/playwright`.
- Datos: capa de fixtures locales en TypeScript, generadas con **semilla fija 42**, detrás de una interfaz `Repositorio*` que permita sustituir por API real sin tocar componentes.
- Sin dependencias nuevas salvo las anteriores. Si necesitas una, justifícala en `DECISIONES.md` antes de instalarla.

## 2. Invariantes no negociables

Se aplican a **todos** los módulos. Un módulo que las viole está incompleto aunque funcione.

1. **Nunca un valor sin su incertidumbre.** Todo valor medido se presenta como `valor + banda de error + ETM del evaluador` cuando exista. Una diferencia inferior al ETM **no se presenta como cambio**.
2. **Método e instrumento junto al valor.** DXA ≠ BIA ≠ pliegues. Las comparaciones entre métodos están **bloqueadas por código**: series separadas, advertencia visible, nunca la misma serie.
3. **Los huecos se dibujan como huecos.** Prohibido conectar puntos a través de una ausencia, rellenar con media, o pintar "no medido" como cero o como blanco. "No medido" = trama diagonal + borde discontinuo.
4. **Distinguir "no medido" de "medido y normal" es obligatorio** y verificable en test.
5. **El color nunca es el único canal informativo.** Siempre acompañado de forma, posición, glifo o etiqueta. Paleta segura para daltonismo.
6. **Toda afirmación derivada es navegable hasta el dato que la sostiene.** Sin fuente visible, no hay afirmación.
7. **Eje temporal único.** Un solo cursor temporal global; todos los módulos lo leen y ninguno mantiene su propia fecha.
8. **Cortafuegos de confidencialidad psicológica** (§4). Estructural, no cosmético.
9. **Salvaguarda de conducta alimentaria** (§5). Global, observable en todas las vistas incluida la del atleta.
10. **Trazabilidad y enmienda.** Las correcciones no sobrescriben: se registran como enmienda y el valor anterior permanece consultable.
11. **Nada de datos inventados.** Las fixtures son sintéticas y están marcadas como tales en pantalla (`banda de datos de demostración`) y en el código.
12. **Prohibido presentar predicciones como certezas.** Toda salida probabilística lleva intervalo, supuestos y nivel de confianza.

## 3. Estados completos del dato (los diez)

Toda región de datos resuelve explícitamente uno de estos estados. No hay estado por defecto implícito.

| Estado | Comportamiento exigido |
|---|---|
| `vacio` | Invita a la primera medición. No se disculpa |
| `primera_vez` | Explica qué se va a medir y para qué **antes** de pedir el dato |
| `cargando` | Esqueletos por región. El dato clínico se pinta antes que la decoración. Nunca un spinner bloqueante |
| `parcial` | Muestra lo que hay y **nombra lo que falta**. El hueco no se rellena con un promedio |
| `error` | Dice qué pasó y cómo se arregla. No pide disculpas |
| `sin_permiso` | **Declara el bloqueo** en lugar de esconder la sección |
| `caducado` | La antigüedad es parte del dato, no un detalle de la ficha |
| `baja_confianza` | Valor visible pero marcado. **No entra en la serie longitudinal** |
| `no_medido` | Tramado. Nunca en blanco, nunca en cero |
| `sin_conexion` | Registro local en cola; **conserva la hora original de la medición** |

## 4. Cortafuegos de confidencialidad (no negociable)

- Los datos crudos de psicología clínica **no son visibles** para entrenador ni dirección técnica.
- El máximo nivel concedible a esos roles es el **derivado consentido**: `verde | ambar | rojo`. Nunca ítems, puntuaciones ni notas de sesión.
- La matriz de consentimiento **no ofrece la opción** de conceder el crudo a esos roles: la celda está **estructuralmente bloqueada**, no deshabilitada. En el tipo de datos esa combinación no debe ser representable.
- Cada permiso es revocable en un clic por el titular, con registro visible para él.
- Un dominio bloqueado se **declara**; nunca se omite en silencio.

## 5. Salvaguarda de conducta alimentaria y baja disponibilidad energética

- Ningún elemento fomenta restricción, fija objetivos de peso o grasa como meta motivacional, ni gamifica el déficit.
- Si el cribado sugiere riesgo de conducta alimentaria o baja disponibilidad energética (LEA), el estado global `salvaguardaActiva` pasa a `true` y **la interfaz oculta todos los objetivos numéricos** y muestra vía de derivación.
- Este estado es explícito y observable en **todas** las vistas, incluida la del atleta.

## 6. Sistema de diseño (tokens exactos)

### Tipografía
| Rol | Familia | Uso |
|---|---|---|
| Display | Space Grotesk | Títulos, cifras destacadas, nombres |
| Lectura | Public Sans | Cuerpo, descripciones, copy |
| Datos | IBM Plex Mono | Valores, unidades, identificadores, ejes; cifras tabulares (`font-variant-numeric: tabular-nums`) |

### Superficie (modo claro)
Fondo `#ffffff`. Superficies `#ffffff` / `#f7f9fb` / `#eef2f7`. Texto `#14202e` / `#4e5d72` / `#8593a6`. Líneas `rgba(18,34,56,0.11)`.
Acento del producto: `#c9800c` (claro) / `#f7a823` (oscuro).

### Identidad de dominio (cuatro tintas, glifo propio)
| Dominio | Clave | Color claro | Glifo |
|---|---|---|---|
| Composición y nutrición | `C` | `#c9800c` | ● círculo |
| Rendimiento y carga | `R` | `#12876f` | ■ cuadrado |
| Valoración clínica | `K` | `#5b48d8` | ◆ rombo |
| Psicología | `P` | `#c33f6d` | ▲ triángulo |

### Escala semántica (separada de la identidad de dominio; glifo obligatorio)
| Estado | Clave | Glifo | Color claro |
|---|---|---|---|
| Normal | `normal` | ● | `#12876f` |
| Atención | `atencion` | ▲ | `#b8760a` |
| Riesgo | `riesgo` | ■ | `#c0401f` |
| Fuera de rango, clínicamente esperable | `esperable` | ◆ | `#5b48d8` |
| Dato insuficiente / baja confianza | `insuficiente` | ○ + subrayado ondulado | `#b8760a` |
| No medido | `no_medido` | ▨ trama diagonal | sin relleno |

### Espaciado, bordes, movimiento
- Radio: 14 px contenedores, 8–10 px controles, 2 px marcas de gráfico.
- Elevación: borde 1 px + sombra mínima. No mezclar sombras difusas con bordes duros sin criterio.
- Densidad conmutable mediante **multiplicador global** (`--densidad`: 1 cómoda / 0.72 compacta) aplicado al relleno de contenedores y filas.
- Movimiento: un momento orquestado por interacción. Respetar `prefers-reduced-motion`. Ninguna animación retrasa la lectura de un dato clínico.
- Modo claro / oscuro con **paleta de datos calibrada por separado**, no invertida.

## 7. Reglas duras de visualización

1. Paleta daltónica-segura; color nunca como canal único.
2. Etiquetado directo sobre la serie; evitar leyendas separadas cuando sea posible.
3. Sin texto solapado, sin ejes truncados, escalas declaradas en el propio gráfico.
4. Toda serie temporal muestra la **banda de referencia individual** cuando existe, y distingue puntos medidos de interpolados.
5. Los intervalos de confianza son parte del gráfico, no un extra.
6. Huecos como huecos.
7. Cada gráfico responde a **una sola pregunta**, enunciada en su título en lenguaje natural.
8. Densidad alta sí, ruido no: retículas mínimas, sin fondos, sin 3D, sin sombras en las series.
9. Fondo blanco para todo lo exportable.
10. Etiquetas de figuras exportables **en inglés**; interfaz en español.
11. **Alternativa tabular obligatoria** para cada visualización (`<table>` real, accesible, conmutable y presente en el DOM para lector de pantalla).

## 8. Contrato del kernel (`@ah/kernel`) — cópialo tal cual si la carpeta no está presente

```ts
export type Dominio = 'C' | 'R' | 'K' | 'P';
export type Rol = 'atleta' | 'entrenador' | 'nutricionista' | 'medico' | 'psicologo' | 'admin';

export type EstadoDato =
  | 'vacio' | 'primera_vez' | 'cargando' | 'parcial' | 'error'
  | 'sin_permiso' | 'caducado' | 'baja_confianza' | 'no_medido' | 'sin_conexion';

export type EstadoSemantico =
  | 'normal' | 'atencion' | 'riesgo' | 'esperable' | 'insuficiente' | 'no_medido';

export type Origen = 'manual' | 'dispositivo' | 'agregador';

/** Un método es una identidad, no una etiqueta: dos métodos distintos nunca comparten serie. */
export interface Metodo {
  id: string;                 // 'dxa' | 'bia-inbody770' | 'isak-restringido' | 'nirs-vl-distal' ...
  nombre: string;
  sitio?: string;             // NIRS: el sitio forma parte de la identidad del método
  version?: string;
}

export interface Incertidumbre {
  ic95?: [number, number];
  etm?: number;               // error técnico de medida del evaluador
  fuenteEtm?: string;
}

export interface Medicion<T = number> {
  id: string;
  sujetoId: string;
  dominio: Dominio;
  variable: string;           // 'ferritina' | 'ffm' | 'rmssd' ...
  valor: T | null;            // null === no medido. Nunca 0 como sustituto.
  unidad: string;
  incertidumbre?: Incertidumbre;
  metodo: Metodo;
  instrumentoId?: string;
  origen: Origen;
  confianza: 'alta' | 'baja';
  autorId: string;
  fechaMedicion: string;      // ISO. La hora original se conserva aunque se sincronice tarde.
  fechaRegistro: string;
  enmiendaDe?: string;        // apunta a la medición previa; NUNCA se sobrescribe
  versionEsquema: string;
}

export interface RangoReferencia {
  min: number; max: number;
  fuente: string;             // obligatoria
  poblacion: 'general' | 'deportiva';
  deporte?: string;
}

/** Serie temporal segura: los huecos son explícitos y no interpolables. */
export interface PuntoSerie { t: string; medicion: Medicion | null; interpolado: false }
export interface Serie {
  variable: string; unidad: string; metodo: Metodo; dominio: Dominio;
  puntos: PuntoSerie[];
  bandaReferenciaIndividual?: { t: string; min: number; max: number }[];
  pregunta: string;           // título del gráfico en lenguaje natural
}

/** Permisos: el crudo psicológico para entrenador/admin NO es representable. */
export type NivelAcceso = 'ninguno' | 'derivado' | 'crudo';
export type NivelPsicoRestringido = Exclude<NivelAcceso, 'crudo'>;
export interface Permiso<D extends Dominio = Dominio> {
  titularId: string; dominio: D; rol: Rol;
  nivel: D extends 'P' ? NivelPsicoRestringido | NivelAcceso : NivelAcceso;
  concedidoEn: string; revocable: true;
}
export type DerivadoPsicologico = 'verde' | 'ambar' | 'rojo';

export interface EvidenciaChip { etiqueta: string; ruta: string; medicionId?: string; referencia?: string }
export interface Afirmacion {
  texto: string;
  chips: EvidenciaChip[];        // >=1 obligatorio
  rango?: [number, number];
  supuestos: string[];           // >=1 obligatorio
  confianza: 'alta' | 'media' | 'baja';
  procedencia: 'generado' | 'validado';
  validadoPor?: { autorId: string; fecha: string };
}

export interface CursorTemporal { fecha: string; rango: [string, string] }

// Stores globales expuestos por el kernel:
// useCursorTemporal(), useSujeto(), usePermisos(), useSalvaguarda(),
// useDensidad(), useTema(), useConexion()
```

## 9. Convenciones de código

- Nombres de dominio en español (`Medicion`, `sujetoId`, `salvaguardaActiva`); APIs de librerías en su idioma original.
- Ningún componente accede a fixtures directamente: siempre a través de `Repositorio*`.
- Cada componente de datos acepta `estado: EstadoDato` y lo resuelve; prohibido `if (!data) return null`.
- Copy de interfaz: voz activa, minúscula tras la inicial, verbos claros. "Guardar medición" produce "Medición guardada". Los errores explican qué pasó y cómo se arregla, **sin disculparse**. Las pantallas vacías invitan a actuar.
- Todo texto visible pasa por `t('clave')`; el diccionario `es` es la fuente. Las etiquetas de figura exportable usan el diccionario `figEn`.

## 10. Accesibilidad (WCAG 2.2 AA, verificado, no declarado)

Contraste AA, foco visible siempre, navegación completa por teclado incluida la del cursor temporal y el arrastrar-soltar (alternativa por teclado obligatoria), objetivos táctiles ≥44 px, semántica correcta, compatibilidad con lector de pantalla, alternativa tabular por visualización. Cada módulo incluye un test Playwright + axe con **cero violaciones críticas o serias**.

## 11. Salida esperada de cada sesión

Una sola carpeta, autocontenida:

```
NN-nombre/
  README.md              # qué hace, qué RF cubre, cómo se prueba, qué queda fuera
  REQUISITOS.md          # tabla RF-ID → componente → test que lo verifica (trazabilidad IEC 62304)
  DECISIONES.md          # supuestos tomados, ambigüedades del spec y cómo se resolvieron
  src/
    components/
    hooks/
    datos/               # fixtures semilla 42 + Repositorio*
    tipos.ts
    index.ts             # superficie pública del módulo
  tests/
    *.test.tsx
    a11y.spec.ts
  scripts/verifica-invariantes.mjs
```

`verifica-invariantes.mjs` falla el build si detecta: interpolación de nulos, relleno con cero o media, codificación solo por color, valor sin unidad, gráfico sin alternativa tabular, o comparación entre `metodo.id` distintos en la misma serie.

## 12. Definición de terminado (DoD) — se comprueba antes de cerrar la sesión

- [ ] Todos los `RF-*` del bloque implementados y mapeados en `REQUISITOS.md`.
- [ ] Los diez estados del dato resueltos en toda región de datos del módulo.
- [ ] Ningún hueco interpolado; `no_medido` tramado; `baja_confianza` fuera de la serie longitudinal.
- [ ] Ningún valor sin unidad ni sin incertidumbre cuando aplica.
- [ ] Alternativa tabular por visualización.
- [ ] Cursor temporal consumido del kernel, no local.
- [ ] Permisos respetados; bloqueos declarados, no ocultos.
- [ ] `salvaguardaActiva` honrada si el módulo muestra objetivos numéricos.
- [ ] Tests unitarios verdes + axe sin violaciones críticas/serias.
- [ ] `npm run verifica-invariantes` en verde.
- [ ] `DECISIONES.md` lista cada supuesto. **Si algo del spec es ambiguo, lo declaras ahí; no lo resuelves en silencio.**

## 13. Prohibiciones de proceso

- No toques carpetas que no sean la del bloque en curso.
- No simplifiques un requisito sin declararlo. Un requisito omitido en silencio es un fallo de la sesión.
- No generes datos clínicos plausibles sin marcarlos como sintéticos.
- No inventes referencias bibliográficas. Si un umbral necesita fuente y no la tienes, deja `fuente: 'PENDIENTE_VERIFICAR'` y anótalo en `DECISIONES.md`.
- No pidas confirmación para decisiones triviales: decide, documenta, sigue.

**Fin del preámbulo. Ejecuta ahora únicamente el bloque siguiente.**

---
---

# BLOQUE 00 — KERNEL · `00-kernel/`

**Objetivo:** el sustrato del que todo lo demás hereda. Si el kernel es correcto, los módulos no pueden violar las invariantes sin esfuerzo deliberado.

- `RF-KRN-001` Tokens de diseño como CSS custom properties: tipografía, superficie, acento, identidad de dominio, escala semántica, radios, `--densidad`, modo claro/oscuro con **paletas de datos separadas**.
- `RF-KRN-002` Componente `<Glifo estado>` y `<Glifo dominio>`: SVG, no fuente de iconos, con `aria-label` textual.
- `RF-KRN-003` Tipos del §8 implementados con la restricción de permisos psicológicos **verificada en tiempo de compilación**. Incluye un test de tipos (`expectTypeOf`) que demuestra que `Permiso<'P'>` con `nivel: 'crudo'` y `rol: 'entrenador'` no compila.
- `RF-KRN-004` `useCursorTemporal()`: fecha + rango, con `setFecha`, `setRango`, suscripción, y persistencia en URL (`?t=`, `?desde=`, `?hasta=`).
- `RF-KRN-005` `usePermisos()`: resuelve `nivel(dominio, rol)`, devuelve `sin_permiso` de forma declarativa y expone el motivo del bloqueo en texto.
- `RF-KRN-006` `useSalvaguarda()`: bandera global + razón + vía de derivación configurable por país (Chile por defecto).
- `RF-KRN-007` `<ValorMedido>`: renderiza `valor + unidad + IC + ETM + glifo de estado + método/instrumento`. Si `valor === null` renderiza el patrón `no_medido` tramado. **No acepta un número desnudo.**
- `RF-KRN-008` `<DeltaSeguro>`: compara dos mediciones; si `|Δ| < ETM` muestra "sin cambio detectable por encima del error de medida" y **no colorea como cambio**. Si los `metodo.id` difieren, muestra advertencia de incomparabilidad y no calcula delta.
- `RF-KRN-009` Primitivas de gráfico SVG: `<EjeTiempo>` (nunca truncado, escala declarada), `<SerieLinea>` (rompe el trazo en `valor === null`), `<SerieBarras>`, `<BandaIC>`, `<BandaReferenciaIndividual>`, `<MarcaTramada>`, `<EtiquetaDirecta>`.
- `RF-KRN-010` `<Grafico>` contenedor: exige prop `pregunta` (título en lenguaje natural), inyecta la **alternativa tabular** en el DOM y el conmutador gráfico/tabla, y expone `exportar()` con fondo blanco y etiquetas en inglés.
- `RF-KRN-011` `<RegionDato>`: recibe `EstadoDato` y renderiza el patrón correspondiente de los diez. Esqueleto por región, nunca spinner bloqueante.
- `RF-KRN-012` `<ChipEvidencia>`: navega a la ruta del dato original; obligatorio dentro de `<Afirmacion>`.
- `RF-KRN-013` `<AfirmacionIA>`: rechaza en tiempo de ejecución (y de tipos) una afirmación sin chips o sin supuestos. Distinción visual clara entre `generado` y `validado`.
- `RF-KRN-014` `useConexion()` + cola offline: `encolar(medicion)` conserva `fechaMedicion` original, reintenta al recuperar red, expone el tamaño de la cola.
- `RF-KRN-015` `registrarAuditoria(evento)`: consulta, exportación, cambio de permiso, enmienda. Consultable por el titular.
- `RF-KRN-016` `i18n`: `t()`, diccionario `es`, diccionario `figEn` para figuras exportables, y test que falla si hay literal de texto visible fuera de `t()`.
- `RF-KRN-017` Generador de fixtures con **semilla 42**: sujetos, mediciones de los cuatro dominios, huecos deliberados, un caso de baja confianza, un caso de enmienda, un caso de calibración vencida y un caso con salvaguarda activa.
- `RF-KRN-018` `scripts/verifica-invariantes.mjs` con las reglas del §11 del preámbulo, ejecutable como `npm run verifica-invariantes`.

**Anti-requisitos:** no construyas pantallas. No instales librería de charts. No expongas ningún componente que acepte un número sin unidad.

**Aceptación:** una página `/kernel-demo` que muestre cada primitiva en los diez estados del dato; test que verifica que `<SerieLinea>` con un `null` intermedio produce **dos** elementos `<path>` y no uno.

---

# BLOQUE 01 — SHELL · `01-shell/`

**Objetivo:** el contenedor persistente. Navegación, cabecera de sujeto, cursor global, panel de IA, densidad y tema.

- `RF-SHL-001` Navegación persistente agrupada en **Contexto · Dominios · Instrumentos · Gobierno del dato**, con las 13 rutas: `triaje`, `firma`, `atleta`, `registro`, `comp`, `plan`, `rend`, `clin`, `psi`, `disp`, `consent`, `informe`, `estados`.
- `RF-SHL-002` La navegación se adapta al rol activo: cada rol entra por su vista de entrada (atleta→`atleta`, entrenador→`triaje`, nutricionista→`plan`, médico→`clin`, psicólogo→`psi`).
- `RF-SHL-003` **Cabecera de sujeto** siempre visible en contexto de atleta: identidad, deporte/posición, edad, categoría, estado de disponibilidad, alertas activas.
- `RF-SHL-004` La cabecera muestra la **antigüedad de la última medición de cada dominio (C·R·K·P)** con glifo de dominio y estado `caducado` cuando supere el umbral configurado por dominio.
- `RF-SHL-005` Cursor temporal global en la cabecera: selector de fecha y de rango; **cualquier cambio se propaga a todos los módulos**; sincronizado con la URL.
- `RF-SHL-006` Panel del orquestador de IA invocable desde cualquier pantalla, lateral persistente, **con memoria del contexto en que se abrió** (pantalla, sujeto, ventana temporal).
- `RF-SHL-007` Conmutador de densidad (cómoda/compacta) que altera `--densidad` global, y conmutador claro/oscuro con paleta de datos calibrada aparte. Ambos persistidos.
- `RF-SHL-008` Banda persistente de **aviso de producto de apoyo a la decisión**, no descartable permanentemente.
- `RF-SHL-009` Indicador de conexión y de cola offline pendiente, con recuento.
- `RF-SHL-010` Si `salvaguardaActiva`, marca global visible en la shell en todos los roles, incluida la vista del atleta.
- `RF-SHL-011` Navegación completa por teclado: saltar al contenido, mover el cursor temporal con flechas, abrir el panel de IA por atajo, foco visible siempre.
- `RF-SHL-012` Rutas con estado `sin_permiso` se muestran en la navegación **declaradas como bloqueadas**, no ocultas.

**Anti-requisitos:** la shell no contiene lógica de dominio ni fixtures de dominio. No dupliques el estado del cursor.

**Aceptación:** test que cambia la fecha en la shell y verifica que dos módulos simulados reciben el mismo valor sin re-render manual.

---

# BLOQUE 02 — TRIAJE DEL GRUPO · `02-triaje/`

**Objetivo:** que el entrenador vea el estado del grupo en cinco segundos y sepa a quién mirar primero.

- `RF-TRI-001` Tabla del grupo **ordenada por necesidad de atención**, con el criterio de orden declarado y conmutable.
- `RF-TRI-002` Columna por dominio (C·R·K·P) con glifo de dominio + glifo semántico. Nunca solo color.
- `RF-TRI-003` La columna P muestra **exclusivamente el derivado consentido** `verde|ambar|rojo`. Es imposible por tipos renderizar aquí una puntuación.
- `RF-TRI-004` Celdas sin medición reciente: `caducado` con antigüedad en la propia celda. Celdas sin dato: `no_medido` tramado.
- `RF-TRI-005` Semáforo de disponibilidad por atleta con el **porqué** a un clic: lista de señales que lo determinan, cada una con chip navegable.
- `RF-TRI-006` Filtros por categoría, posición, alerta activa y antigüedad del dato; conteo de la selección siempre visible.
- `RF-TRI-007` Fila de atleta con `salvaguardaActiva` marcada y **sin ninguna cifra de composición corporal** visible en la tabla.
- `RF-TRI-008` Densidad alta real: fila compacta legible, retícula mínima, sin cebra decorativa.
- `RF-TRI-009` Selección de atleta lleva a `firma` conservando el cursor temporal.
- `RF-TRI-010` Alternativa tabular ya es la vista nativa; añade exportación CSV con procedencia y método por columna.
- `RF-TRI-011` Estado `parcial` del grupo: nombra cuántos atletas y qué dominios faltan, no promedia el grupo sobre los presentes sin declararlo.

**Anti-requisitos:** ningún ranking motivacional, ninguna puntuación única compuesta que colapse los cuatro dominios en un número sin mostrar sus entradas.

---

# BLOQUE 03 — VISTA INTEGRADA · "LA PLANCHA" · `03-firma/`

**Objetivo:** el elemento firma del producto. Cuatro dominios, un eje temporal, evidencia navegable.

- `RF-FIR-001` Cuatro planchas apiladas sobre **el mismo eje temporal**, alineadas al píxel, con eje compartido y una sola escala de tiempo declarada:
  1. **Carga externa** (u.a.), barras por semana.
  2. **Disponibilidad energética** (kcal/kg FFM), línea con banda de incertidumbre y **umbral declarado junto a su supuesto**.
  3. **Ferritina** (ng/mL), puntos medidos con marcador propio; **tramos sin medición dibujados tramados**, jamás interpolados.
  4. **Disponibilidad psicológica**, derivado consentido en bandas verde/ámbar/rojo.
- `RF-FIR-002` Cursor temporal **arrastrable y clicable**; su valor **es** el estado global del kernel, no una copia.
- `RF-FIR-003` Lectura numérica bajo el gráfico con el valor de cada dominio **en la posición del cursor**, con su incertidumbre y su glifo de estado; `no_medido` cuando no hay dato en esa fecha.
- `RF-FIR-004` **Vínculos de evidencia:** al situar el cursor sobre un evento marcado, se trazan enlaces curvos entre señales que co-ocurren en distintas planchas.
- `RF-FIR-005` Los vínculos son **conmutables** y **cada extremo es navegable al dato original** (chip → ruta del módulo de origen con la fecha ya fijada).
- `RF-FIR-006` Plancha psicológica en estado `sin_permiso`: se dibuja el carril **declarando el bloqueo** y ofreciendo solicitar acceso al titular. No desaparece.
- `RF-FIR-007` Días sin carga externa medible (p. ej. piscina) se marcan como **ausencia declarada**, no como cero.
- `RF-FIR-008` Cada plancha lleva su pregunta en lenguaje natural como título y su método/instrumento a la vista.
- `RF-FIR-009` Alternativa tabular: una tabla con una fila por fecha y una columna por dominio, con estado y método.
- `RF-FIR-010` Exportación de la figura con fondo blanco y **etiquetas en inglés**, incluyendo el pie con supuestos del umbral de disponibilidad energética.
- `RF-FIR-011` Navegación por teclado del cursor (flechas = un día, mayúsculas+flechas = una semana) con anuncio en `aria-live` del valor bajo el cursor.
- `RF-FIR-012` Rendimiento: 3 años de datos diarios se desplazan sin caída perceptible; el trazo clínico se pinta antes que los vínculos decorativos.

**Anti-requisitos:** no superpongas los cuatro dominios en un solo eje Y. No normalices los cuatro a z-scores para "que quepan". No dibujes una línea de tendencia sobre la ferritina.

---

# BLOQUE 04 — INICIO DEL ATLETA · `04-atleta/`

**Objetivo:** claridad y acción de hoy. Móvil, baja densidad.

- `RF-ATL-001` Vista móvil primero: qué toca hoy (sesión prescrita, comidas, registros pendientes) en una sola pantalla sin scroll horizontal.
- `RF-ATL-002` Estado propio en lenguaje llano, sin puntuación compuesta ni gamificación.
- `RF-ATL-003` Comidas del día marcables; pauta de hidratación visible.
- `RF-ATL-004` Con `salvaguardaActiva`: **ausencia total de objetivos numéricos** (peso, grasa, kcal objetivo) y vía de derivación visible.
- `RF-ATL-005` Acceso a `registro` en un toque, con objetivos táctiles ≥44 px.
- `RF-ATL-006` Acceso al propio registro de auditoría y a la matriz de consentimiento desde la vista del atleta.
- `RF-ATL-007` Recordatorio de visibilidad: quién puede ver qué, mostrado **cada vez** que el atleta va a registrar dato psicológico.
- `RF-ATL-008` Funciona sin conexión: lo registrado hoy queda en cola con su hora original y el atleta lo ve.
- `RF-ATL-009` Sin rachas, sin insignias, sin felicitaciones por buen ánimo, sin emojis de humor.
- `RF-ATL-010` Estado `vacio` de primera vez: explica qué se va a medir y para qué **antes** de pedir nada.

---

# BLOQUE 05 — REGISTRO RÁPIDO · `05-registro/`

**Objetivo:** autorregistro completo en menos de 60 s, en pista, gimnasio o piscina.

- `RF-REG-001` Formulario de sesión: sRPE, duración, bienestar, sueño, dolor/molestia con localización. **Menos de 60 s medidos en test E2E.**
- `RF-REG-002` Registro diario psicológico en **menos de 30 s**, con recordatorio de visibilidad antes de enviar.
- `RF-REG-003` Cada campo declara su instrumento y versión de escala.
- `RF-REG-004` Guardado offline con cola: confirma "medición guardada, se enviará al recuperar conexión", **conservando la hora original**.
- `RF-REG-005` Marcar **ausencia declarada** como opción de primera clase ("hoy piscina: sin carga externa medible"), nunca dejar en cero.
- `RF-REG-006` Corrección de un registro previo genera **enmienda**: el valor anterior permanece consultable y visible como historial.
- `RF-REG-007` Objetivos táctiles ≥44 px, entrada numérica con teclado adecuado, uso con una mano, alto contraste bajo sol.
- `RF-REG-008` Copy de confirmación en voz activa: "Medición guardada". Errores que explican qué pasó y cómo se arregla.
- `RF-REG-009` Si `salvaguardaActiva`, el registro **no** solicita ni muestra peso ni objetivos calóricos.
- `RF-REG-010` Toda entrada manual queda marcada `origen: 'manual'` y **no es sobrescribible por dato de dispositivo**.

---

# BLOQUE 06 — COMPOSICIÓN CORPORAL · `06-composicion/`

**Objetivo:** portar el módulo ya construido (`BodyComposition (7).html`) al kernel, conservando sus patrones, que el resto de la plataforma hereda.

- `RF-CMP-001` Antropometría ISAK: perfil restringido y completo, con evaluador, nivel ISAK y **ETM del evaluador** almacenado y mostrado.
- `RF-CMP-002` Bioimpedancia con **vector BIVA** y elipses de tolerancia (50/75/95 %), con población de referencia declarada.
- `RF-CMP-003` DXA: masa grasa, magra, DMO, Z-score, con instrumento y fecha de calibración.
- `RF-CMP-004` Fraccionamiento en masas (Kerr-Ross y Poortmans) con la ecuación y sus supuestos a un clic.
- `RF-CMP-005` Somatotipo de Heath-Carter con somatocarta; trayectoria longitudinal con puntos medidos distinguidos.
- `RF-CMP-006` Índices derivados FFMI, FMI, ICT; **fórmula y entradas a un clic**, incluyendo recuento de entradas faltantes.
- `RF-CMP-007` **Comparación entre métodos bloqueada por código**: DXA, BIA y pliegues son series separadas con advertencia visible; el conmutador de método no funde series.
- `RF-CMP-008` Todo valor con `valor + banda de error + ETM`. Diferencia < ETM ⇒ "sin cambio detectable", sin color de cambio.
- `RF-CMP-009` Serie longitudinal que **excluye** los puntos `baja_confianza` (visibles pero fuera de la serie) y **no interpola** huecos.
- `RF-CMP-010` Salvaguarda: sin objetivos de peso/grasa como meta motivacional; con `salvaguardaActiva` se ocultan los objetivos numéricos y aparece la vía de derivación chilena.
- `RF-CMP-011` Trazabilidad completa por medición: evaluador, instrumento, fecha, versión de protocolo; correcciones como enmienda.
- `RF-CMP-012` Alternativa tabular y exportación con fondo blanco y etiquetas en inglés.

**Anti-requisitos:** ni una sola meta de grasa corporal presentada como logro. Ningún "objetivo" con barra de progreso.

---

# BLOQUE 07 — PLAN NUTRICIONAL · `07-plan-nutricional/`

**Objetivo:** cinco áreas en pestañas. Es el módulo más denso: trátalo como cinco submódulos con un contrato común.

### a. Requerimiento
- `RF-NUT-001` GER por **Cunningham sobre FFM medida**, nunca estimada por peso. Si no hay FFM medida, el módulo declara que no puede calcular; no estima en silencio.
- `RF-NUT-002` Factor de actividad y gasto de sesión por día de la semana, derivados de GPS + FC, con su método visible.
- `RF-NUT-003` GET del día con **intervalo heredado** del error de la FFM y del gasto de sesión (propagación de incertidumbre implementada, no decorativa).
- `RF-NUT-004` Distribución de macros contra la carga real: CHO 5–8 g/kg según carga del día, proteína 1,8 g/kg constante, grasa por resto. La regla de asignación es visible y editable por el nutricionista.
- `RF-NUT-005` Aviso permanente: **el GET no es un objetivo de ingesta**. La disponibilidad energética se calcula sobre la ingesta **registrada**, no sobre el plan.

### b. Plan semanal
- `RF-NUT-006` Rejilla 7 días × 5 tiempos (desayuno, media mañana, pre/post entreno, almuerzo, cena).
- `RF-NUT-007` Asignación por **arrastrar y soltar** desde el catálogo **y** por selección de celda destino + clic en el platillo. Ambas rutas obligatorias (la segunda es la alternativa accesible).
- `RF-NUT-008` Retirar un platillo colocado con un clic sobre él, con deshacer.
- `RF-NUT-009` Total diario comparado con el GET del día, con estado **por color y por texto**.
- `RF-NUT-010` **Generador de dieta automática** que llena la semana según objetivo calórico y carga del día; declara su regla y permite revertir.
- `RF-NUT-011` **Lista de compras derivada** del plan, con cantidades agregadas por ingrediente y exportable.
- `RF-NUT-012` **Catálogo de plantillas** de dieta reutilizables entre atletas del mismo perfil, con autoría y fecha.

### c. Alimentos y platillos
- `RF-NUT-013` Base editable por porción con kcal, proteína, carbohidrato y grasa.
- `RF-NUT-014` Cada platillo declara su **fuente de composición** (tabla nacional, USDA, etiqueta del fabricante) y si fue editado localmente.
- `RF-NUT-015` Un platillo editado **deja de heredar** la tabla de composición y se marca como local de forma permanente y visible.

### d. Hidratación y suplementos
- `RF-NUT-016` Tasa de sudoración calculada de peso pre/post e ingesta durante la sesión; porcentaje de reposición visible con su incertidumbre.
- `RF-NUT-017` Suplementación clasificada por marco **AIS A/B/C/D**; el nivel tiene **forma y posición propias**, no solo color.
- `RF-NUT-018` Grupos C y D se muestran con su **ausencia de evidencia escrita al lado**, no ocultos. D incluye alerta antidopaje y **bloqueo** de asignación.

### e. Adherencia
- `RF-NUT-019` Barras por día del porcentaje de plan registrado. La interfaz declara **"registrado ≠ ingerido"**.
- `RF-NUT-020` Días sin registro **tramados, nunca cero**, y excluidos del promedio salvo declaración explícita.
- `RF-NUT-021` Vista del atleta en móvil: comidas del día marcables, pauta de hidratación y **ausencia de objetivos numéricos mientras la salvaguarda esté activa**.

**Anti-requisitos:** ninguna cuenta atrás de calorías restantes, ningún "te quedan X kcal", ninguna racha de adherencia.

---

# BLOQUE 08 — RENDIMIENTO Y CARGA · `08-rendimiento/`

- `RF-REN-001` Carga externa (GPS/LPS: distancia, alta velocidad, aceleraciones, carga mecánica) e interna (sRPE, TRIMP, FC), con instrumento y frecuencia de muestreo declarados.
- `RF-REN-002` Planificación en microciclo, mesociclo y temporada, con **prescrito / ejecutado / desviación distinguidos visualmente en todas las vistas** (no solo por color: posición y forma).
- `RF-REN-003` Testing de fuerza: 1RM estimado (con ecuación y su error), perfil fuerza-velocidad, CMJ/SJ, RSI, asimetrías.
- `RF-REN-004` Testing de velocidad, resistencia, cambio de dirección y rango de movimiento, cada uno con su protocolo y versión.
- `RF-REN-005` Monitorización HRV: RMSSD con ventana móvil y **banda de referencia individual derivada del histórico del sujeto, no poblacional**; la banda declara cuántos días la sostienen.
- `RF-REN-006` FC de reposo, bienestar autorreportado y sueño en el mismo eje temporal.
- `RF-REN-007` **Asimetrías**: representación bilateral con el error del test marcado. Una asimetría por debajo del error **no se presenta como hallazgo ni se colorea como alarma**.
- `RF-REN-008` **Métricas compuestas**: fórmula y entradas a un clic, incluyendo el **recuento de entradas faltantes** y el efecto de esas ausencias.
- `RF-REN-009` **ACWR** acompañado en la propia interfaz de sus limitaciones metodológicas: sensibilidad a la ventana, ausencia de validación causal, dependencia de un sRPE incompleto. Etiquetado explícito: **no es un umbral de lesión**.
- `RF-REN-010` Días sin carga externa medible marcados como ausencia declarada; nunca cero, nunca promediados.
- `RF-REN-011` Vista de equipo de triaje ordenada por necesidad de atención (consume el mismo criterio que el módulo 02, no lo duplica).
- `RF-REN-012` Alternativas tabulares y exportación en inglés con fondo blanco.

**Anti-requisitos:** ningún semáforo de ACWR con umbral fijo presentado como riesgo de lesión. Ninguna predicción de lesión.

---

# BLOQUE 09 — VALORACIÓN CLÍNICA · `09-clinica/`

- `RF-CLI-001` Reconocimiento pre-participación: anamnesis, exploración, ECG con criterios internacionales, ecocardiografía, espirometría.
- `RF-CLI-002` Dictamen **apto / apto con condiciones / no apto**, con firma, fecha de emisión y **fecha de caducidad**; la caducidad es visible en la cabecera de sujeto.
- `RF-CLI-003` Analítica en paneles seriados con **rangos de referencia específicos de población deportiva cuando existan, marcados como tales**, y su fuente.
- `RF-CLI-004` **Patrón de valor de laboratorio** (componente reutilizable): valor, unidades, rango de referencia con fuente, delta respecto al previo, estado con glifo, y trazabilidad completa (laboratorio, instrumento, autor, fecha).
- `RF-CLI-005` Estado **"fuera de rango pero clínicamente esperable en este deporte"** como categoría propia (`esperable`, glifo ◆), visualmente distinta de riesgo.
- `RF-CLI-006` **Trazabilidad visible** por dato: autor, fecha, instrumento y versión. Las correcciones se muestran como **enmienda**, no sobrescriben, y el valor anterior permanece consultable.
- `RF-CLI-007` Lesiones con codificación estándar **OSTRC-H2 / consenso IOC**: mecanismo, tejido, gravedad, días perdidos, recidiva.
- `RF-CLI-008` **Línea de tiempo de lesiones cruzada con la carga de entrenamiento en el mismo eje temporal**, compartiendo cursor con `firma` y `rend`.
- `RF-CLI-009` Retorno al juego por fases, con criterios cumplidos/pendientes y **decisión compartida documentada** (quién, cuándo, con qué desacuerdos registrados).
- `RF-CLI-010` Medicación, alergias, vacunas y autorizaciones de uso terapéutico, con vigencia.
- `RF-CLI-011` **Salud femenina como dominio clínico de primer nivel**: ciclo menstrual, anticoncepción hormonal, síntomas; integrada en el eje temporal común, no como pestaña secundaria.
- `RF-CLI-012` **Escalado de valores críticos**: ante un valor crítico la interfaz notifica al profesional responsable **sin depender de que alguien abra la aplicación** (canal externo simulado + registro del escalado y su acuse).
- `RF-CLI-013` Toda serie clínica distingue medido de interpolado y no conecta a través de ausencias.

**Anti-requisitos:** la IA no emite el apto, no diagnostica y no prescribe. Ningún valor de laboratorio sin fuente de su rango.

---

# BLOQUE 10 — PSICOLOGÍA Y SALUD MENTAL · `10-psicologia/`

> Módulo de máxima sensibilidad. Si dudas entre dos opciones, elige la más sobria y la más privada.

- `RF-PSI-001` Cribado con herramientas validadas: SMHAT-1, PHQ-9, GAD-7, ABQ, RESTQ-Sport, POMS y escalas de sueño, con **instrumento, versión y fecha junto a cada resultado**.
- `RF-PSI-002` **Vía de riesgo (crítico):** cuando un cribado detecta riesgo, se activa una **pantalla dedicada antes de mostrar cualquier resultado numérico**. Sin métricas, sin gráficos. Contacto humano identificado, línea local configurable por país (Chile por defecto) y contacto de confianza registrado.
- `RF-PSI-003` En la vía de riesgo, **el asistente de IA no gestiona la situación**: escala a un profesional identificado y el escalado consta en el registro.
- `RF-PSI-004` Habilidades psicológicas, registro diario en <30 s, seguimiento de intervención y contexto de carrera.
- `RF-PSI-005` **Tono sobrio.** Sin emojis de humor, sin gamificación, sin rachas, sin felicitaciones por buen ánimo. **Sentirse bien no se premia.**
- `RF-PSI-006` Series de ánimo **sin lenguaje de rendimiento**: no hay objetivo, ni récord, ni "peor semana", ni "mejor racha". Los huecos se dibujan como huecos.
- `RF-PSI-007` **Recordatorio de visibilidad repetido en cada registro**, no una sola vez en el alta: quién verá qué, exactamente.
- `RF-PSI-008` El único derivado exportable fuera del dominio es `verde|ambar|rojo`, y solo si hay consentimiento vigente. Implementado por tipos, no por condicional.
- `RF-PSI-009` Notas de sesión visibles solo para el psicólogo y el titular; cada acceso queda en el registro de auditoría del titular.
- `RF-PSI-010` Vista del atleta sobre sus propios datos, con exportación y eliminación por el titular.
- `RF-PSI-011` Estados del dato completos: un cuestionario no respondido es `no_medido` tramado, nunca cero ni "normal".

**Anti-requisitos:** ninguna puntuación psicológica en un gráfico compartido con carga o composición. Ningún resultado numérico visible antes de resolver la vía de riesgo.

---

# BLOQUE 11 — DISPOSITIVOS E INSTRUMENTOS · `11-dispositivos/`

Instrumentos contemplados: Polar H10 (banda, FC latido a latido/RR/RMSSD, 1000 Hz) · Polar Vantage V3 (reloj, FC óptica/sueño/Nightly Recharge, 1 Hz) · Moxy Monitor 5 (NIRS, SmO₂/THb/saturación local, 2 Hz) · InBody 770 (BIA multifrecuencia, R/Xc/ángulo de fase/ACT/ICW-ECW, por medición) · Hologic Horizon A (DXA, masa grasa/magra/DMO/Z-score, por estudio) · Catapult Vector S7 (GPS+acelerometría, distancia/alta velocidad/aceleraciones, 10 Hz) · VALD ForceDecks (plataformas, CMJ/RSI/asimetría, 1000 Hz) · Apple Health / Google Fit (agregador, pasos/sueño/FC reposo, variable).

- `RF-DIS-001` **Correspondencia de campos explícita**: cada canal del dispositivo se declara mapeado a una variable concreta del expediente. **Un canal sin instrumento declarado no entra al expediente.** Editor de mapeo con validación.
- `RF-DIS-002` **El dato de dispositivo no sobrescribe el manual.** Conviven, marcados por origen.
- `RF-DIS-003` **Resolución de conflictos**: cuando dos fuentes aportan el mismo canal en la misma sesión, **no se promedian**. Se ofrecen tres salidas: fuente preferida por protocolo, la alternativa, o conservar ambas marcando la sesión como `baja_confianza`.
- `RF-DIS-004` **Calibración como bloqueo**: una calibración vencida **bloquea la entrada de ese canal** hasta registrar la nueva; el bloqueo se declara en el módulo de origen del dato.
- `RF-DIS-005` **Sitio de medición como método**: en NIRS, dos series con sitios distintos **no son comparables** y se separan como métodos distintos (`Metodo.sitio` forma parte de la identidad).
- `RF-DIS-006` **Cola sin conexión** propia del dispositivo, que envía al recuperar conexión **conservando la hora original de la medición**.
- `RF-DIS-007` **Ausencia declarada**: los días de piscina no tienen carga externa medible; se marcan como tales, no en cero.
- `RF-DIS-008` **Fuentes no trazables**: los agregadores de wearables (Apple Health / Google Fit) aportan contexto y **no pueden sostener una decisión clínica ni entrar en un informe**. Marcados por tipo y excluidos del módulo 13 por construcción.
- `RF-DIS-009` Panel de estado por dispositivo: última sincronización, versión de firmware, estado de calibración con fecha de vencimiento, canales activos y bloqueados.
- `RF-DIS-010` Registro de auditoría de sincronizaciones y de resoluciones de conflicto, con autor de la decisión.

---

# BLOQUE 12 — CONSENTIMIENTO · `12-consentimiento/`

- `RF-CON-001` Matriz **dominio × rol** con nivel `ninguno | derivado | crudo`, operada por el titular.
- `RF-CON-002` Las celdas `crudo` para psicología × {entrenador, admin/dirección técnica} están **estructuralmente bloqueadas**: no son seleccionables **y no son representables en el modelo de datos**. Se muestran con un patrón de bloqueo estructural distinto del de "deshabilitado".
- `RF-CON-003` Explicación por celda: qué verá exactamente ese rol con ese nivel, con ejemplo concreto renderizado.
- `RF-CON-004` **Revocación en un clic** por el titular, con efecto inmediato en todas las vistas y confirmación sobria.
- `RF-CON-005` **Registro de auditoría visible para el titular**: quién consultó qué y cuándo, filtrable, exportable.
- `RF-CON-006` Consentimiento informado **por dominio y por rol**, con versión del texto consentido, fecha y renovación.
- `RF-CON-007` **Exportación y eliminación por el titular** (GDPR / Ley 21.719), con confirmación de alcance y constancia del ejercicio del derecho.
- `RF-CON-008` Minimización: el módulo declara qué datos se recogen, para qué finalidad y cuánto se conservan.
- `RF-CON-009` Solicitud de acceso: un profesional bloqueado puede solicitar acceso al titular; la solicitud llega, se puede rechazar sin justificación y queda registrada.
- `RF-CON-010` Menores de edad y representación legal contemplados en el modelo de titularidad.

---

# BLOQUE 13 — INFORME EXPORTABLE · `13-informe/`

- `RF-INF-001` Compositor de informe por secciones, con selección de dominios, ventana temporal (heredada del cursor) y destinatario.
- `RF-INF-002` **Filtro de permisos aplicado a la exportación**: un dominio sin consentimiento no se exporta y **se declara su ausencia en el informe**, no se omite en silencio.
- `RF-INF-003` Ninguna sección puede sostenerse en **fuentes no trazables** (agregadores de wearables): bloqueado por construcción, con explicación.
- `RF-INF-004` Todas las figuras se exportan con **fondo blanco y etiquetas en inglés**, a 600 ppp, sin leyendas embebidas cuando el etiquetado directo sea posible.
- `RF-INF-005` Cada valor del informe lleva unidad, incertidumbre, método, instrumento, autor y fecha.
- `RF-INF-006` El contenido **generado por IA** se marca visiblemente como tal y requiere validación humana explícita, con nombre y fecha, antes de poder incluirse como validado.
- `RF-INF-007` Pie permanente: producto de **apoyo a la decisión**, no dispositivo diagnóstico; versión de la plataforma y de los protocolos usados.
- `RF-INF-008` Salida a PDF e impresión con paginación correcta, sin cortes de figura y con tabla de datos anexa por cada figura.
- `RF-INF-009` Cada exportación queda en el registro de auditoría del titular.
- `RF-INF-010` Plantillas de informe por destinatario (federación, médico externo, atleta) con distinto grado de detalle y **la misma trazabilidad**.

---

# BLOQUE 14 — ESTADOS DEL DATO · `14-estados/`

**Objetivo:** pantalla de referencia del sistema. Es el banco de pruebas visual y el contrato vivo del kernel. Constrúyelo pronto.

- `RF-EST-001` Los **diez estados** del §3 del preámbulo, cada uno con: nombre, comportamiento exigido, ejemplo renderizado real (no captura) y el componente del kernel que lo implementa.
- `RF-EST-002` Cada estado se muestra en **tres contextos**: valor suelto, celda de tabla y serie temporal.
- `RF-EST-003` Comparación lado a lado obligatoria de **"no medido" vs. "medido y normal"**, con el test que lo verifica enlazado.
- `RF-EST-004` Demostración de `baja_confianza`: valor visible, marcado, y **excluido de la serie longitudinal** (se ve el punto fuera del trazo).
- `RF-EST-005` Demostración de `sin_permiso`: sección declarada, no escondida, con la ruta de solicitud.
- `RF-EST-006` Demostración de `sin_conexion`: cola con dos elementos y su **hora original conservada** tras sincronizar.
- `RF-EST-007` Conmutadores de densidad, tema y `prefers-reduced-motion` sobre todos los ejemplos a la vez.
- `RF-EST-008` La pantalla es la **fuente de verdad** de los patrones: cada ejemplo importa el componente real del kernel, nunca una copia local.

---

# BLOQUE 15 — IA: CUATRO ESPECIALISTAS Y UN ORQUESTADOR · `15-ia/`

## Reglas comunes (aplican a los cinco)
- `RF-IA-001` Cada afirmación lleva un **chip navegable** al dato y a la referencia que la sustentan. **Sin fuente visible, no hay afirmación**: el componente rechaza renderizar una afirmación sin chips.
- `RF-IA-002` Toda respuesta incluye **rango, supuestos y nivel de confianza**. **Nunca una cifra desnuda.**
- `RF-IA-003` Prohibido presentar predicciones como certezas: toda afirmación probabilística lleva calibración e intervalo, y la interfaz permite **ver el rendimiento histórico del modelo**.
- `RF-IA-004` Distinción visual clara entre contenido **generado** y contenido **validado por un humano**, con autoría y fecha de la validación.

## Límites por asistente (implementar como restricciones, no como instrucciones de prompt)
| Asistente | Puede | No puede |
|---|---|---|
| Nutrición y composición | Interpretar cambios longitudinales, señalar si un cambio supera el error de medida, contextualizar contra referencias del deporte, proponer estrategias | Prescribir dietas cerradas, diagnosticar trastornos alimentarios |
| Rendimiento y carga | Explicar desviaciones prescrito/ejecutado, proponer ajustes con alternativas y compensaciones explícitas | Predecir lesiones como certeza |
| Valoración clínica | Resumir el expediente, señalar tendencias, preparar borradores de informe, verificar criterios de RTP contra protocolo | Diagnosticar, prescribir, emitir el apto |
| Psicología del deporte | Psicoeducación, preparación de sesión, práctica de habilidades, síntesis de tendencias para el psicólogo | Hacer terapia, interpretar clínicamente de forma autónoma, gestionar una situación de riesgo |
| Orquestador transversal | Cruzar dominios respetando permisos, emitir hipótesis con cadena de evidencia | Concluir; omitir en silencio un dominio bloqueado |

- `RF-IA-005` Los límites se implementan como **guardas de código verificadas por test** (una salida que contenga prescripción cerrada o dictamen de aptitud no se renderiza), no como texto de instrucción.

## Orquestador — tres estados obligatorios
- `RF-IA-006` **Hipótesis con evidencia** (salida por defecto). Ejemplo canónico a reproducir: *"la caída de velocidad de las últimas tres semanas coincide con ferritina descendente y disponibilidad energética estimada por debajo del umbral; el estado de ánimo no muestra cambio"*, con **cada elemento como chip navegable al dato original**.
- `RF-IA-007` **"Los datos no bastan."** Enumera **qué falta y cuánto haría falta** para responder. Diseñado con el mismo cuidado visual que una respuesta completa: no es un error ni un vacío.
- `RF-IA-008` **Dominio bloqueado por consentimiento.** Lo declara explícitamente ("no puedo consultar datos psicológicos para este atleta") **en lugar de omitirlo en silencio**, y ofrece solicitar acceso al titular.
- `RF-IA-009` Patrón de conversación: panel lateral persistente, **contexto anclado** (atleta y ventana temporal visibles y editables), sugerencias iniciales específicas del módulo desde el que se abrió, historial por sujeto.
- `RF-IA-010` **Insertar la respuesta en un informe** con un clic, arrastrando su procedencia (`generado`) y sus chips de evidencia al módulo 13.
- `RF-IA-011` El orquestador nunca ve el crudo psicológico si no hay consentimiento: la restricción se aplica en la capa de datos, no en el prompt.
- `RF-IA-012` Panel de **rendimiento histórico del modelo**: calibración, intervalo y tasa de acierto por tipo de afirmación, accesible desde cualquier afirmación probabilística.

**Anti-requisitos:** ningún resumen ejecutivo sin chips. Ningún "probablemente" sin intervalo. Ninguna gestión autónoma de una situación de riesgo psicológico.

---
---

# CIERRE — Criterio de éxito del conjunto

> El diseño está bien si un director de rendimiento de una federación, un médico del deporte y un psicólogo clínico lo miran y **cada uno reconoce su propio oficio bien representado**, y ninguno de los tres siente que su dominio ha sido reducido a widgets para el dominio de otro.

Úsalo como test final de cada módulo: ¿el especialista de ese dominio lo firmaría?

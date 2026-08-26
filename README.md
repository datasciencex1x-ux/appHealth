# A-Health

Plataforma integrada de salud y rendimiento humano para un centro médico-deportivo
con población clínica.

> **A-Health es un producto de apoyo a la decisión. No es un dispositivo
> diagnóstico y no sustituye el criterio de un profesional sanitario.**
> Todos los datos de esta implementación son sintéticos, generados con semilla
> fija. No corresponden a ninguna persona real.

## Qué es

Dieciséis módulos que comparten un kernel: un contrato de tipos, diez estados
del dato y un sistema de figuras propias. La aplicación no está construida para
que los datos se vean bien, sino para que **no puedan mentir**: un hueco se
dibuja como hueco, un valor sin unidad no compila, una serie no mezcla métodos
y un dominio bloqueado se declara en vez de desaparecer.

```bash
npm install
npm run dev          # http://localhost:5173
npm run verifica     # tipos + invariantes + trazabilidad + 417 tests
npm run test:e2e     # accesibilidad con axe y flujos, escritorio y móvil
```

## Cómo está organizado

| Módulo | Ruta | Qué resuelve |
|---|---|---|
| [`00-kernel`](./00-kernel) | `/kernel-demo` | contrato de tipos, estados del dato, figuras, repositorios |
| [`01-shell`](./01-shell) | — | navegación, cursor temporal único, bandas permanentes |
| [`02-triaje`](./02-triaje) | `/triaje` | quién necesita atención primero, y por qué |
| [`03-firma`](./03-firma) | `/firma` | cuatro dominios sobre un solo eje temporal |
| [`04-atleta`](./04-atleta) | `/atleta` | qué le toca hoy a la persona |
| [`05-registro`](./05-registro) | `/registro` | sesión y estado diario en menos de un minuto |
| [`06-composicion`](./06-composicion) | `/comp` | antropometría, bioimpedancia, DXA y derivados |
| [`07-plan-nutricional`](./07-plan-nutricional) | `/plan` | requerimiento, plan, alimentos, hidratación, adherencia |
| [`08-rendimiento`](./08-rendimiento) | `/rend` | carga externa e interna, testing, monitorización |
| [`09-clinica`](./09-clinica) | `/clin` | reconocimiento, analítica, lesiones, retorno al juego |
| [`10-psicologia`](./10-psicologia) | `/psi` | cribado, seguimiento, habilidades |
| [`11-dispositivos`](./11-dispositivos) | `/disp` | mapeo de canales, calibración, conflictos |
| [`12-consentimiento`](./12-consentimiento) | `/consent` | matriz de permisos, auditoría, derechos |
| [`13-informe`](./13-informe) | `/informe` | composición, permisos y trazabilidad de la exportación |
| [`14-estados`](./14-estados) | `/estados` | pantalla de referencia del sistema |
| [`15-ia`](./15-ia) | panel lateral | cuatro especialistas y un orquestador |

Cada módulo tiene su `README.md`, su `REQUISITOS.md` (generado) y su
`DECISIONES.md`.

## Las decisiones que definen el producto

### El hueco es un hueco

`PuntoSerie.interpolado` es del tipo literal `false`. No hay forma de escribir
un punto interpolado, así que no hay forma de que una línea cruce una ausencia
como si allí hubiera habido una medición. `valorDe()` lanza sobre un hueco, de
modo que ningún módulo necesita escribir `?? 0`.

### El cortafuegos psicológico es de tipos

`NivelPermitido<D, R>` y el union distribuido `PermisoRegistrado` hacen que
`{dominio: 'P', rol: 'entrenador', nivel: 'crudo'}` **no sea representable**,
ni siquiera dentro de un array. No es una comprobación que se pueda olvidar en
una rama nueva: es una combinación que el compilador rechaza, y hay un test de
tipos que falla si alguien la hace posible.

### Lo bloqueado se declara

Un dominio sin consentimiento no desaparece del informe: aparece como ausencia
declarada, con su motivo. El orquestador de IA dice «no puedo consultar datos
psicológicos de esta persona» en vez de callar. Omitir en silencio hace creer
al lector que allí no hay nada, que es peor que el bloqueo.

### Los límites de la IA son código

Los cuatro especialistas y el orquestador no reciben instrucciones sobre lo que
no deben decir: su salida pasa por `evaluarSalida()` antes de renderizarse, y
una prescripción cerrada, un diagnóstico o un dictamen de aptitud **no se
muestran**. Hay un test por guarda. Un prompt se puede eludir; una guarda
verificada, no.

### Un linter que rompe el build

`scripts/verifica-invariantes.mjs` implementa diez reglas: interpolación de
nulos, relleno con media o cero, codificación solo por color, valor sin unidad,
figura sin alternativa tabular, `Serie` construida a mano, texto fuera de
`t()`, objetivo numérico sin salvaguarda, módulo que no resuelve los estados del
dato y curvas suavizadas sobre datos medidos. Las exenciones existen, pero se
declaran con `invariante-ok: <razón>` y el informe dice cuántas hay y dónde. El
propio linter tiene tests.

### Trazabilidad derivada, no escrita

Los 192 requisitos del spec están anclados con su identificador en el código que
los implementa y en el test que los verifica.
`scripts/genera-requisitos.mjs` **deriva** el `REQUISITOS.md` de cada módulo de
esas anclas y falla si alguno se queda sin implementación o sin prueba. La
trazabilidad no puede quedarse atrás sin romper el build.

## Verificación

```bash
npm run typecheck             # TypeScript estricto, incluidos tests de tipos
npm run verifica-invariantes  # las diez reglas, con sus exenciones declaradas
npm run verifica-requisitos   # los 192 RF, con implementación y test
npm run test                  # 417 tests unitarios y de integración
npm run test:e2e              # axe sin violaciones críticas ni serias
npm run pendientes            # fuentes marcadas PENDIENTE_VERIFICAR
```

## Pila

Vite · React 18 · TypeScript estricto · Zustand · TanStack Query · figuras SVG
propias sobre `d3-scale` y `d3-shape` · CSS custom properties y CSS Modules ·
Vitest y Testing Library · Playwright y `@axe-core/playwright`.

Sin librerías de gráficos de alto nivel, sin Tailwind y sin CSS-in-JS: las
razones están en [`DECISIONES.md`](./DECISIONES.md).

## Documentos

- [`REQUISITOS.md`](./REQUISITOS.md) — los 192 requisitos y su cobertura
- [`DECISIONES.md`](./DECISIONES.md) — supuestos y ambigüedades resueltas
- [`docs/ESPECIFICACION.md`](./docs/ESPECIFICACION.md) — el spec de partida

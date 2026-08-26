# Requisitos · A-Health

Índice de trazabilidad. La tabla detallada de cada bloque —requisito,
implementación y test— vive en el `REQUISITOS.md` de su módulo y **se genera
del código**, no se escribe a mano.

```bash
npm run requisitos          # regenera los REQUISITOS.md de los 16 módulos
npm run verifica-requisitos # falla si algún RF queda sin implementación o sin test
```

## Cobertura

**192 requisitos**, todos con al menos un fichero que los implementa y al
menos un test que los verifica. `npm run verifica-requisitos` forma parte de
`npm run verifica`, de modo que la trazabilidad no puede quedarse atrás sin
romper el build.

| Módulo | Bloque | Prefijo | Requisitos |
|---|---|---|---|
| [`00-kernel`](./00-kernel/REQUISITOS.md) | Kernel | `RF-KRN-*` | 18 |
| [`01-shell`](./01-shell/REQUISITOS.md) | Shell y navegación | `RF-SHL-*` | 12 |
| [`02-triaje`](./02-triaje/REQUISITOS.md) | Triaje del grupo | `RF-TRI-*` | 11 |
| [`03-firma`](./03-firma/REQUISITOS.md) | Vista integrada | `RF-FIR-*` | 12 |
| [`04-atleta`](./04-atleta/REQUISITOS.md) | Inicio del atleta | `RF-ATL-*` | 10 |
| [`05-registro`](./05-registro/REQUISITOS.md) | Registro rápido | `RF-REG-*` | 10 |
| [`06-composicion`](./06-composicion/REQUISITOS.md) | Composición corporal | `RF-CMP-*` | 12 |
| [`07-plan-nutricional`](./07-plan-nutricional/REQUISITOS.md) | Plan nutricional | `RF-NUT-*` | 21 |
| [`08-rendimiento`](./08-rendimiento/REQUISITOS.md) | Rendimiento y carga | `RF-REN-*` | 12 |
| [`09-clinica`](./09-clinica/REQUISITOS.md) | Valoración clínica | `RF-CLI-*` | 13 |
| [`10-psicologia`](./10-psicologia/REQUISITOS.md) | Psicología y salud mental | `RF-PSI-*` | 11 |
| [`11-dispositivos`](./11-dispositivos/REQUISITOS.md) | Dispositivos e instrumentos | `RF-DIS-*` | 10 |
| [`12-consentimiento`](./12-consentimiento/REQUISITOS.md) | Consentimiento | `RF-CON-*` | 10 |
| [`13-informe`](./13-informe/REQUISITOS.md) | Informe exportable | `RF-INF-*` | 10 |
| [`14-estados`](./14-estados/REQUISITOS.md) | Estados del dato | `RF-EST-*` | 8 |
| [`15-ia`](./15-ia/REQUISITOS.md) | IA: especialistas y orquestador | `RF-IA-*` | 12 |

## Cómo funciona

1. `docs/ESPECIFICACION.md` declara cada `RF-*` y su enunciado.
2. El código lleva el identificador anclado en un comentario, junto a la línea
   que lo implementa.
3. El test que lo verifica lo lleva en el título de su `describe`.
4. `scripts/genera-requisitos.mjs` cruza las tres cosas y produce la tabla.

Un requisito sin ancla en el código, o sin ancla en un test, hace fallar la
verificación con su identificador y el lado que falta. No hay forma de que una
tabla de trazabilidad diga que algo está cubierto cuando no lo está.

## Verificación asociada

| Qué | Comando | Qué garantiza |
|---|---|---|
| Tipos | `npm run typecheck` | incluye `tests/*.test-d.ts`: el cortafuegos psicológico y `NoVacio<T>` se verifican al compilar |
| Invariantes | `npm run verifica-invariantes` | diez reglas del §11, con las exenciones declaradas y contadas |
| Trazabilidad | `npm run verifica-requisitos` | los 192 `RF-*`, con implementación y test |
| Tests | `npm run test` | 417 tests unitarios y de integración |
| Accesibilidad | `npm run test:e2e` | axe sin violaciones críticas ni serias, en escritorio y móvil |
| Fuentes | `npm run pendientes` | las 58 marcadas `PENDIENTE_VERIFICAR` |

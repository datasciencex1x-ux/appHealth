# 15-ia · IA: cuatro especialistas y un orquestador

Cuatro asistentes de dominio y un orquestador transversal, con contexto
anclado, sugerencias por módulo, historial por sujeto y calibración consultable.

**Ruta:** `panel lateral, desde cualquier pantalla`

## Qué requisitos cubre

Los de este bloque, uno a uno, en [`REQUISITOS.md`](./REQUISITOS.md): cada
`RF-*` con el fichero que lo implementa y el test que lo verifica. Ese fichero
se genera del código, no se escribe a mano.

## Cómo se prueba

```bash
npm run test -- 15-ia          # unitarios y de integración
npm run test:e2e -- 15-ia      # accesibilidad con axe, en escritorio y móvil
npm run verifica               # tipos + invariantes + trazabilidad + tests
```

## Decisiones que conviene conocer

### Los límites son guardas de código, no texto de prompt

`evaluarSalida()` revisa la salida antes de renderizarla; hay un test por guarda. Un prompt se puede eludir, una guarda verificada no.

### Tres estados y solo tres

hipótesis con evidencia, «los datos no bastan» y dominio bloqueado. `orquestar()` es una función pura y no hay un cuarto estado al que llegar.

### El filtro de permisos se aplica en la capa de datos

`contextoPermitido()` quita lo bloqueado antes de razonar: no hay instrucción que lo revierta.

## Qué queda fuera

- no concluye, no diagnostica, no prescribe y no gestiona una situación de riesgo

## Supuestos y ambigüedades

En [`DECISIONES.md`](./DECISIONES.md).

# AGENTS.md

Jade VI es un juego de ajedrez 6×6 para navegador, local y sin servidor,
inspirado en los palacios de la China imperial. La fuente normativa del
reglamento y del catálogo de variantes es
[`docs/rules-and-variants.md`](docs/rules-and-variants.md): la prosa no puede
contradecirla. El motor puro de ajedrez 6×6 está implementado en `src/motor/`
(`jv-6`). La IA 6×6 está implementada en `src/ia/` con worker y gestor en
`src/interfaz/` (`jv-7`). El dominio, la persistencia, la progresión y la
Academia están implementados en `src/dominio/`, `src/persistencia/`,
`src/progresion/` y `src/academia/` (`jv-8`); su contrato está en
[`docs/domain.md`](docs/domain.md). La interfaz de Jade VI está implementada en
`src/interfaz/` (`jv-9`) y consume las capas nuevas; el cierre idempotente de
partida vive en `src/interfaz/cierre.ts`. Las implementaciones antiguas
aisladas en `src/dominio/heredado/`, `src/persistencia/heredado/`,
`src/progresion/heredado/`, `src/academia/heredado/`, `src/motor/heredado/`,
`src/ia/heredado/` y `src/interfaz/heredado/`, y el arte de `public/art/`
raíz, se conservan para `jv-10`; la interfaz nueva ya no los consume.

## Qué se busca → dónde vive

| Qué se busca | Dónde vive |
|---|---|
| Producto, requisitos, alcance y criterios de aceptación | [`docs/PRD.md`](docs/PRD.md) |
| Sistema visual, tokens y criterios de interfaz | [`docs/DESIGN.md`](docs/DESIGN.md) |
| Reglamento común (RJ-01 a RJ-20), catálogo de variantes y criterios CA-01 a CA-20 | [`docs/rules-and-variants.md`](docs/rules-and-variants.md) |
| Plan de evaluación experimental de variantes | [`docs/variant-evaluation-plan.md`](docs/variant-evaluation-plan.md) |
| Estudio y evidencia de posición muerta | [`docs/dead-position-study.md`](docs/dead-position-study.md) y [`docs/evidence/dead-position-6x6.mjs`](docs/evidence/dead-position-6x6.mjs) |
| Evidencia independiente de perft 6×6 | [`docs/evidence/perft-6x6.mjs`](docs/evidence/perft-6x6.mjs) |
| Evidencia de rendimiento del motor 6×6 | [`docs/evidence/motor-throughput-6x6.mjs`](docs/evidence/motor-throughput-6x6.mjs) |
| Evidencia de rendimiento y pilotaje de la IA 6×6 | [`docs/evidence/ai-benchmark-6x6.mjs`](docs/evidence/ai-benchmark-6x6.mjs) y [`docs/evidence/ai-pilot-6x6.mjs`](docs/evidence/ai-pilot-6x6.mjs) |
| Contrato del motor puro 6×6 | [`docs/motor.md`](docs/motor.md) |
| Contrato de la IA rival implementada | [`docs/ia.md`](docs/ia.md) |
| Contrato de dominio, persistencia, progresión y Academia | [`docs/domain.md`](docs/domain.md) |
| Inventario del arte servido (origen, dimensiones y peso) | [`docs/art-inventory.md`](docs/art-inventory.md) |
| Accesibilidad y verificación | [`docs/accesibilidad.md`](docs/accesibilidad.md), [`docs/verificacion.md`](docs/verificacion.md) |
| Trabajo del repositorio: crear, mover, bloquear y cerrar tareas | [`.tasks-ai/AGENTS.md`](.tasks-ai/AGENTS.md) |
| Etiquetas: tipos, estructura, ámbito y catálogo | [`.tasks-ai/CONTRATO_ETIQUETAS.md`](.tasks-ai/CONTRATO_ETIQUETAS.md) |
| Decisiones durables del proyecto | ADR en la base de `.tasks-ai/`, exportados a `docs/decisions/` |

## Convenciones del proyecto

- Contenido documental en castellano; nombres de fichero en inglés.
- `src/` separa capas: motor, IA y dominio son puros y no conocen Vue, DOM,
  SVG, reloj ni persistencia; la interfaz los consume.
- El tablero es un modelo plano e inmutable de 36 celdas con fila 0 = rango 1,
  columna 0 = archivo `a` e índice `(rango - 1) * 6 + archivo`; las invariantes
  están en `docs/motor.md` y la convención en `docs/rules-and-variants.md`.
- Existen tres variantes (`imperial` predeterminada, `caballeria` y
  `los-alamos`) y una única implementación de las reglas comunes; las
  diferencias se expresan solo como datos del catálogo.
- El motor y la IA deben poder probarse sin navegador.
- El motor nuevo vive en `src/motor/` (salvo `heredado/`), la IA nueva en
  `src/ia/` (salvo `heredado/`), con su worker y gestor en `src/interfaz/`
  (salvo `heredado/`), y dominio, persistencia, progresión y Academia en
  `src/dominio/`, `src/persistencia/`, `src/progresion/` y `src/academia/`
  (salvo `heredado/`). La interfaz nueva vive en `src/interfaz/` (salvo
  `heredado/`) y consume esas capas; el cierre idempotente de partida está en
  `src/interfaz/cierre.ts`. La IA consume solo `src/motor/` y la Academia solo
  el motor y módulos propios. Las capas heredadas viven aisladas en sus
  subcarpetas `heredado/` y se conservan para `jv-10`; la interfaz nueva no las
  consume.
- El arte servido de Jade VI vive en `public/art/jade-vi/`; las hojas fuente
  intactas están en esa carpeta y en `source/`, y el inventario en
  `docs/art-inventory.md`. El arte heredado de `public/art/` raíz queda
  aislado para `jv-10`.
- La persistencia usa claves propias con prefijo `jade-vi.` y sin servicios
  externos.
- Conventional commits; sin atribuciones a IA.
- Dependencias mínimas: Vue, Vite, TypeScript y las herramientas de prueba; Vue
  es la única dependencia de runtime.
- No se publica ni se despliega sin autorización expresa del PO.

## Arrancar el tablero

Para los servidores en segundo plano: `./serve.sh` (tablero, puerto 8893) y
`./serve-web.sh` (aplicación, puerto 5174); ambos aceptan `status` y `stop` y
dejan su registro en `.run/`.

@.tasks-ai/AGENTS.md

@.tasks-ai/CONTRATO_ETIQUETAS.md

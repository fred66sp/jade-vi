# Contribuir a Jade VI

Este documento describe cómo se integra trabajo en Jade VI: ramas, commits,
puerta de verificación y criterios de revisión. Para qué es el producto y cómo
arrancarlo, consulta [`README.md`](README.md); para las convenciones que siguen
los agentes, [`AGENTS.md`](AGENTS.md).

La fuente normativa del reglamento y del catálogo de variantes es
[`docs/rules-and-variants.md`](docs/rules-and-variants.md); ninguna contribución
debe contradecirla. La referencia de producto es [`docs/PRD.md`](docs/PRD.md) y
la visual [`docs/DESIGN.md`](docs/DESIGN.md).

## Flujo de ramas

- `main` es la línea estable.
- Una tarea pequeña y reversible (documentación, texto, corrección localizada)
  puede commitearse directamente en `main`.
- Un trabajo normal o complejo (funcionalidad, varios ficheros, contrato o
  datos) usa una rama corta desde `main`: `docs/`, `feat/`, `fix/`, `refactor/`
  o `chore/`.
- La integración se decide aparte: no se fusiona por iniciativa propia.
- Cada `push` requiere confirmación expresa del PO; un push a `main` dispara los
  despliegues autorizados en Netlify (`netlify.toml`) y GitHub Pages
  (`.github/workflows/pages.yml`). Una ejecución manual de `pages.yml`
  (`workflow_dispatch`) también publica en la URL pública de Pages y requiere la
  misma autorización expresa. No se reescribe historia publicada ni se usa
  `amend`, borrado forzado o `push` forzado sin autorización específica.

## Commits

- Usa [Conventional Commits](https://www.conventionalcommits.org/):
  `tipo(ámbito): descripción breve en imperativo, en inglés`.
- Tipos habituales: `feat`, `fix`, `docs`, `refactor`, `test`, `style`, `chore`.
- Prepara solo las rutas del alcance, revisa `git diff --cached` y acuerda el
  mensaje exacto. Ningún commit se crea sin confirmación explícita.
- No añadas atribuciones a herramientas o modelos de IA.
- Acota la descripción al cambio real.

## Puerta antes de pedir revisión

Ejecuta desde la raíz del proyecto y no declares el cambio terminado sin su
resultado:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Si el cambio toca el estudio de posición muerta o su evidencia, ejecuta también:

```bash
node docs/evidence/dead-position-6x6.mjs
```

`npm run dev` y `./serve-web.sh` arrancan el servidor de desarrollo;
`npm run preview` sirve el build.

## Qué se revisa en un cambio

- El diff resuelve el objetivo y no amplía el alcance.
- Las capas puras (`src/motor/`, `src/ia/`, `src/dominio/`, `src/persistencia/`,
  `src/progresion/` y `src/academia/`) no importan Vue ni la interfaz; la
  persistencia recibe el almacén inyectado.
- La lógica no trivial deja una prueba pequeña; los cambios triviales no
  necesitan ninguna. El motor y la IA deben probarse sin navegador.
- Se cumple el reglamento de [`docs/rules-and-variants.md`](docs/rules-and-variants.md)
  y el sistema visual de [`docs/DESIGN.md`](docs/DESIGN.md).
- Se respetan [`docs/accesibilidad.md`](docs/accesibilidad.md) y
  `prefers-reduced-motion`.
- La documentación afectada se actualiza en el mismo cambio.
- No se añaden dependencias injustificadas: el proyecto usa Vue, Vite,
  TypeScript y las herramientas de prueba; Vue es la única dependencia de
  runtime.
- No se incluyen secretos, datos personales ni artefactos locales.

## Fuentes canónicas y convenciones

- El contenido va en castellano y los nombres de fichero en inglés.
- Cada tema tiene una fuente canónica: [`docs/PRD.md`](docs/PRD.md) para el
  producto, [`docs/DESIGN.md`](docs/DESIGN.md) para el sistema visual,
  [`docs/rules-and-variants.md`](docs/rules-and-variants.md) para reglamento y
  variantes, [`docs/variant-evaluation-plan.md`](docs/variant-evaluation-plan.md)
  para evaluación, [`docs/dead-position-study.md`](docs/dead-position-study.md)
  para posición muerta, [`docs/motor.md`](docs/motor.md) y
  [`docs/ia.md`](docs/ia.md) para motor e IA,
  [`docs/accesibilidad.md`](docs/accesibilidad.md) y
  [`docs/verificacion.md`](docs/verificacion.md) para accesibilidad y evidencia.
- Enlaza a la fuente en vez de copiarla.
- No escribas referencias que caducan: hashes, recuentos de pruebas, estado de
  Git, rutas de una máquina concreta o fechas de publicación.

## Registro del trabajo y decisiones

- Las tareas se registran en el tablero del proyecto; su uso está en
  [`.tasks-ai/AGENTS.md`](.tasks-ai/AGENTS.md) y el vocabulario de etiquetas en
  [`.tasks-ai/CONTRATO_ETIQUETAS.md`](.tasks-ai/CONTRATO_ETIQUETAS.md).
- Las decisiones durables se escriben como ADR y se exportan a
  [`docs/decisions/`](docs/decisions/).

## Datos y privacidad

No hay backend ni cuentas: preferencias, historial, logros y partida en curso
viven en el navegador bajo claves propias con prefijo `jade-vi.`. No se introducen servicios externos, telemetría ni LLM, ni se mezclan
los datos de la base heredada con los de Jade VI.

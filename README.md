# Jade VI — Ajedrez 6×6

Ajedrez 6×6 para navegador, local y sin registro, inspirado en los palacios de
la China imperial. La dirección visual es ilustración 2D editorial (gouache,
tinta, textura de papel, celadón, jade, cinabrio, laca negra, marfil y oro
envejecido), con dos temas equivalentes: claro y oscuro.

Tres variantes seleccionables: `imperial` (predeterminada), `caballeria` y
`los-alamos`, con promociones restringidas por variante y un reglamento común
de ajedrez 6×6. La interfaz se ofrece en castellano.

## Estado

La documentación de producto, diseño, reglamento y verificación está
consolidada. El motor puro de ajedrez 6×6 está implementado y verificado en
`jv-6`, y la IA 6×6 en `jv-7` (núcleo en `src/ia/`, worker y gestor en
`src/interfaz/`). El dominio, la persistencia, la progresión, la Academia y la
interfaz siguen pendientes y corresponden a `jv-8` y `jv-9`; hasta entonces, los
consumidores heredados usan `src/motor/heredado/`, `src/ia/heredado/` y
`src/interfaz/heredado/` de forma transitoria. El producto completo no debe
presentarse como terminado.

## Arranque

```bash
npm install
npm run dev       # servidor de desarrollo
npm test          # pruebas
npm run typecheck # tipos
npm run lint      # Biome
npm run build     # build de producción en dist/
npm run preview   # sirve el build
```

En segundo plano, con registro y pid en `.run/`:

```bash
./serve-web.sh    # servidor de desarrollo en http://localhost:5174
./serve.sh        # tablero Tasks-AI en http://127.0.0.1:8893
# ambos aceptan status y stop
```

Requiere Node 22 o superior (probado con Node 26).

## Qué hay dentro

| Carpeta | Responsabilidad actual o prevista |
|---|---|
| `src/motor/` | Motor puro de ajedrez 6×6 implementado en `jv-6`: tablero de 36 celdas, variantes, legalidad, promoción, jaque, mate, ahogado y tablas |
| `src/motor/heredado/` | Motor Connect IV heredado conservado sin cambios; sus consumidores lo usan de forma transitoria hasta `jv-8` y `jv-9` |
| `src/ia/` | IA rival local de cinco niveles implementada en `jv-7`: negamax con alfa-beta, evaluación 6×6 simétrica, perfiles y azar con semilla |
| `src/ia/heredado/` | IA heredada separada sin cambios; `App.vue` y `src/dominio/partida.ts` la usan de forma transitoria hasta `jv-8` y `jv-9` |
| `src/interfaz/` | Interfaz Vue (Options API), tablero, textos en castellano, temas, PWA y assets; incluye el worker y gestor de la IA 6×6 (`ia.worker.ts`, `ia-gestor.ts`) y su infraestructura heredada en `src/interfaz/heredado/` |
| `src/dominio/` | Ciclo de partida, modos, turnos, resultado y motivo de terminación (hoy sobre la base heredada) |
| `src/persistencia/` | Almacén local versionado con claves `jade-vi.` y validación de datos (previsto en `jv-8`; hoy contiene la base heredada) |
| `src/progresion/` | Historial, estadísticas globales y por variante, y logros |
| `src/academia/` | Lecciones y ejercicios de ajedrez 6×6 coherentes con la variante |
| `public/art/jade-vi/` | Arte fuente de Jade VI: cabecera, cartela, pie, personajes, rivales, Academia y medallas; pendiente de recorte y optimización a WebP en `jv-5` |
| `docs/` | Producto, diseño, reglamento de variantes, plan de evaluación, estudio de posición muerta, motor, IA, accesibilidad y verificación |

## Documentación

- [`CONTRIBUTING.md`](CONTRIBUTING.md) — ramas, commits, puerta de verificación y revisión.
- [`docs/PRD.md`](docs/PRD.md) — requisitos de producto.
- [`docs/DESIGN.md`](docs/DESIGN.md) — sistema visual, temas y criterios de interfaz.
- [`docs/rules-and-variants.md`](docs/rules-and-variants.md) — reglamento común RJ-01 a RJ-20, catálogo de variantes y criterios CA-01 a CA-20.
- [`docs/variant-evaluation-plan.md`](docs/variant-evaluation-plan.md) — plan experimental progresivo.
- [`docs/dead-position-study.md`](docs/dead-position-study.md) — evidencia reproducible de posición muerta.
- [`docs/motor.md`](docs/motor.md) y [`docs/ia.md`](docs/ia.md) — contrato del motor implementado y contrato de la IA implementada.
- [`docs/evidence/`](docs/evidence/) — evidencia reproducible de posición muerta, perft, rendimiento del motor, benchmark de la IA y pilotaje exploratorio.
- [`docs/accesibilidad.md`](docs/accesibilidad.md) y [`docs/verificacion.md`](docs/verificacion.md) — accesibilidad y estado de verificación.
- [`docs/decisions/`](docs/decisions/) — ADR exportados del registro del proyecto.

## Privacidad

No hay backend, cuentas, cookies de seguimiento, telemetría ni servicios
externos o LLM. Las preferencias, el historial, los logros y la partida en
curso se guardan en el navegador bajo claves propias con prefijo `jade-vi.`
(previstas en `jv-8`). Los datos de la base heredada no se mezclan con los de
Jade VI y se sustituirán en `jv-8`. Borrar los datos del sitio equivale a
empezar de cero.

## Despliegue

`netlify.toml` deja preparado el sitio estático. No se publica ni se despliega
nada sin autorización expresa del PO.

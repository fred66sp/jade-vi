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
`jv-6`, la IA 6×6 en `jv-7` (núcleo en `src/ia/`, worker y gestor en
`src/interfaz/`) y el dominio, la persistencia, la progresión y la Academia en
`jv-8` (`src/dominio/`, `src/persistencia/`, `src/progresion/` y
`src/academia/`). La interfaz de Jade VI está implementada en `jv-9` en
`src/interfaz/` y consume las capas nuevas; el cierre idempotente de partida
(serie, historial, logros e instantánea) vive en `src/interfaz/cierre.ts`.
Las capas antiguas aisladas en `src/*/heredado/` y `src/interfaz/heredado/`, y
el arte de `public/art/` raíz, se conservan para `jv-10`; la interfaz nueva ya
no los consume. La puerta técnica está en verde en Node y se ejecutó una sesión
puntual real en Chromium headless con `playwright-cli` (carga, partida con
Worker real, sugerencia, recarga, service worker y una recarga offline, algunos
anchos y teclado básico del tablero; detalle en
[`docs/verificacion.md`](docs/verificacion.md)). Siguen pendientes la medición
de contraste sobre el render final, el lector de pantalla, el dispositivo táctil
real, otros navegadores, la conformidad WCAG completa y la aceptación visual del
PO. El producto completo no debe presentarse como aceptado ni terminado.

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
| `src/motor/heredado/` | Motor Connect IV heredado conservado aislado para `jv-10`; la interfaz nueva no lo consume |
| `src/ia/` | IA rival local de cinco niveles implementada en `jv-7`: negamax con alfa-beta, evaluación 6×6 simétrica, perfiles y azar con semilla |
| `src/ia/heredado/` | IA heredada conservada aislada para `jv-10`; la interfaz nueva no la consume |
| `src/interfaz/` | Interfaz Vue (Options API) de Jade VI implementada en `jv-9`: `App.vue`, `TableroAjedrez.vue`, `PreparacionPartida.vue`, `Academia.vue`, `VistaProgreso.vue`, componentes de progreso e iconografía, `cierre.ts`, `formato.ts`, `textos.ts`, `tema.css`, `sonido.ts`, `almacen-local.ts`, worker (`ia.worker.ts`) y gestor (`ia-gestor.ts`) de la IA; consume motor, IA, dominio, persistencia, progresión y Academia nuevos; el heredado queda aislado en `src/interfaz/heredado/` para `jv-10` |
| `src/dominio/` | Dominio 6×6 implementado en `jv-8`: partida y serie, modos, color y personaje, nivel, turnos, movimientos y promociones vía motor, terminaciones, abandono, ayudas, deshacer de entrenamiento y coordinación con la IA; heredado en `heredado/` |
| `src/persistencia/` | Persistencia propia implementada en `jv-8`: almacén versionado, claves `jade-vi.`, preferencias con variante y color, instantánea compacta reconstruida con el motor; heredado en `heredado/` |
| `src/progresion/` | Progresión implementada en `jv-8`: historial idempotente por partida, estadísticas globales y por variante/nivel/modo, y ocho logros con estado; heredado en `heredado/` |
| `src/academia/` | Academia implementada en `jv-8`: cuatro lecciones 6×6 con demostración y ejercicio validados contra el motor, con diferencias de variante; heredado en `heredado/` |
| `public/art/jade-vi/` | Arte servido de Jade VI recortado y optimizado a WebP/SVG: cabecera, cartela, pie, personajes, rivales, portadas de Academia, medallas y ornamentos; hojas fuente intactas; inventario en [`docs/art-inventory.md`](docs/art-inventory.md). Recorte realizado como prerrequisito de `jv-9`; `jv-5` sigue abierta en el tablero |
| `public/art/` | Arte de la base heredada conservado aislado para `jv-10`; la interfaz nueva y la PWA no lo consumen |
| `docs/` | Producto, diseño, reglamento de variantes, plan de evaluación, estudio de posición muerta, motor, IA, dominio, accesibilidad, verificación e inventario de arte |

## Documentación

- [`CONTRIBUTING.md`](CONTRIBUTING.md) — ramas, commits, puerta de verificación y revisión.
- [`docs/PRD.md`](docs/PRD.md) — requisitos de producto.
- [`docs/DESIGN.md`](docs/DESIGN.md) — sistema visual, temas y criterios de interfaz.
- [`docs/rules-and-variants.md`](docs/rules-and-variants.md) — reglamento común RJ-01 a RJ-20, catálogo de variantes y criterios CA-01 a CA-20.
- [`docs/variant-evaluation-plan.md`](docs/variant-evaluation-plan.md) — plan experimental progresivo.
- [`docs/dead-position-study.md`](docs/dead-position-study.md) — evidencia reproducible de posición muerta.
- [`docs/motor.md`](docs/motor.md) y [`docs/ia.md`](docs/ia.md) — contrato del motor implementado y contrato de la IA implementada.
- [`docs/domain.md`](docs/domain.md) — contrato de dominio, persistencia, progresión y Academia implementados en `jv-8` y consumo desde la interfaz de `jv-9`.
- [`docs/art-inventory.md`](docs/art-inventory.md) — inventario del arte servido de Jade VI: origen, dimensiones y peso.
- [`docs/evidence/`](docs/evidence/) — evidencia reproducible de posición muerta, perft, rendimiento del motor, benchmark de la IA y pilotaje exploratorio.
- [`docs/accesibilidad.md`](docs/accesibilidad.md) y [`docs/verificacion.md`](docs/verificacion.md) — accesibilidad y estado de verificación.
- [`docs/decisions/`](docs/decisions/) — ADR exportados del registro del proyecto.

## Privacidad

No hay backend, cuentas, cookies de seguimiento, telemetría ni servicios
externos o LLM. Las preferencias, el historial, los logros y la partida en
curso se guardan en el navegador bajo claves propias con prefijo `jade-vi.`
implementadas en `jv-8` y consumidas por la interfaz de `jv-9`. Los datos de la
base heredada no se mezclan con los de Jade VI y no se migran; se conservan
aislados para `jv-10`. Borrar los datos del sitio equivale a empezar de cero.

## Despliegue

`netlify.toml` deja preparado el sitio estático. No se publica ni se despliega
nada sin autorización expresa del PO.

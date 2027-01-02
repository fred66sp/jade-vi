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
La puerta técnica está en verde en Node y se ejecutó una sesión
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

Se ha verificado con Node.js 26. El lockfile también admite Node.js 22.22.2 o
posterior de la rama 22 y Node.js 24.15.0 o posterior de la rama 24.

### Edición portable para Windows 11

Desde WSL, `bash desktop/build.sh` genera `desktop/bin/Jade-VI.exe` para
Windows 11 AMD64. Solo se distribuye el ejecutable; el equipo de destino necesita
WebView2 Runtime instalado. Consulta la [guía de escritorio](docs/desktop.md)
para los requisitos de compilación, el perfil de datos y la evidencia de pruebas.

## Qué hay dentro

| Carpeta | Responsabilidad actual o prevista |
|---|---|
| `src/motor/` | Motor puro de ajedrez 6×6 implementado en `jv-6`: tablero de 36 celdas, variantes, legalidad, promoción, jaque, mate, ahogado y tablas |
| `src/ia/` | IA rival local de cinco niveles implementada en `jv-7`: negamax con alfa-beta, evaluación 6×6 simétrica, perfiles y azar con semilla |
| `src/interfaz/` | Interfaz Vue (Options API) de Jade VI implementada en `jv-9`: componentes agrupados por áreas en `app/` (`App.vue`, `VistaConfiguracion.vue` y `PieJade.vue`), `inicio/` (`VistaInicio.vue` y sus datos de presentación), `comun/` (cabecera, ficha, diálogo de confirmación, iconografía y etiquetas compartidas), `juego/` (vista, crónica, acciones, diálogo de resultado, tablero, tablero de muestra y paneles de duelo), `preparacion/` (`PreparacionPartida.vue`, `PreferenciasPartida.vue`, `ElencoPartida.vue`, `PreviaPartida.vue` y `datos.ts`), `academia/` (`Academia.vue`, `IndiceAcademia.vue`, `LecturaLeccion.vue` y `TallerLeccion.vue`) y `progreso/` (vista, condecoraciones, historial, vitrina de logros, diálogo de desbloqueo y gráficos); estilos en `estilos/` y `tema.css`; módulos `cierre.ts`, `formato.ts`, `textos.ts`, `sonido.ts`, `almacen-local.ts`, worker (`ia.worker.ts`) y gestor (`ia-gestor.ts`) de la IA en la raíz; consume motor, IA, dominio, persistencia, progresión y Academia nuevos |
| `src/dominio/` | Dominio 6×6 implementado en `jv-8`: partida y serie, modos, color y personaje, nivel, turnos, movimientos y promociones vía motor, terminaciones, abandono, ayudas, deshacer de entrenamiento y coordinación con la IA |
| `src/persistencia/` | Persistencia propia implementada en `jv-8`: almacén versionado, claves `jade-vi.`, preferencias con variante y color, instantánea compacta reconstruida con el motor |
| `src/progresion/` | Progresión implementada en `jv-8`: historial idempotente por partida, estadísticas globales y por variante/nivel/modo, y ocho logros con estado |
| `src/academia/` | Academia implementada en `jv-8` y ampliada a ocho lecciones en `jv-61`: ocho lecciones 6×6 con demostración y ejercicio validados contra el motor, con diferencias de variante |
| `public/art/jade-vi/` | Arte servido de Jade VI recortado y optimizado a WebP/SVG: cabecera, cartela, pie, personajes, rivales, portadas de Academia, medallas y ornamentos; hojas fuente intactas; inventario en [`docs/art-inventory.md`](docs/art-inventory.md) |
| `desktop/` | Adaptador Go/Wails para Windows, recursos nativos y compilación del ejecutable portable |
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
implementadas en `jv-8` y consumidas por la interfaz de `jv-9`. No hay
migración de datos de versiones anteriores de la aplicación. Borrar los datos
del sitio equivale a empezar de cero en ese navegador. La edición portable usa
las mismas claves en su perfil WebView2, separado de los navegadores.

## Despliegue

Jade VI se publica como sitio estático en dos destinos independientes autorizados
por el PO, que construyen por separado (si un build falla en uno, el otro sigue
publicándose y sirviendo su última entrega buena):

- **Netlify** (`https://jade-vi.netlify.app/`): `netlify.toml` construye desde la
  rama `main` con `npm run build` (base `/`) y publica `dist`.
- **GitHub Pages** (`https://fred66sp.github.io/jade-vi/`): el workflow
  [`.github/workflows/pages.yml`](.github/workflows/pages.yml) construye con
  Node 22, `npm ci`, `npm run typecheck`, `npm test` y `npx vite build --base=/jade-vi/`,
  sube `dist` como artefacto de Pages y lo publica con `actions/deploy-pages`.
  Se dispara con un `push` a `main` o manualmente (`workflow_dispatch`) cuando
  el workflow ya está en `main`; los `pull_request` a `main` solo compilan y
  ejecutan pruebas sin desplegar. Para que publique, en *Settings → Pages* del
  repositorio la fuente (*Source*) debe ser **GitHub Actions** (o el sitio Pages
  creado con `build_type: "workflow"` por API), y el entorno `github-pages` debe
  permitir desplegar desde la rama desde la que se ejecuta.

La aplicación funciona en ambas raíces (`/` y `/jade-vi/`) porque las rutas de
arte construidas en runtime pasan por `rutaPublica` (`import.meta.env.BASE_URL`),
el `manifest.webmanifest` usa rutas relativas (`./`), `main.ts` registra el
service worker bajo `BASE_URL` y `sw.js` calcula su base desde `self.location`
precargando, sirviendo offline y podando solo dentro de su subruta. Como la
navegación entre vistas es estado interno sin rutas de URL, Pages solo necesita
servir el `index.html` del directorio `/jade-vi/` (no requiere redirección SPA).

Publicar en `main` (dispara Netlify y GitHub Pages), ejecutar `workflow_dispatch`
(que publica en la URL pública de Pages), hacer `push` o cambiar de rama o
proveedor exige autorización expresa del PO. La verificación local de ambos
builds, service worker y modo offline se registra en
[`docs/verificacion.md`](docs/verificacion.md) (sección 37).

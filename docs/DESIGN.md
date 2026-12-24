# DESIGN — Sistema visual de ajedrez 6×6

Sistema visual del producto. Este documento fija la dirección, los roles de
color, la tipografía, la forma, los componentes y los criterios de calidad. Los
tokens están implementados en `src/interfaz/tema.css` y los componentes en
`src/interfaz/` (`jv-9`); hay una sesión real puntual en Chromium headless
registrada en [`verificacion.md`](verificacion.md), pero la verificación visual
completa en navegador, la medición de contraste sobre el render final y la
aceptación visual del PO quedan pendientes. La fuente normativa de reglas y variantes es
[`rules-and-variants.md`](rules-and-variants.md) y los requisitos de producto
están en [`PRD.md`](PRD.md).

## 1. Concepto y principios

- **Ilustración 2D editorial**: gouache, tinta y textura de papel, con
  inspiración en los palacios de la China imperial.
- **Materiales de identidad**: celadón, jade, cinabrio, laca negra, marfil y
  oro envejecido. Sin fotografía ni render 3D.
- **Luz contenida**: la luz guía la jerarquía y el foco; no compite con el
  tablero ni con el estado de la partida.
- **Movimiento al servicio del juego**: las transiciones explican cambios de
  estado, no decoran por decorar.
- **Producto local**: interfaz monolingüe en castellano, sin recursos externos
  en ejecución y PWA offline.
- **Dos temas equivalentes**: claro «palacio de día» y oscuro «sala de laca»,
  con la misma jerarquía, los mismos componentes y contraste equivalente.
- **Lenguaje de interfaz**: la interfaz habla de piezas, casillas, movimientos,
  capturas, turnos, jaque, jaque mate, tablas, promoción, variante e historial.
- **Trazabilidad**: los cambios de contrato visual se documentan aquí y se
  verifican en navegador; la implementación de `jv-9` está cubierta por pruebas
  unitarias, medición de contraste sobre tokens y una sesión real puntual en
  Chromium headless, pero la revisión visual completa en navegador y la
  aceptación visual siguen pendientes y la aceptación visual es del PO.

## 2. Color

Los tokens `--jv-*` están fijados en `src/interfaz/tema.css` (`jv-9`) y se
repiten entre el tema claro por `prefers-color-scheme` y por
`data-theme="light"`; `tema.test.ts` comprueba que ambos bloques no divergen.
Los tokens completos de tablero, piezas, duraciones, sombras y textura viven en
ese fichero. El contraste se ha calculado sobre los tokens de `tema.css`, no
sobre el render final (detalle en [`verificacion.md`](verificacion.md)).

### 2.1 Tema claro «palacio de día»

| Token | Valor | Uso |
|---|---|---|
| `--jv-bg` | `#f2e8d5` | Fondo general |
| `--jv-bg-2` | `#e7d8bd` | Fondo secundario y bandas |
| `--jv-surface` | `#fbf5e8` | Superficie de paneles y tarjetas |
| `--jv-surface-2` | `#efe1c8` | Superficie secundaria y controles |
| `--jv-surface-3` | `#e4d2b3` | Tercera superficie de apoyo |
| `--jv-text` | `#2a211b` | Texto principal |
| `--jv-text-soft` | `#5a4a3d` | Texto secundario y metadatos |
| `--jv-text-tenue` | `#6e5c4c` | Texto tenue |
| `--jv-border` | `#b79b73` | Bordes y separadores |
| `--jv-border-strong` | `#8e6f45` | Bordes reforzados |
| `--jv-accent-jade` | `#2f6f63` | Acento jade principal |
| `--jv-accent-cinnabar` | `#a83a2a` | Acento cinabrio y sellos |
| `--jv-gold` | `#7a5518` | Oro envejecido y filetes; fijado para alcanzar AA sobre `--jv-bg` |
| `--jv-lacquer` | `#1c1816` | Laca negra en piezas y contraste |
| `--jv-focus` | `#1f5a50` | Anillo de foco visible |
| `--jv-victory` | `#6f4f16` | Estado semántico de victoria |
| `--jv-defeat` | `#8f2323` | Estado semántico de derrota |
| `--jv-draw` | `#5a4a3d` | Estado semántico de tablas |

### 2.2 Tema oscuro «sala de laca»

| Token | Valor | Uso |
|---|---|---|
| `--jv-bg` | `#141110` | Fondo general |
| `--jv-bg-2` | `#1d1815` | Fondo secundario y bandas |
| `--jv-surface` | `#221c18` | Superficie de paneles y tarjetas |
| `--jv-surface-2` | `#2d2520` | Superficie secundaria y controles |
| `--jv-surface-3` | `#3a2f27` | Tercera superficie de apoyo |
| `--jv-text` | `#f2e8d5` | Texto principal |
| `--jv-text-soft` | `#c7b79d` | Texto secundario y metadatos |
| `--jv-text-tenue` | `#a8977f` | Texto tenue |
| `--jv-border` | `#6b5a45` | Bordes y separadores |
| `--jv-border-strong` | `#917858` | Bordes reforzados |
| `--jv-accent-jade` | `#7fc7b6` | Acento celadón principal |
| `--jv-accent-cinnabar` | `#e07a63` | Acento cinabrio y sellos |
| `--jv-gold` | `#d6b26a` | Oro envejecido y filetes |
| `--jv-lacquer` | `#0f0d0c` | Laca negra en fondos y piezas |
| `--jv-focus` | `#9bdccf` | Anillo de foco visible |
| `--jv-victory` | `#d6b26a` | Estado semántico de victoria |
| `--jv-defeat` | `#ef9b87` | Estado semántico de derrota |
| `--jv-draw` | `#c7b79d` | Estado semántico de tablas |

### 2.3 Reglas de color

- Los estados semánticos de victoria, derrota, tablas y jaque se acompañan
  siempre de texto o símbolo además del color.
- Las casillas del tablero alternan tonos derivados del papel y del jade,
  claramente diferenciables sin depender solo del contraste cromático; las
  coordenadas `a`–`f` y `1`–`6` son siempre legibles.
- Las piezas blancas se representan en marfil y las negras en laca negra, con
  forma, símbolo y etiqueta textual accesible; nunca se distinguen solo por
  color.
- El selector de variantes usa un acento distinto por variante (`imperial`,
  `caballeria`, `los-alamos`) sin depender solo del color: combina nombre,
  fila principal y previsualización derivada del catálogo real.
- El contraste calculado sobre los tokens de `tema.css` (no sobre el render
  final) se registra en [`verificacion.md`](verificacion.md): en oscuro,
  `text/bg` 15,46 y `text-soft/surface` 8,57; en claro, `text/bg` 12,97 y
  `text-soft/surface` 7,79. El token `--jv-gold` claro se fijó en `#7a5518`
  para alcanzar AA sobre `--jv-bg` (5,50). La medición sobre el render final en
  ambos temas queda pendiente.

## 3. Tipografía

- **Prosa e interfaz**: familia serif del sistema, legible y disponible sin
  descargas; jerarquía por tamaño, peso y espaciado.
- **Coordenadas, notación e historial**: Inconsolata local bajo licencia OFL,
  disponible en `public/fonts/` (con `OFL-Inconsolata.txt` y
  `inconsolata-var.woff2`), para coordenadas de casilla, notación de jugadas,
  contadores y listas de movimientos.
- Sin fuentes externas ni CDN. Los textos de interfaz mantienen tamaño y
  contraste legibles en ambos temas y en los anchos soportados.

## 4. Forma y profundidad

- **Papel de arroz**: fondos y superficies con textura contenida que evoque
  papel, sin ruido que reduzca la legibilidad.
- **Paneles de laca**: contenedores principales con laca negra o tonos de
  superficie del tema, según corresponda, y perfiles sobrios.
- **Filetes de oro envejecido**: bordes y separadores finos que marcan
  jerarquía, sin saturar.
- **Acentos de jade y celadón**: foco, selección, confirmaciones y detalles
  activos.
- **Sellos de cinabrio**: marcas de identidad, insignias y acentos puntuales.
- **Motivos de celosía y nubes**: patrones de apoyo en cabeceras, pies y
  separadores, con baja densidad y sin invadir el tablero.
- **Esquinas y sombras contenidas**: radios moderados, profundidad ligera y
  sin materiales ajenos a la dirección de palacios de la China imperial.

## 5. Componentes

Los componentes están implementados en `src/interfaz/` (`jv-9`) y consumen los
tokens de `tema.css`: `App.vue`, `TableroAjedrez.vue`, `PreparacionPartida.vue`,
`Academia.vue`, `VistaProgreso.vue`, `VitrinaLogros.vue`, `MedallaLogro.vue`,
`Icono.vue`, `ProgresoActividad.vue`, `ProgresoBarras.vue`, `ProgresoDonut.vue`
y `ProgresoLinea.vue`. Las pruebas unitarias están en verde; la sesión real
puntual en Chromium headless está registrada en
[`verificacion.md`](verificacion.md), pero la verificación visual completa en
navegador y la aceptación visual del PO quedan pendientes.

### 5.1 Tablero y piezas

- Tablero de casillas 6 × 6 con coordenadas `a`–`f` y `1`–`6`, fila 0 en el
  rango 1 y columna 0 en el archivo `a` en el modelo.
- Piezas distinguibles por forma, símbolo y etiqueta textual accesible, no solo
  por color; blancas en marfil y negras en laca negra.
- Selección de pieza, casillas legales, capturas posibles, última jugada,
  jaque y jaque mate con marcas visuales y texto o símbolo.
- Promoción con selector de las piezas autorizadas por la variante según el
  catálogo real, sin opciones ajenas a la variante.
- Orientación del tablero al lado del jugador humano si elige negras.
- Historial de movimientos con notación legible y desplazamiento contenido.
- Implementado en `TableroAjedrez.vue`: botones de casilla con navegación por
  flechas, `Enter`/`Espacio` y `Escape`, diálogo modal de promoción con foco
  atrapado y modo de solo lectura para vistas previas y ejercicios.

### 5.2 Controles de partida y configuración

- Selector de variantes con previsualizaciones derivadas del catálogo real, sin
  duplicar posiciones iniciales en la interfaz.
- Selector de color/figura: blancas, negras o aleatorio; la interfaz explica que
  las blancas comienzan siempre.
- Controles de juego en el hero: iniciar o continuar según el modo, elegir modo
  y abrir configuración.
- Botones y controles con estados normal, hover, activo, deshabilitado y foco
  visible; áreas táctiles suficientes y etiquetas accesibles.
- Diálogos accesibles de resultado, confirmación, desbloqueo de logro y
  promoción, con gestión de foco y cierre por teclado.
- Implementado en `PreparacionPartida.vue` y `App.vue`: variantes con
  previsualización real del catálogo, color, personaje, nivel, ayudas, modos y
  controles de partida, ayuda, deshacer y abandono.

### 5.3 Secciones de la portada

- Cabecera panorámica con marca central y emblema de la marca con «Ajedrez 6×6».
- Navegación principal con Inicio, Jugar/Duelo, Academia, Progreso y
  Configuración.
- Hero con tablero y controles de juego.
- Cuatro modos de juego: clásica, rápida, mejor de tres y entrenamiento.
- Franja de instrucciones sobre piezas, casillas, movimientos, capturas,
  turnos, jaque, jaque mate, tablas, promoción, variante e historial.
- Selector de personalidades y selector de rivales/IA con arte local; la
  personalidad es solo estética. Se usan los retratos y textos aprobados sin
  introducir nombres nuevos desde este documento.
- Academia con cuatro lecciones: tablero y piezas, desarrollo y centro, jaque y
  jaque mate, promoción y finales.
- Vitrina de honores y progreso con logros y medallas.
- Footer ilustrado.

La portada de diez bloques y las cinco vistas están implementadas en `App.vue`;
la sesión real puntual cubrió la carga de Inicio y Jugar, pero la verificación
visual completa en navegador queda pendiente.

### 5.4 Iconografía, ornamentos y gráficos

- Iconografía y ornamentos locales, de trazo editorial coherente con gouache,
  tinta y textura de papel; sin iconos externos.
- Gráficos de estadísticas y progreso legibles en ambos temas, con texto y no
  solo color.
- Medallas y condecoraciones con forma reconocible y etiqueta textual; las
  imágenes se sirven en formatos locales optimizados.

Implementado con `Icono.vue`, `MedallaLogro.vue`, `VitrinaLogros.vue`, los
componentes `Progreso*.vue` y los ornamentos SVG de `public/art/jade-vi/`.

### 5.5 Inventario de arte

El arte original recortado y optimizado que sirve la interfaz está en
`public/art/jade-vi/`:

- `sky.webp`, `cartela.webp` y `footer.webp`: cabecera, emblema y pie ilustrado.
- `personaje-0.webp` a `personaje-4.webp`: personalidades en orden
  `PERSONAJES_HUMANOS`.
- `rival-0.webp` a `rival-4.webp`: rivales en orden `NIVELES_IA`.
- `academia-tablero-y-piezas.webp`, `academia-desarrollo-y-centro.webp`,
  `academia-jaque-y-jaque-mate.webp` y `academia-promocion-y-finales.webp`:
  portadas de los cuatro libros de Academia.
- `medalla-primera-victoria.webp`, `medalla-racha-tres.webp`,
  `medalla-victoria-facil.webp`, `medalla-victoria-dificil.webp`,
  `medalla-victoria-experto.webp`, `medalla-victoria-sin-ayudas.webp`,
  `medalla-diez-partidas.webp` y `medalla-serie-ganada.webp`: medallas de los
  ocho logros (rey, caballo, torre, alfil, dama, peón, loto y montaña).
- `separador.svg`, `esquina.svg`, `filigrana.svg` y `celosia.svg`: ornamentos
  vectoriales locales.
- Icono propio en `public/favicon.svg`.

Las hojas fuente se conservan intactas: `sky-original.png` y `source/cartela.png`,
`source/footer-original.png`, `source/personajes-sheet.png`,
`source/rivales-sheet.png` y `source/academia-medallas-sheet.png`. El recorte y
la optimización se realizaron como prerrequisito de `jv-9`; `jv-5` sigue
abierta en el tablero. El origen, las dimensiones y el peso real de cada recurso
servido están en [`art-inventory.md`](art-inventory.md). El arte heredado de
`public/art/` raíz se conserva aislado para `jv-10` y no se mezcla ni se
sobrescribe.

### 5.6 PWA e interfaz

- `index.html`, `public/manifest.webmanifest` y `public/sw.js` con identidad
  Jade VI, caché `jade-vi-v1`, precarga de los recursos nuevos y sin
  referencias a CONNECT IV ni al arte de `public/art/` raíz; icono local
  `public/favicon.svg`.
- Service worker cache-first, sin CDN ni descargas externas en ejecución.
- Implementado en `jv-9` y cubierto por pruebas unitarias de la PWA; la sesión
  real de Chromium headless verificó el service worker activo, la caché
  `jade-vi-v1` con 37 recursos y una recarga offline servida desde caché. La
  instalación y otros flujos offline en navegadores quedan pendientes.

## 6. Movimiento

- Aparición de vista y cambio de sección con transiciones breves y contenidas.
- Deslizamiento o colocación de piezas al realizar una jugada.
- Captura con marca clara del cambio de estado.
- Aviso de jaque y presentación de jaque mate o tablas con texto y símbolo.
- Celebración de victoria y presentación de desbloqueo de logro sin tapar el
  tablero ni impedir la lectura del resultado.
- Microinteracciones en focos, selección y controles.
- Todo el movimiento se anula con `prefers-reduced-motion`; sin animación, los
  cambios de estado siguen siendo visibles y comprensibles. Nada decorativo
  compite con el tablero. El respeto de `prefers-reduced-motion` está
  implementado en `tema.css` y en los componentes; su comportamiento real en
  navegador queda pendiente de verificación.

## 7. Responsive y estructura

- Sin desbordamiento horizontal en anchos de 1440, 1024, 768, 390 y 320 px.
- El tablero es la pieza central en todos los anchos; las secciones se apilan
  sin perder el orden de lectura ni la legibilidad de coordenadas.
- La portada conserva la estructura de diez bloques en este orden:

1. **Cabecera panorámica con marca central**: ilustración de cabecera y
   emblema de la marca con «Ajedrez 6×6».
2. **Navegación principal**: acceso a Inicio, Jugar/Duelo, Academia, Progreso y
   Configuración.
3. **Hero con tablero y controles de juego**: tablero 6 × 6, estado de la
   partida y controles inmediatos; incluye o da acceso al selector de variante
   y al de color/figura.
4. **Cuatro modos de juego**: clásica, rápida, mejor de tres y entrenamiento.
5. **Franja de instrucciones**: explicación breve con el vocabulario de
   piezas, casillas, movimientos, capturas, turnos, jaque, jaque mate, tablas,
   promoción, variante e historial.
6. **Selector de personalidades**: cinco personalidades humanas con arte local;
   solo estética.
7. **Selector de rivales/IA**: cinco rivales correspondientes a los cinco
   niveles con arte local.
8. **Academia con cuatro lecciones**: lecciones con demostración guiada y
   ejercicio interactivo.
9. **Vitrina de honores/progreso**: logros, medallas y acceso al progreso
   derivado de partidas reales.
10. **Footer ilustrado**: composición de pie con la textura e ilustración
    propias.

- El selector de variantes y el de color/figura aparecen también en la
  configuración y en la preparación de partida, con las mismas
  previsualizaciones derivadas del catálogo real.
- Las estadísticas y el progreso muestran desglose por variante, nivel y modo
  cuando corresponda, sin inventar valores.

## 8. Accesibilidad visual

- Foco visible y orden de tabulación coherente en todos los controles.
- Objetivo de contraste WCAG 2.2 AA para texto, iconos, bordes de foco y
  estados en ambos temas.
- No depender solo del color: piezas con forma/símbolo y texto; casillas
  legales, capturas, selección, última jugada y jaque con marcas y texto;
  variantes con nombre y fila principal; estados con etiqueta.
- Textos de anuncios y mensajes de estado accesibles para lectores de pantalla;
  diálogos modales con nombre, foco atrapado y cierre por teclado.
- Respeto de `prefers-reduced-motion`, objetivos táctiles suficientes y
  declaración `lang="es"`.
- El detalle y la verificación de accesibilidad viven en
  [`accesibilidad.md`](accesibilidad.md).

## 9. Criterios de calidad y verificación

- La dirección visual es ilustración 2D editorial de palacios de la China
  imperial, sin fotografía ni render 3D, coherente en ambos temas.
- Los temas claro «palacio de día» y oscuro «sala de laca» son equivalentes en
  jerarquía, componentes y legibilidad.
- El arte es local y proviene de `public/art/jade-vi/`; no hay fuentes,
  imágenes ni recursos externos ni descargas en ejecución.
- El diseño es responsive sin desbordamiento horizontal en 1440, 1024, 768, 390
  y 320 px; la sesión real de Chromium headless comprobó Inicio a 1440, 1024,
  768, 390 y 320 px y Jugar a 320 y 390 px sin desbordamiento horizontal. Queda
  pendiente la revisión del resto de vistas y anchos en navegador.
- El movimiento reducido está cubierto y nada decorativo compite con el tablero.
- Las previsualizaciones de variantes se derivan del catálogo real y no
  duplican posiciones iniciales.
- El contraste calculado sobre los tokens de `tema.css` está registrado en
  [`verificacion.md`](verificacion.md); no sustituye la medición sobre el render
  final. La revisión visual completa, responsive y de accesibilidad en
  navegador y la aceptación visual del PO quedan pendientes. Este documento no
  declara verificaciones no ejecutadas.

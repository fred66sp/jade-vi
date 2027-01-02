# DESIGN — Sistema visual de ajedrez 6×6

Sistema visual del producto. Este documento fija la dirección, los roles de
color, la tipografía, la forma, los componentes y los criterios de calidad. Los
tokens están implementados en `src/interfaz/tema.css` y los componentes en
`src/interfaz/`. La evolución artística «El Palacio de Jade» se encuentra en
curso: la primera entrega incorpora el sistema material, la cabecera dinámica,
la navegación, el pie y la primera composición de la Cámara de Estrategia; la
segunda entrega sustituye la tipografía por Niramit y KoHo y traslada el
lenguaje aprobado a la portada; la integración v2 prepara y sustituye los
recursos gráficos de cabecera, escenas, piezas, retratos, condecoraciones,
texturas y separadores. La configuración de partida adoptó la composición en
dos columnas con resumen visual (`jv-20`) y el rediseño visual `jv-42` la
recompone con cabecera interior compacta, opciones y previsualización del duelo
y el botón «Comenzar el duelo», reutilizando arte existente sin recursos nuevos;
la Academia (`jv-21`) adopta
la composición editorial de la Biblioteca Imperial con escenario propio y el
Progreso (`jv-22`) adopta la Sala de Honores; su refinamiento visual (`jv-54`)
consolida los colores semánticos de resultado, la evolución con niveles y
sentido, las barras sobre escala 0–100 %, las fechas de actividad y una única
vitrina de honores con contador. El refinamiento transversal
(`jv-23`) corrige la navegación a 320 px y ajusta el contraste del tema claro en
paneles de jade, cabecera del duelo y pie. El refinamiento artístico v3
(`jv-26`) renueva la portada con una escena protagonista a ancho completo,
contenido editorial HTML, indicadores reales, accesos ilustrados, tres
previsualizaciones de variantes y una vitrina de honores en jade oscuro; sustituye
el emblema, las mitades del pie y precarga los recursos nuevos en la PWA. El
refinamiento v4 (`jv-27`) recupera los paneles de protagonistas y la Biblioteca
Imperial, refina los botones del hero, la vitrina, la jerarquía tipográfica, el
fondo de laca con matiz de jade y el pie. El refinamiento `jv-37` eleva la
Cámara de Estrategia con cabecera editorial, tablero ampliado, paneles de jade y
cinabrio, bandejas de capturas, cartela de turno, acciones y Crónica del duelo.
El refinamiento `jv-38` incorpora los materiales de `jade-vi-duelo-texturas.zip`
(casillas de jade y marfil, texturas de paneles, barras y botones), redimensiona
la mesa a 690 px con un 90 % de superficie de juego y marco de grecas, rediseña
la barra de información como cartela de tres zonas, simplifica los paneles con
retratos circulares ampliados y el rey del color asignado, renombra las capturas
a «Capturas al adversario» y «Capturas al desafiante», elimina los iconos de la
botonera, dota a la Crónica de separador ornamental y altura equilibrada con la
columna derecha, amplía la vitrina al 74 % del conjunto de tres columnas
(máximo 930 px) y extiende el escenario ambiental con un fundido más tardío.
Las fichas narrativas de personajes y adversarios (`FichaPersonaje.vue`) abren
un único diálogo accesible desde Inicio, Configuración y el duelo, con diez
ilustraciones de cuerpo entero cargadas bajo demanda; en Inicio y Configuración
la selección se confirma solo desde la ficha y en partida la ficha es
informativa. El refinamiento imperial del modal lo ajusta al boceto de la
Emperatriz: reparto 50/50, doble borde dorado con radio reducido, cierre
centrado, fondo de retrato jade para personalidades o cinabrio para adversarios,
contenido y cita sin cartelas, dificultad sin cápsula, botón imperial de duelo y
transición de entrada y salida accesible. El PO confirmó que había revisado las
fichas y dio su visto bueno; compartió una captura de El Erudito en modo oscuro
de escritorio. El agente no tomó capturas propias. La
tipografía de titulares incorpora Takashi Japan Demo para uso no comercial, con
KoHo como respaldo de los glifos ausentes de la demo. La primera muestra P1
(`jv-65`) fue rechazada por el PO: el hero y el duelo recuperan su estilo
anterior, se retiran los patrones nuevos y las fichas conservan la navegación
circular y el fundido de opacidad; la revisión visual y la aceptación del PO
siguen pendientes y P2 no está implementado. La
verificación visual de estas vistas en Chromium headless está registrada en
[`verificacion.md`](verificacion.md) (secciones 22 y 25 para `jv-26` y `jv-27`); la
medición de contraste sobre el render final se registra en la sección 21 y la
aceptación visual del PO queda pendiente. La fuente
normativa de reglas y variantes es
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
Los tokens completos de tablero, piezas, duraciones, sombras, textura y escenas
ambientales (`--jv-escena-duelo`, `--jv-escena-portada`,
`--jv-escena-biblioteca` y `--jv-escena-honores`, con variante de día y de
noche en los dos bloques claros), los fondos del pie `--jv-pie-fondo-1..3`, así como las texturas
`--jv-textura-pergamino`, `--jv-textura-jade`, `--jv-textura-madera`,
`--jv-textura-celosia`, `--jv-textura-ondas`, `--jv-textura-bambu`,
`--jv-textura-cinabrio`, `--jv-textura-oro`, además de los materiales del duelo
`--jv-textura-casilla-jade`, `--jv-textura-casilla-marfil`,
`--jv-textura-panel-jade`, `--jv-textura-panel-cinabrio`,
`--jv-barra-turno-jade`, `--jv-barra-turno-cinabrio`, `--jv-boton-jade`,
`--jv-boton-marfil`, `--jv-boton-oscuro` y `--jv-boton-cinabrio`, viven en ese
fichero. El alias `--jv-textura-panel` resuelve `--jv-textura-jade` en oscuro y
`--jv-textura-pergamino` en claro, pero no tiene consumidor en producción:
`texturas/pergamino.webp` permanece disponible sin uso visual. El contraste se ha calculado sobre los tokens de
`tema.css` y se ha medido sobre el render final en Chromium headless (detalle en
[`verificacion.md`](verificacion.md), secciones 21 y 27).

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
| `--jv-victory` | `#2f6f63` | Estado semántico de victoria (jade) |
| `--jv-defeat` | `#a83a2a` | Estado semántico de derrota (cinabrio) |
| `--jv-draw` | `#7a5518` | Estado semántico de tablas (oro) |

### 2.2 Tema oscuro «sala de laca»

| Token | Valor | Uso |
|---|---|---|
| `--jv-bg` | `#101816` | Fondo general de laca con matiz de jade |
| `--jv-bg-2` | `#16211e` | Fondo secundario y bandas |
| `--jv-surface` | `#1b2723` | Superficie de paneles y tarjetas |
| `--jv-surface-2` | `#23332e` | Superficie secundaria y controles |
| `--jv-surface-3` | `#2d413b` | Tercera superficie de apoyo |
| `--jv-text` | `#f2e8d5` | Texto principal |
| `--jv-text-soft` | `#c7b79d` | Texto secundario y metadatos |
| `--jv-text-tenue` | `#a8977f` | Texto tenue |
| `--jv-border` | `#6b5a45` | Bordes y separadores |
| `--jv-border-strong` | `#917858` | Bordes reforzados |
| `--jv-accent-jade` | `#7fc7b6` | Acento celadón principal |
| `--jv-accent-cinnabar` | `#e07a63` | Acento cinabrio y sellos |
| `--jv-gold` | `#d6b26a` | Oro envejecido y filetes |
| `--jv-lacquer` | `#0b1110` | Laca oscura con matiz de jade en fondos y piezas |
| `--jv-focus` | `#9bdccf` | Anillo de foco visible |
| `--jv-victory` | `#7fc7b6` | Estado semántico de victoria (celadón) |
| `--jv-defeat` | `#e07a63` | Estado semántico de derrota (cinabrio) |
| `--jv-draw` | `#d6b26a` | Estado semántico de tablas (oro) |

### 2.3 Reglas de color

- Los colores fijos que no cambian con el tema (paleta del hero, paneles
  cinabrio, dorados cálidos, resultados de duelo, piezas fijas de los
  componentes) viven como tokens en `:root` de `tema.css` (`--jv-cinnabar-*`,
  `--jv-hero-*`, `--jv-oro-*`, `--jv-resultado-*`, etc.). Las sombras, velos y
  degradados con alfa usan canales RGB del mismo bloque (`--jv-rgb-*`) en
  `rgb(var(--jv-rgb-*) / alfa)`; así el render conserva el valor exacto en
  ambos temas.


- Los estados semánticos de victoria, derrota, tablas y jaque se acompañan
  siempre de texto o símbolo además del color. `--jv-victory` (jade),
  `--jv-defeat` (cinabrio) y `--jv-draw` (oro) son la fuente única de los
  colores de resultado en el donut, la leyenda, la evolución, los chips del
  historial y las barras; su contraste AA sobre `--jv-surface` y
  `--jv-surface-2` se comprueba en `tema.test.ts`.
- Las casillas del tablero alternan tonos derivados del papel y del jade,
  claramente diferenciables sin depender solo del contraste cromático; las
  coordenadas `a`–`f` y `1`–`6` son siempre legibles.
- Las piezas blancas se representan en marfil y las negras en laca negra, con
  forma, símbolo y etiqueta textual accesible; nunca se distinguen solo por
  color.
- El selector de variantes usa un acento distinto por variante (`imperial`,
  `caballeria`, `los-alamos`) sin depender solo del color: combina nombre,
  fila principal y previsualización derivada del catálogo real.
- El contraste calculado sobre los tokens de `tema.css` se registra en
  [`verificacion.md`](verificacion.md): en oscuro, `text/bg` 14,84 y
  `text-soft/surface` 7,85; en claro, `text/bg` 12,97 y
  `text-soft/surface` 7,79. El token `--jv-gold` claro se fijó en `#7a5518`
  para alcanzar AA sobre `--jv-bg` (5,50). Sobre paneles de jade los textos usan
  `--jv-jade-panel-text` y `--jv-jade-panel-text-soft` (en claro `#f0f7f4`),
  y el acento dorado de texto usa `--jv-jade-panel-gold` (`#f0d48e` en oscuro y
  `#fdf3dc` en claro). La medición sobre píxeles del render final en ambos temas
  y en 1440, 390 y 320 px no detectó texto por debajo del umbral AA tras el
  refinamiento de `jv-23` (sección 21); quedan fuera los estados transitorios no
  recorridos y la aceptación visual del PO.

## 3. Tipografía

- **Prosa e interfaz**: Niramit de Google Fonts, servida localmente bajo
  licencia OFL (`public/fonts/niramit-400.woff2`, `-500`, `-600`, `-700` y
  `OFL-Niramit.txt`), con tamaño base de 16 px e interlineado cómodo para
  lectura sostenida; jerarquía por tamaño, peso y espaciado.
- **Titulares**: Takashi Japan Demo (Yoga Letter) asume `--jv-font-display`
  para `h1`, `h2`, `h3`, títulos de tarjeta, nombres de variante, títulos de
  lección, marca del pie y títulos de diálogo de promoción. Los titulares usan
  un cuerpo más contenido y un interlineado amplio del 185 %
  (`--jv-leading-display: 1.85`, con 1 rem de margen superior bajo el
  antetítulo en portada) para evitar que los trazos inferiores de `y`, `j`, `q`
  y `g` se corten. El color se resuelve con degradado recortado a la
  tipografía: `--jv-title-gradient` (pergamino a oro en claro; marfil a oro en
  oscuro) sobre superficies de página y `--jv-title-gradient-inverse` (marfil
  cálido a oro) sobre la portada, paneles de jade y pie; las etiquetas,
  contador de vitrina y controles conservan color sólido; el título de la
  vitrina usa Takashi Japan. Se sirve localmente
  como `public/fonts/takashi-japan-400.ttf` con declaraciones de peso 400 y 700
  sobre el mismo archivo para evitar el engrosado sintético. Su licencia
  Freeware, Non-Commercial y el aviso del autor están en
  `public/fonts/TakashiJapan-LICENSE.txt`; el PO autoriza su uso únicamente no
  comercial. La descarga gratuita es una demo con juego de caracteres limitado
  (`Í`, `Ó`, `Ñ` mayúsculas y símbolos como `¿ ¡ « » × · — –` ausentes): el
  fallback de la pila es KoHo y los diálogos mantienen KoHo para no depender de
  glifos ausentes. No se sirve la variante Itálica porque ningún titular la usa.
- **Títulos funcionales y etiquetas de sección**: KoHo de Google Fonts, servida
  localmente bajo licencia OFL (`public/fonts/koho-400.woff2`, `-500`, `-600`,
  `-700` y `OFL-KoHo.txt`), cubre etiquetas, controles, diálogos, contador de
  vitrina y textos de interfaz; también es el respaldo de los glifos ausentes de
  Takashi Japan.
- **Coordenadas, notación e historial**: KoHo asume también el rol de
  `--jv-font-mono` para coordenadas de casilla, notación de jugadas, contadores
  y listas de movimientos. La interfaz emplea Niramit para prosa, KoHo para
  etiquetas, controles y mono, y Takashi Japan para titulares con KoHo como
  respaldo. Los nombres de personajes y rivales (portada, Configuración y
  duelo) y los títulos de las lecciones (portada y Academia) usan Takashi Japan
  con cuerpo contenido, interlineado amplio (1,68–2,05) y tinta dorada del tema
  para no depender de blanco puro en tema oscuro.
- **Roles por familia**: Takashi Japan para titular principal, títulos de
  sección, nombres de personajes y adversarios, nombres de variantes y títulos
  de tratados; Niramit para prosa, botones y navegación; KoHo para
  estadísticas, notación, contadores y respaldo de Takashi Japan.
- Sin fuentes externas ni CDN. Los textos de interfaz mantienen tamaño y
  contraste legibles en ambos temas y en los anchos soportados; los tokens
  `--jv-font`, `--jv-font-title`, `--jv-font-display` y `--jv-font-mono` son la
  fuente única y declaran las caras locales con `font-display: swap`. La demo
  de Takashi Japan no incluye mayúsculas acentuadas (`Í`, `Ó`, `Ñ`) ni signos
  españoles (`¿`, `¡`, `«`, `»`); KoHo actúa de respaldo y los textos de la
  portada no dependen de esos glifos.

## 4. Forma y profundidad

- **Jade imperial y celadón**: superficies principales de paneles y barras de
  navegación; en el tema claro aportan contraste cálido sobre el pergamino y
  en el oscuro se hunden en laca y jade profundo con iluminación localizada.
- **Laca oscura y madera**: fondos, marcos y superficies de profundidad; los
  tokens `--jv-jade-panel-1..3`, `--jv-wood` y `--jv-wood-deep` fijan la
  gradación material sin depender de un filtro global sobre el tema claro.
- **Papel de arroz, marfil y pergamino**: fondos y superficies de lectura con
  textura contenida, sin ruido que reduzca la legibilidad
  (`--jv-paper-1`, `--jv-paper-2`, `--jv-bg`, `--jv-surface`). Los bloques
  `.panel`, las tarjetas `.libro` de Academia y la narrativa de
  `FichaPersonaje.vue` usan `--jv-ficha-contenido-1/2`: lino cálido
  (`#e9dcc4`–`#e0cfb1`) en tema claro y gradación jade oscura en tema oscuro,
  sin imágenes de pergamino.
- **Filetes de oro envejecido**: bordes, separadores y remates finos que marcan
  jerarquía sin saturar (`--jv-gold`, `--jv-gold-bright`, `--jv-gold-deep`).
- **Acentos de jade y cinabrio**: foco, selección, confirmaciones, sellos y
  acentos puntuales.
- **Motivos de celosía y nubes**: patrones de apoyo en cabeceras, pies,
  vitrinas y separadores, con baja densidad y sin invadir el tablero.
- **Esquinas y sombras contenidas**: radios moderados, profundidad en dos
  niveles y sin materiales ajenos a la dirección de palacios de la China
  imperial. El tema oscuro tiene paleta, escenas nocturnas y paneles propios;
  no es un filtro de oscurecimiento del tema claro.
- **Barras de desplazamiento**: pistas y pulgares propios con los tokens
  `--jv-scroll-track`, `--jv-scroll-thumb` y `--jv-scroll-thumb-hover`; en
  tema claro son pergamino y oro envejecido con jade al pasar el cursor, y en
  oscuro laca y oro con celadón al pasar el cursor. Se aplican con
  `scrollbar-color`/`scrollbar-width: thin` y `::-webkit-scrollbar-*`, con
  contraste mínimo 3:1 frente a la pista y sin animación.

## 5. Componentes

Los componentes están implementados en `src/interfaz/` (`jv-9`) y consumen los
tokens de `tema.css`, agrupados por áreas: `app/` (`App.vue`,
`VistaConfiguracion.vue` y `PieJade.vue`), `inicio/` (`VistaInicio.vue`),
`comun/` (`CabeceraSeccion.vue`, `FichaPersonaje.vue`, `Icono.vue`,
`IconoCandado.vue`, `SeparadorOrnamental.vue`, `DialogoConfirmacion.vue` y
`etiquetas.ts`), `juego/` (`VistaJuego.vue`, `CronicaJuego.vue`,
`AccionesJuego.vue`, `DialogoResultado.vue`,
`TableroAjedrez.vue`, `TableroDemo.vue`, `PanelJugador.vue` y
`BandejaCapturas.vue`), `preparacion/`
(`PreparacionPartida.vue`, `PreferenciasPartida.vue`, `ElencoPartida.vue` y
`PreviaPartida.vue`), `academia/` (`Academia.vue`, `IndiceAcademia.vue`,
`LecturaLeccion.vue` y `TallerLeccion.vue`) y `progreso/`
(`VistaProgreso.vue`, `ProgresoCondecoraciones.vue`, `ProgresoHistorial.vue`,
`DialogoDesbloqueo.vue`, `VitrinaLogros.vue`, `MedallaLogro.vue`,
`ProgresoActividad.vue`, `ProgresoBarras.vue`, `ProgresoDonut.vue` y
`ProgresoLinea.vue`). Las pruebas unitarias están en verde; las sesiones reales en
Chromium headless están registradas en [`verificacion.md`](verificacion.md),
mientras que la aceptación visual del PO queda pendiente.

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
  visible; áreas táctiles suficientes y etiquetas accesibles. La familia
  compartida `.boton` de `tema.css` usa `border-image` (`slice 20 fill`, borde
  12 px) con cuatro texturas de `duelo/`: `--jv-boton-jade` (`.primario` y
  `.accion-jade`), `--jv-boton-oscuro` (`.secundario`, `.accion-oscura` y base
  `.boton`), `--jv-boton-marfil` (`.especial` y `.accion-marfil`) y
  `--jv-boton-cinabrio` (`.destructivo`, `.peligro`, `.accion-cinabrio` y
  `.accion-abandonar`); comparte hover, active, deshabilitado y `focus-visible`
  de 3 px sin deformar las esquinas. El hero usa `.hero-boton` y el duelo
  `.juego-acciones .boton`, con recetas locales propias. Los tres botones
  «Elegir en Configuración» de las variantes reutilizan `hero-boton-laca` con
  `configurar.webp` a 24 px, sin la base global `.boton`; son más pequeños
  (`min-height: 54px`, texto de 0.9 rem en `--jv-boton-laca-texto`: oro cálido
  en oscuro y marrón oscuro sobre fondo marfil dorado en claro) y separan la acción
  de los datos con 0.75 rem.
- Diálogos accesibles de resultado, confirmación, desbloqueo de logro y
  promoción, con gestión de foco y cierre por teclado. Todos se centran
  vertical y horizontalmente en el viewport: confirmación, desbloqueo y
  resultado comparten `.dialogo` (`position: fixed; top: 50%; left: 50%;
  transform: translate(-50%, -50%)`), la promoción usa `.overlay-promocion`
  fijo y las fichas `.ficha-capa` en rejilla centrada.
  Los botones de los diálogos `.dialogo` usan el acabado normal de laca con
  borde, filete interior y punto; `.dialogo .boton.primario` conserva el jade
  intenso. El relleno `0.5rem 1.4rem 0.7rem` compensa la métrica de Niramit
  para centrar ópticamente el texto.
- Aspecto de aplicación: `body` usa `user-select: none` (los campos editables
  recuperan `user-select: text`) y se suprime el menú contextual del botón
  derecho con `contextmenu.preventDefault()`; en Wails se fija
  `DefaultContextMenuDisabled: true`.
- **Cabecera interior común** (`CabeceraSeccion.vue`, `jv-42`): componente
  `header.cabecera-seccion.panel` con props `idTitulo`, `titulo`, `descripcion`
  (opcional) y `medallon`; icono temático a la izquierda, `<h1>` con Takashi
  Japan y descripción en Niramit, textura de jade (`--jv-textura-jade`),
  degradado sutil y borde dorado, sin etiquetas de capítulo ni ornamentos. Se
  aplica a Configuración, Academia (solo en la vista de índice) y Progreso; a
  1440 px mide 105 × 1180 px en las tres vistas y su izquierda coincide (x 130).
  Reutiliza tres recursos servidos mediante el mapa `MEDALLON_CABECERA` de
  `arte.ts`: `portada/botones/configurar.webp`,
  `portada/botones/academia.webp` y `portada/honors-medallion.webp` (desde
  `jv-57`, iconos WebP sin medallón circular en esas mismas rutas), con
  `width: clamp(56px, 5.4vw, 76px)` y `52px` en ≤ 640 px sin cambios y sin
  recursos gráficos adicionales propios de la cabecera.
- La configuración (`jv-20`, rediseñada en `jv-42`) mantiene el escenario de la
  Sala de Honores de Progreso (`--jv-escena-honores`) anclado al borde inferior
  de la barra de navegación, con la clase compartida `.escena-ambiental`, sobre
  la cabecera interior común descrita arriba («Prepara la partida»). Usa el
  contenedor general `.contenedor` de 1180 px (retirado el contenedor propio de
  1320 px), con `display: grid; gap: clamp(0.75rem, 1.5vw, 1rem)` entre cabecera
  y preparación y el `padding-block` estándar de Academia y Progreso
  (`clamp(1rem, 2.4vw, 2rem) clamp(2rem, 4vw, 3rem)`); se eliminan los
  modificadores `.vistas-configuracion` y `.pie-configuracion` y los estilos
  `.vista-cabecera*`.
- La composición es de dos columnas por encima de 980 px y de una sola columna
  en 980 px o menos, con reparto `minmax(0, 1.4fr)` para las opciones y
  `minmax(0, 0.72fr)` para «Tu duelo» (revisado en `jv-64`: la columna de
  opciones ocupa dos terceras partes y «Tu duelo» queda más estrecha); todos
  los ajustes caben en una única pantalla, sin asistentes. Los paneles de
  opciones son imperiales de jade (`--jv-jade-panel-*`,
  textura `--jv-textura-jade` y filete dorado, sin los pseudo-elementos
  `.seccion::before`/`.seccion::after` que pintaban `esquina.svg` en las
  esquinas) y el panel de adversarios usa laca cinabrio con los valores de la
  portada (`#742821`/`#521814`/`#320c0a`, texto `#fbf0dd`/`#f0d9be`, oro
  `#f3d89a`, textura `--jv-textura-cinabrio`); se conservan las texturas de jade
  y cinabrio.
- **Variantes**: tres tarjetas homogéneas (Imperial, Caballería, Los Álamos)
  con fila gráfica de seis piezas blancas originales en el orden de
  `VARIANTES[id].filaPrincipal` (`RNBQKR`, `RNBQKN`, `RNQKNR`) derivadas de la
  fuente de datos (`imagenPieza("blancas", tipo)`), nombre, descripción, chip
  de promociones y chip «◆ Seleccionado» con marco dorado en la elegida; se
  elimina el chip textual «Fila principal: …» y no hay `TableroAjedrez` dentro
  de las tarjetas.
- **Color**: tres tarjetas homogéneas con rey blanco para Blancas, rey negro
  para Negras y ambos reyes para Aleatorio (`imagenPieza`), y el aviso «Las
  blancas mueven siempre primero, elijas el color que elijas.»; las tarjetas
  son compactas en todos los anchos (sin la ampliación a 5 rem de la iteración
  anterior) y la rejilla de selectores usa `align-items: start` para no forzar
  huecos internos.
- **Modo**: cuatro tarjetas homogéneas en rejilla 2×2 de escritorio (una
  columna hasta 460 px) con los iconos existentes de `Icono.vue` (`clasica`,
  `rapida`, `mejor_de_tres`, `entrenamiento`), descripción y nota de serie solo
  en `mejor_de_tres`; se elimina la nota duplicada «La serie se juega al mejor
  de tres partidas.».
- **Personajes y adversarios**: paneles de jade y cinabrio con los diez
  retratos existentes (434 × 362, `img.retrato-opcion`, `alt` originales) en
  tarjetas uniformes convertidas en `<button type="button">` con `aria-pressed`,
  `aria-haspopup="dialog"` y foco visible que abren la ficha narrativa en lugar
  de cambiar la selección; se eliminan los radios `input[name=personaje]` e
  `input[name=nivel]`. La selección solo se confirma desde el modal con
  «Elegir personaje» o «Elegir adversario» (`inicio.personalidadAccion`,
  `inicio.adversariosAccion`), y cerrar la ficha no la modifica. La selección
  visible combina marco dorado, distintivo ◆ y texto accesible «Seleccionado».
  Las tarjetas de personaje muestran solo retrato y nombre; las de adversario
  añaden su nivel de dificultad visible. La previsualización muestra el
  personaje con `personaje.<id>.previa` y el adversario con
  `nivel.<id>.desc`, y sus retratos son botones (`previa-retrato-boton`,
  `aria-haspopup="dialog"`) que abren la ficha correspondiente sin cambiar la
  selección. El botón fija su ancho en `min(100%, 112px)` (88 px hasta 640 px)
  y el retrato lo ocupa al 100 %, de modo que queda centrado en su figura
  (`justify-items: center`); la figura separa retrato y texto con un `gap` de
  0.55 rem.
- **«Tu duelo»** (`fieldset.seccion.panel.resumen` con `<legend>Tu duelo</legend>`,
  clave `config.duelo`): panel `fieldset` como el resto de paneles; retratos
  enfrentados de jade (jugador) y cinabrio (adversario) sin sello central; un
  único `TableroAjedrez` de solo lectura y compacto (340 px de ancho dentro de
  `.previa-tablero` de 360 px), orientado al color elegido con
  `crearEstadoInicial(variante)`; banda compacta `dl.resumen-datos` con cuatro
  datos (Variante, Modalidad, Dificultad y Color; etiquetas en Niramit de
  0.7 rem mayúsculas y valores en Niramit 0.92 rem/700); y botón principal
  «Comenzar el duelo» (`config.empezar`) con el jade intenso de
  `.boton.primario`: degradado verde con luz superior, borde y filete dorados,
  texto oro cálido `#f0d48e`, relleno interior y estados hover, active,
  disabled y foco. Se conserva al 100 % de ancho y con alto mínimo 52 px. Se eliminan el encabezado «Previsualización del
  duelo», el chip de variante, las etiquetas «Personaje elegido» y «Adversario
  elegido», el sello ◆ central, la fila «Empiezan: Tú / La máquina / Se sortea»,
  el texto resumen `sr-only` y el computed `resumen`. El panel es sticky en
  escritorio solo con `@media (min-width: 981px) and (min-height: 860px)` y
  `top: 0.75rem`; a 1440 × 900 mide 396 × 865 px y cabe en 900 px.
- **Ajustes generales**: interruptores accesibles
  `input[type=checkbox][role=switch][name=ayudas|sonido]` con pista y bola que
  conservan `aria-checked` sin texto «Activado»/«Desactivado»; selector
  segmentado de apariencia con radios `name="apariencia"` y valores
  `""`/`light`/`dark`, sincronizados con `App.vue` (`cambiarPreferencias`,
  cabecera global).
- Tipografía: descripciones y notas en Niramit 0.875 rem/1.45; nombres de
  variante, modo y color en Niramit 0.95 rem/700; nombres de personajes y
  adversarios en Takashi Japan 0.92 rem/1.5; `previa-nombre` en Takashi Japan
  0.95 rem; descripciones de la previa en Niramit 0.82 rem/1.4; leyendas de
  panel 0.78 rem; nivel de adversario 0.72 rem. Etiquetas de 0.6 rem o mayores,
  estados unificados de selección, `focus-within`/`focus-visible` (`outline` de
  3 px), hover y active. Reutiliza solo arte servido (piezas blancas y
  `negras-rey.webp`, diez retratos, texturas `jade`, `cinabrio`, `madera`,
  `duelo/boton-jade.webp`, grano CSS y tokens de `tema.css`), sin recursos
  gráficos nuevos (se retira `esquina.svg` de los paneles); los ornamentos
  disponibles sin consumo (`cartela`, `dragon`, `borla`, `ondas`, `bambu`, `oro`)
  no se usan.
- Implementado en `PreparacionPartida.vue`, `FichaPersonaje.vue`, `fichas.ts`,
  `CabeceraSeccion.vue`, `App.vue`
  (sección de Configuración ya sin los modificadores `.vistas-configuracion` y
  `.pie-configuracion`), `Academia.vue`, `VistaProgreso.vue`, `arte.ts`
  (`MEDALLON_CABECERA`) y `textos.ts` (`config.duelo`, `config.empezar`,
  `config.descripcion` con «adversario», `config.resumen.*`,
  `personaje.<id>.previa`; eliminadas quince claves obsoletas, entre ellas
  `config.previa`, `config.personajeElegido`, `config.rivalElegido`,
  `config.comienza*`, `config.activado`, `config.desactivado`, `config.resumen`,
  `config.rondaSerie` y `config.variante.fila`), con pruebas en
  `PreparacionPartida.test.ts`, `CabeceraSeccion.test.ts`, `App.test.ts`,
  `arte.test.ts` y `textos.test.ts`.

### 5.3 Primera entrega artística: cabecera, navegación, pie y Cámara de Estrategia

- **Cabecera dinámica**: cabecera panorámica de altura contenida con cinco
  paisajes WebP v2 (`public/art/jade-vi/cabeceras/*.webp`), uno elegido al azar
  al iniciar la aplicación. Pulsar la cabecera navega a Inicio y cambia de
  paisaje sin repetir el actual. El emblema es independiente y transparente
  (`emblema.webp`, 442 × 236, WebP con alfa VP8X/ALPH), sin halo rectangular,
  y la lógica de rotación no depende del recurso concreto; cada paisaje define
  su posición vertical de encuadre.
- **Navegación y controles**: barra de jade oscuro con textura de celosía
  (`texturas/celosia.webp` en `.cabecera-barra::before`) exterior al bloque
  central; `.navegacion` es un grupo opaco de jade lacado con borde fino de oro
  envejecido para que la celosía no atraviese los nombres ni el fondo del
  grupo, y donde conviven los cinco destinos, el sonido y la apariencia. El
  foco y los estados activos mantienen contraste en ambos temas. Desde `jv-58` los siete controles
  usan pictogramas ilustrados WebP sin medallón circular en lugar de los SVG de
  `Icono.vue` (que se conserva sin cambios para iconos interiores): los seis
  recursos nuevos de `menu/` (`inicio`, `sonido-activo`, `sonido-silenciado`,
  `tema-claro`, `tema-oscuro` y `tema-automatico`) y cuatro rutas reutilizadas sin
  duplicar ficheros (`jugar.webp`, `academia.webp` y `configurar.webp` de
  `portada/botones/`, y `honors-medallion.webp` de `portada/`), concentrados en
  `ICONOS_MENU` (`src/interfaz/arte.ts`). Sonido elige activo o silenciado según
  `sonidoActivo` y apariencia elige sol (`light`), luna (`dark`) o sol-luna
  automático (`""`); las etiquetas `nav.*`, `aria-label`, `aria-pressed` y
  `aria-current="page"` no cambian. Las imágenes son decorativas (`alt=""`,
  `aria-hidden="true"`), con `.icono-menu` a **24 × 24 px** y
  `object-fit: contain` en todos los anchos. Los cinco `.nav-boton` comparten
  `min-height: 44px`, `gap: 0.5rem`, `padding: 0.35rem clamp(0.65rem, 1.4vw, 1.25rem)`,
  `font-family: inherit`, `font-size: 0.95rem`, `font-weight: 700` y
  `line-height: 1.2`, y los dos botones de acción son medallones opacos de
  `44 × 44 px` con jade y oro. La sección activa conserva fondo jade luminoso,
  borde `--jv-gold-bright`, texto `--jv-paper-1` y filete inferior dorado
  (`::after`), frente al fondo interior más oscuro y el texto marfil atenuado de
  los inactivos.
- **Pie**: pie común con dos recursos independientes
  (`pie/izquierda.webp` y `pie/derecha.webp`, 600 × 533 cada uno), texto HTML
  central con marca, lema e información, ornamento `separador.webp` y
  adaptación móvil; `footer.webp` se conserva fuera del directorio servido
  como fuente no consumida directamente.
- **Cámara de Estrategia**: escena ambiental imperial anclada al borde inferior
  de la barra de navegación, con altura fija según viewport y fundido inferior
  (`--jv-escena-duelo`, día y noche), sin escalar con la altura del contenido.
  El refinamiento `jv-37` compone la vista en tres columnas de escritorio con un
  contenedor de hasta 1360 px; `jv-38` reduce cada columna lateral 15 px (de
  272 a 257 px) y destina los 30 px recuperados al tablero central: 708 px de
  mesa y 690 px de tablero SVG funcional cuadrado. La superficie de juego ocupa
  el 90 % del ancho del tablero y el 87,7 % del ancho exterior de la mesa: las
  casillas pasan de 80 a 90 unidades con margen de 30, las coordenadas se
  mantienen en la banda del marco y el marco SVG conserva doble filete dorado,
  línea interior y grecas ornamentales en las cuatro esquinas. Las casillas
  conservan las texturas de jade y marfil con patrones deterministas de
  rotación, espejo y recorte; las piezas se escalan a 60 × 84 dentro de la
  casilla de 90. La cabecera es una composición editorial integrada en la escena
  con antetítulo «Cámara de Estrategia», título «El duelo» en Takashi Japan
  entre ornamentos `separador` y línea secundaria con variante, modo, nivel y
  color. La barra situada sobre el tablero comparte su anchura exacta y se
  organiza como cartela imperial en tres zonas: tiempo transcurrido en placa
  izquierda, turno dominante en el centro con resplandor dorado (turno del
  desafiante, turno del adversario, adversario pensando, jaque y partida
  finalizada) y número de movimientos en placa derecha, sobre marcos de jade o
  cinabrio con ribetes dorados. Los paneles de contrincantes se simplifican y
  ganan presencia: medallón transparente ampliado hasta 168 px de caja cuadrada
  (`retratos/medallones/*`, 448 × 448 px con alfa, máscara individual ajustada
  al contorno real y medallón visible normalizado a 400 px), mostrado con
  `object-fit: contain`, sin `border-radius`, máscaras CSS ni recortes
  adicionales; nombre, nivel del adversario o contador discreto de ayudas del
  desafiante y el rey del color asignado con las piezas existentes, sin tiempo,
  movimientos, indicador de turno ni texto de color; Desafiante en jade y
  Adversario en cinabrio con
  texturas de panel, borde dorado reforzado, doble filete y esquinas
  ornamentales de 36 px. El medallón de cada contrincante es un `<button>`
  (`.retrato-marco.retrato-boton`, `aria-label` «Abrir ficha de {personaje}»,
  `aria-haspopup="dialog"`) que abre la ficha narrativa informativa sin cambiar
  la partida ni ofrecer acción de selección; mientras la ficha está abierta, el
  tablero, las ayudas, Deshacer y las acciones de partida quedan bloqueados.
  Bajo cada contrincante hay una bandeja independiente de
  capturas —«Capturas al adversario» a la izquierda y «Capturas al desafiante» a
  la derecha— con las piezas reales del tablero, agrupación con contador, altura
  fija (92 px escritorio, 90 px móvil), estado vacío y texto accesible; los
  datos se derivan del historial real sin estado paralelo. Las acciones viven en
  un panel propio con dos grupos (Ayudas de juego y Gestión de partida) y
  botones sin iconos con marcos gráficos de jade (Sugerir jugada, Deshacer y
  Otra partida), marfil y oro (Aviso), laca oscura (Nueva partida) y cinabrio
  (Abandonar partida); los textos son HTML en tonos cálidos —oro `#f0d48e`,
  `#ecd5a1` y `#ffe4b0`, nunca blanco puro, con texto oscuro sobre marfil— y
  las esquinas no se deforman. El texto se centra en el marco visible con
  `line-height: 1` y `padding: 0.08rem 0.35rem 0.3rem`, compensando la sombra
  inferior del arte; conservan hover, foco visible, activo y deshabilitado
  propios. La Crónica del duelo
  comparte el acabado de jade, esquinas y oro de los paneles, con título
  editorial centrado, separador ornamental `separador.webp`, numeración,
  notación existente, marcas de bando, última jugada resaltada y desplazamiento
  interno; en escritorio estira su altura para igualar la columna de acciones
  (≈331–333 px). La vitrina de condecoraciones mantiene las ocho condecoraciones
  reales del personaje de la partida (`jv-88`) con el mismo bloque «La Vitrina
  de Honores» y el subtítulo por personaje de la portada («Cada victoria de
  {personaje} escribe una página de tu historia.»), heredando el estilo propio
  de `VitrinaLogros` (textura de jade, doble filete y esquinas), sin la línea
  del botón de portada, ampliada al
  74 % del conjunto visual de tres columnas (930 px a 1440, 74 % de 1259 px) y
  precedida por un separador ornamental `separador.webp` (separador-duelo),
  centrada bajo el conjunto, con 52 px hasta el separador, 24 px entre este y la
  vitrina y 58 px inferiores (74 px hasta el pie) en escritorio; 32 px, 20 px y
  44 px en móvil (60 px hasta el pie). El escenario de la Cámara se extiende hasta
  `clamp(720px, 112svh, 1020px)` (1008 px a 1440 × 900), con fundido iniciado
  al 74 % y un velo progresivo que evita el corte prematuro a negro uniforme y
  conserva el encuadre sin ampliar desproporcionadamente la ilustración. Esa
  geometría y tratamiento se definen una sola vez en `.escena-ambiental`
  (`tema.css`) y los comparten las escenas de Academia, Progreso y
  Configuración, que conservan su imagen y encuadre propios. El
  final de partida usa una cartela imperial con titular Takashi Japan,
  ornamentos, cromática por resultado, motivo real y acciones existentes,
  centrada en el viewport con velo atenuado. En tableta (hasta 1120 px) el tablero conserva hasta 690 px, los
  paneles pasan a rejilla horizontal con medallón de 72 px de caja cuadrada y
  el rey a la derecha, la Crónica y las acciones quedan igualadas y la vitrina
  se ajusta a
  690 px; en móvil el orden prioriza cartela de turno, tablero a máxima anchura,
  contrincantes compactos con medallón de 42 px de caja cuadrada, capturas,
  acciones, crónica y vitrina, con una columna por debajo de 380 px.
- **Portada (`jv-19`, recursos v2 en `jv-24`, refinamientos v3 en `jv-26` y v4 en `jv-27`)**:
  la portada actual se describe en 5.4. Las piezas del tablero son imágenes
  WebP dentro del SVG funcional; los retratos son tarjetas rectangulares
  enmarcadas y las condecoraciones usan su ilustración propia por logro y
  estado. La configuración de partida incorpora la composición en dos columnas
  descrita en 5.2 (`jv-20`, rediseñada en `jv-42`), la Academia incorpora la composición editorial
  descrita en 5.8 (`jv-21`) y el Progreso adopta la composición de la Sala de
  Honores descrita en 5.9 (`jv-22`).

### 5.4 Secciones de la portada

La portada (`jv-26`, refinada en `jv-27`) mantiene este orden:

- **Escena protagonista**: un solo fondo día/noche a ancho completo bajo la
  navegación (`--jv-escena-portada`,
  `escenas/portada-v3-dia.webp`/`portada-v3-noche.webp`), sin mezclar escenas.
- **Contenido editorial HTML**: a la izquierda sobre veladuras localizadas,
  con antetítulo «El Palacio de Jade», título «El arte del ajedrez en su forma
  esencial», descripción y acciones refinadas: «Jugar ahora» como botón
  principal de jade esmaltado con borde dorado y relieve, «Entrar en la
  Academia» en marfil y oro envejecido con icono de libro y la misma altura, y
  «Configurar partida» como acción discreta de laca o jade translúcido. Sus
  iconos son WebP con alfa sin medallón circular (`portada/botones/*.webp`,
  sustituidos en `jv-57` por los recursos de `jade-vi-iconos-v2.zip` con las
  mismas rutas, sin máscara ni filtros), y la cartela «Continuar partida» usa el
  suyo. Los cuatro comparten estados de reposo, hover, pulsación, foco visible y
  deshabilitado, usan la clase local `.hero-boton` (no la base `.boton` global)
  y respetan `prefers-reduced-motion`. La botonera forma una rejilla de dos
  columnas y dos filas en escritorio (una columna en móvil), con botones de
  60 px de alto, etiquetas Niramit de 16 px y peso 700, iconos de 36 × 36 px
  (44 × 44 px en `jv-41`, 48 × 48 px en `jv-57`, reducidos a 36 × 36 px en
  `jv-65`), 8 px de separación y contenido alineado a la izquierda; los colores diferencian jade
  (Jugar ahora), marfil (Entrar en la Academia) y laca oscura (Configurar
  partida y Continuar partida). Cuando existe partida recuperable aparece el
  botón «Continuar partida» con su icono; nunca se muestra sin partida. En tema
  claro el fundido inferior del hero (`--jv-hero-velo-inferior`) es localizado:
  transparente hasta el 62 %, velo gradual al 84–96 % y `--jv-bg` al 100 %,
  para conservar silueta y color de la escena. El velo lateral
  `--jv-hero-velo-lateral` también cambia por tema: sepia cálido con menor
  opacidad en claro, frente al verde oscuro de laca en el tema nocturno.
- **Paneles de resumen (`jv-41`, recursos sustituidos en `jv-57`)**: cuatro
  tarjetas equilibradas bajo el hero con su icono WebP
  (`portada/*-medallion.webp`, sin medallón circular desde `jv-57`, sin recorte
  ni deformación y con caja `clamp(44px, 4vw, 56px)` sin cambios), una cifra
  real derivada del dominio y del catálogo —3
  variantes, 5 personalidades, 5 adversarios y 8 condecoraciones—, título HTML,
  descripción breve y una acción discreta. Las tarjetas usan el fondo de
  bloque `--jv-ficha-contenido-1/2` (lino cálido en claro, jade oscuro en
  oscuro). Las tres primeras conducen a
  Configuración y la de condecoraciones a Progreso reutilizando
  `cambiarVista`; la rejilla muestra cuatro columnas en escritorio, dos en
  tablet y una en móvil, con ambos temas coherentes.
- **«Elige tu camino»**: tres entradas ilustradas con título HTML: «Jugar»,
  «Academia» y «Progreso», con sus recursos `accesos/*.webp`.
- **«Las variantes de Jade VI»**: tres previsualizaciones reales de
  `TableroAjedrez` derivadas del catálogo (`imperial`, `caballeria`,
  `los-alamos`), con fondo lino cálido en tema claro mediante
  `--jv-ficha-contenido-1/2`, y botón «Elegir en Configuración» con el engranaje
  `portada/botones/configurar.webp` de 24 px y el acabado de laca del hero.
- **«Los protagonistas del duelo»**: dos paneles equilibrados de igual anchura.
  El izquierdo, en jade profundo con textura y esquinas doradas, reúne las
  cinco personalidades humanas; el derecho, en laca cinabrio con el mismo
  tratamiento ornamental, reúne los cinco adversarios y su nivel. Ambos
  reutilizan los retratos, catálogos y estado de selección existentes, muestran
  la selección con borde, sello y `aria-pressed`, y al pulsar un retrato o
  tarjeta abren la ficha narrativa (`aria-haspopup="dialog"`) donde «Elegir
  personaje» o «Elegir adversario» confirma la selección sin duplicar estado;
  cerrar la ficha no cambia la selección y las acciones de pie «Elegir
  personaje» y «Elegir adversario» conducen a Configuración con el acabado de
  laca del hero, sin icono, alto mínimo 56 px, relleno interior
  `0.7rem 2rem`, texto de 0.95 rem con los tokens `--jv-boton-laca-*` (laca y
  oro en oscuro; marfil dorado y marrón cálido en claro). En pantallas pequeñas se apilan y los retratos pasan a dos
  columnas o a una columna centrada cuando hace falta.
- **«Biblioteca Imperial»**: bloque editorial con antetítulo «Academia de
  Estrategia · La Biblioteca Imperial», titular «El conocimiento afina el
  cálculo.», descripción y botón «Entrar en la Academia»: reutiliza el diseño
  de botón claro del hero (`hero-boton hero-boton-marfil`), con el icono
  ilustrado `portada/botones/academia.webp` de 24 px y sin la base `.boton`.
  La escena
  `--jv-escena-biblioteca` del tema actúa como fondo ambiental bajo una
  veladura de jade; a la derecha se exponen como volúmenes sobre estante de
  madera las ocho portadas de la Academia en dos filas de cuatro columnas,
  sin leyenda de número ni título debajo de cada imagen (el nombre accesible del
  botón sigue siendo «Abrir la lección {número}: {título}»), con acceso directo
  a cada lección mediante la propiedad `leccionInicial` de `Academia.vue`.
- **«La Vitrina de Honores»**: vitrina compartida en jade oscuro con marco
  doble dorado, esquinas ornamentales y ocho condecoraciones reales del
  personaje activo (`jv-88`); el título y el contador ganan protagonismo, con
  subtítulo «Cada victoria de {personaje} escribe una página de tu historia.»
  (`inicio.vitrinaSubtituloPersonaje`) y, en el pie, el contador con el nombre
  del personaje (`inicio.vitrinaContador`: «{personaje}: {n} de {total}
  condecoraciones conseguidas.»). La textura de jade se contiene para no
  competir con las medallas y el botón «Consultar mi progreso» comparte el
  diseño claro del hero con el icono ilustrado
  `portada/honors-medallion.webp` de 24 px, sin la base `.boton`. Los
  criterios de desbloqueo no cambian.
- **Pie común**: dos recursos independientes con fundido sobre la imagen,
  texto HTML central, ornamento y adaptación móvil; en escritorio la altura se
  reduce alrededor de un 20 % y el fondo del pie usa los tokens
  `--jv-pie-fondo-1..3` para enlazar con el contenido en ambos temas.

Los modos y las instrucciones siguen en Configuración y en la preparación de
partida (`PreparacionPartida.vue`), que conserva variante, color, modo,
personaje, rival y ajustes. La cabecera conserva los cinco paisajes v2, la
rotación aleatoria, el clic a Inicio sin repetir y el emblema independiente; la
navegación es de jade con textura y oro. La portada y las cinco vistas están
implementadas en `App.vue`; la aceptación visual queda pendiente del PO.

### 5.5 Iconografía, ornamentos y gráficos

- Iconografía y ornamentos locales, de trazo editorial coherente con gouache,
  tinta y textura de papel; sin iconos externos.
- Gráficos de estadísticas y progreso legibles en ambos temas, con texto y no
  solo color.
- Medallas y condecoraciones con forma reconocible y etiqueta textual; las
  imágenes se sirven en formatos locales optimizados.

Implementado con `Icono.vue` (iconografía interior de trazo), `MedallaLogro.vue`,
`VitrinaLogros.vue`, los componentes `Progreso*.vue`, el módulo de rutas `arte.ts`
y los recursos de `public/art/jade-vi/`. La barra de navegación principal usa
pictogramas ilustrados WebP (`ICONOS_MENU`, `jv-58`), no los SVG de `Icono.vue`.

### 5.6 Inventario de arte

El arte servido y optimizado que consume la interfaz está en
`public/art/jade-vi/`:

- `emblema.webp` (442 × 236, WebP con alfa VP8X/ALPH) y las mitades del pie
  `pie/izquierda.webp` y `pie/derecha.webp` (600 × 533 cada una); `footer.webp`
  se conserva fuera del directorio servido como fuente no consumida directamente.
- `cabeceras/palacio.webp`, `palacio-nocturno.webp`, `jardin-amanecer.webp`,
  `jardin-ocaso.webp` y `montanas.webp`: los cinco paisajes panorámicos v2 de
  la cabecera dinámica.
- `escenas/camara-estrategia-dia/noche.webp` (duelo),
  `escenas/biblioteca-imperial-dia/noche.webp` (Academia),
  `escenas/sala-honores-dia/noche.webp` (Progreso y Configuración) y
  `escenas/portada-v3-dia/noche.webp`
  (`--jv-escena-portada`, 1983 × 793): escenas ambientales por vista.
- `accesos/jugar.webp`, `accesos/academia.webp` y `accesos/progreso.webp`:
  ilustraciones de las tres entradas de «Elige tu camino».
- `piezas/<bando>-<tipo>.webp`: las doce piezas normalizadas sobre un lienzo
  común con transparencia.
- `retratos/<nombre>.webp`: los cinco retratos de `PERSONAJES_HUMANOS` y los
  cinco de `NIVELES_IA` (`aprendiz`, `erudito`, `general`, `emperador`,
  `emperatriz`).
- `fichas-personajes/<nombre>.webp` (`estratega`, `ingeniera`, `profesor`,
  `aristocrata`, `capitan`, `aprendiz`, `erudito`, `general`, `emperador`,
  `emperatriz`): diez ilustraciones de cuerpo entero de 1024 × 1536 px con alfa,
  servidas para las fichas narrativas y cargadas solo al abrir la ficha; los
  retratos existentes no se modifican.
- `cerrar.webp` (128 × 128, WebP con alfa): icono ilustrado del botón de cierre
  del modal de fichas; reutiliza además `duelo/esquina-imperial.svg`,
  `ornamentos/separador.webp` y `portada/botones/continuar.webp` para los
  controles circulares anterior/siguiente (el anterior refleja solo la imagen).
- `academia-tablero-y-piezas.webp`, `academia-desarrollo-y-centro.webp`,
  `academia-jaque-y-jaque-mate.webp`, `academia-promocion-y-finales.webp`,
  `academia-ataque-doble.webp`, `academia-clavadas-y-enfiladas.webp`,
  `academia-estructura-de-peones.webp` y
  `academia-defensa-y-contraataque.webp`: portadas de los ocho tratados de
  Academia.
- `capitulares/{e,u,c,a,l,p,d}.webp`: capitulares ilustradas de Academia
  (256 × 256 WebP con alfa).
- `condecoraciones/<logro>.webp` y `<logro>-bloqueada.webp`: las dieciséis
  ilustraciones de los ocho logros del dominio.
- `ornamentos/separador.webp`, `cartela.webp`, `dragon.webp` y `borla.webp`;
  `esquina.svg`, `filigrana.svg` y `celosia.svg`: ornamentos y motivos;
  `esquina.svg` se usa en vitrina, protagonistas y Biblioteca Imperial.
- `texturas/pergamino.webp`, `jade.webp`, `madera.webp`, `celosia.webp`,
  `ondas.webp`, `bambu.webp`, `cinabrio.webp` y `oro.webp`: muestras de
  material expuestas mediante tokens. `pergamino.webp`, `ondas.webp`,
  `bambu.webp` y `oro.webp` siguen sin consumo visual; `--jv-textura-panel`
  no tiene consumidor en producción.
- Icono propio en `public/favicon.svg`.

Las hojas fuente originales se conservan fuera del directorio servido en
`docs/art-originals/` (`sky-original.png`, `source/*`, los originales de la
portada v3, `academia-ampliacion/*` y `capitulares/`), y los paquetes
entregados por el PO permanecen en `docs/`. El origen, las dimensiones, el peso
real, las decisiones de descarte y las solicitudes pendientes están en
[`art-inventory.md`](art-inventory.md).

### 5.7 PWA e interfaz

- `index.html`, `public/manifest.webmanifest` y `public/sw.js` con identidad
  Jade VI, caché `jade-vi-v16`, precarga de las fuentes locales Niramit y KoHo,
  el emblema, la escena de portada día/noche, los cinco paisajes, las ocho
  escenas, los tres accesos ilustrados, las dos mitades del pie, las doce
  piezas, los diez retratos originales, los diez retratos medallón
  (`retratos/medallones/*`, `jv-39`), las dieciséis condecoraciones, las
  portadas de Academia, los ornamentos, las texturas servidas y los materiales
  de El duelo (`duelo/*`, `jv-38`), sin `footer.webp` ni recursos externos;
  icono local `public/favicon.svg`. Los siete recursos nuevos
  (`portada-v3-dia/noche`, `accesos/*` y `pie/*`) se añadieron a la precarga en
  `jv-26`; `jv-38` añade los once materiales de El duelo y eleva la caché a
  `jade-vi-v7`; `jv-39` añade los diez retratos medallón y eleva la caché a
  `jade-vi-v8`; `jv-41` incorpora los medallones y los iconos de botones de
  portada y eleva la caché a `jade-vi-v11`; `jv-56` añade las tres capitulares
  `capitulares/{e,u,c}.webp` y eleva la caché a `jade-vi-v12`; `jv-57`
  sustituye esos ocho WebP en las mismas rutas (sin medallón circular) y eleva
  la caché a `jade-vi-v13` para invalidar su caché local; `jv-58` añade los seis
  WebP nuevos de `menu/` al precache (los cuatro reutilizados ya estaban en
  `FIJOS`) y eleva la caché a `jade-vi-v14`; `jv-61` añade las cuatro portadas
  y las cuatro capitulares nuevas de Academia al precache y eleva la caché a
  `jade-vi-v15`; `jv-62` renueva las escenas diurnas y eleva la caché a
  `jade-vi-v16`. Las diez ilustraciones de `fichas-personajes/` y el icono de
  cierre `cerrar.webp` no se precargan: se solicitan al abrir la ficha y el
  service worker los guarda en la caché bajo demanda. La primera muestra P1
  (`jv-65`) fue rechazada y no altera bytes de assets ni añade recursos al
  precache; la caché permanece en `jade-vi-v16` y no se declara verificada la
  aceptación offline real.
- Service worker cache-first, sin CDN ni descargas externas en ejecución.
- La sesión real de Chromium headless de `jv-9` verificó el service worker y la
  recarga offline sobre la caché anterior; la primera entrega artística amplía
  la precarga y está cubierta por las pruebas unitarias de la PWA y por la
  comprobación de navegador registrada en
  [`verificacion.md`](verificacion.md). La instalación y otros flujos offline en
  navegadores quedan pendientes.

### 5.8 Academia editorial: Biblioteca Imperial (`jv-21`, refinada en `jv-56` y ampliada en `jv-61`)

- **Escenario propio**: la vista usa `--jv-escena-biblioteca` (día y noche)
  anclada al borde inferior de la barra de navegación, con la clase compartida
  `.escena-ambiental` que iguala su tamaño y tratamiento a la Cámara de
  Estrategia del duelo (`clamp(720px, 112svh, 1020px)`, ancho de ventana,
  máscara al 74 % y fundido hacia `--jv-bg`), sin deformarse ni escalar con la
  altura del contenido; `.academia-escena` conserva únicamente su `background`
  `center top / cover no-repeat`. El índice usa la cabecera interior común
  `CabeceraSeccion.vue` descrita en 5.2 («Academia de Estrategia», icono
  `portada/botones/academia.webp`) con la descripción «Ocho tratados de
  estrategia con demostraciones y ejercicios interactivos»
  (`academia.subtitulo`). Ya no existen ni la franja `.introduccion` ni la
  bandeja `.indice-cabecera`: el índice se etiqueta por accesibilidad mediante
  `section.indice[aria-label]` (`Índice de lecciones`).
- **Índice de lecciones**: los ocho tratados conservan sus portadas
  ilustradas originales (`academia-<id>.webp`) como protagonistas y se
  presentan en rejilla `.catalogo` de 4 columnas en escritorio (dos filas de
  4), 2 hasta 1024 px y 1 hasta 640 px, con estiramiento igual de altura. Cada
  `<li>` contiene `<article class="libro panel">` con el estilo base `.panel`
  y fondo de tarjeta con los tokens `--jv-ficha-contenido-1/2` (lino cálido en
  claro, jade oscuro en oscuro):
  la portada a ancho completo y `height: auto` (proporción natural, sin
  paspartú, degradado ni doble marco exterior, solo esquina redondeada y
  sombra suave, cargada de inmediato sin `loading="lazy"` ni `decoding="async"`
  para que las capturas de página completa pinten las ocho sin depender de
  rasterización fuera de pantalla), número romano `.libro-numero`, título
  `<h2 class="libro-titulo">` (Niramit/KoHo display, `line-height: 1.3`, color
  `--jv-gold`) y `.libro-resumen`, sin chips de `conceptos`. La acción es un
  `<button type="button" class="boton primario libro-accion">Abrir lección</button>`
  real al pie de cada tarjeta (`margin-top: auto`, alineado en las ocho),
  con `aria-label` que empieza por el texto visible («Abrir lección {número}:
  {título}»). Las portadas nuevas de `jv-61` son
  `academia-ataque-doble.webp`, `academia-clavadas-y-enfiladas.webp`,
  `academia-estructura-de-peones.webp` y
  `academia-defensa-y-contraataque.webp` (480 × 584 WebP, byte a byte del
  paquete entregado). En Inicio, `leccionesAcademia` expone los ocho tratados:
  la rejilla `.inicio-tratados` de cuatro columnas los reparte en dos filas de
  cuatro, cada botón muestra solo la portada y conserva su `aria-label`
  («Abrir la lección {número}: {título}»).
- **Apertura de lección**: al pulsar cualquier lección del índice, o al navegar
  a la anterior o siguiente, la página vuelve al comienzo (`scrollTop = 0`).
- **Cabecera interior de lección** (`header.leccion-cabecera.panel`): misma
  receta visual de jade que `CabeceraSeccion.vue` (degradado
  `--jv-jade-panel-1/2/3`, textura `--jv-textura-jade`, borde dorado y título
  con `--jv-title-gradient-inverse` en `line-height: 1.3`), compacta (105–121 px
  medidos a 1440 px frente a ~350 px anteriores): portada pequeña a la
  izquierda (`width: clamp(56px, 5.4vw, 76px)`, `height: auto`), columna
  central con meta discreta en Niramit (`Lección {número}` y `.leccion-variante`
  «Variante: {nombre}», sin chips), `h1` con el título y `.leccion-resumen`, y
  a la derecha `<button class="boton secundario volver">Volver al índice</button>`
  sin sobrescrituras de color. A 760 px o menos pasa a dos columnas
  (portada + identidad) y el botón «Volver al índice» ocupa la fila inferior
  alineado a la izquierda, sin agrandar la portada.
- **Ficha didáctica y capitulares** (`.lectura.panel`, base `.panel` sin cajas
  anidadas): rejilla de dos columnas `1.2fr / 0.8fr` con `grid-template-rows:
  auto 1fr` y `align-items: start` por encima de 900 px; a 900 px o menos pasa
  a una columna en orden DOM. Columna izquierda `.prosa`: los tres párrafos de
  `explicacion` en Niramit (`line-height: 1.7`, sin `max-width` que deje franja
  vacía), siendo el primero la única posición con letra capitular. Columna
  derecha: `blockquote.principio` como cartela discreta (filete izquierdo
  `--jv-gold`, fondo dorado al 10 %, etiqueta `Principio estratégico` y texto en
  `--jv-text`) y `.conclusion-leccion` como bloque limpio de conclusión
  práctica con separador fino superior (sin panel de jade oscuro). Ajuste de
  dos columnas y capitulares revisados y aprobados visualmente por el PO en
  `jv-56`.
- **Capitulares ilustradas**: mapa local `CAPITULARES` en `Academia.vue` con
  `/art/jade-vi/capitulares/{e,u,c,a,l,p,d}.webp` (256 × 256 WebP con alfa,
  placa visible normalizada de 232 px de ancho y margen lateral transparente
  de 12 px; proceso con CLI `vips` documentado en [`art-inventory.md`](art-inventory.md)
  2.6.1 y 2.6.2, y originales intactos en `docs/art-originals/capitulares/`).
  El método `capitularDe` selecciona por la primera letra en minúscula del
  primer párrafo de `explicacion` (`E` en las lecciones I y II, `U` en la III,
  `C` en la IV, `A` en la V, `L` en la VI, `P` en la VII y `D` en la VIII);
  si la inicial no tiene recurso, el párrafo se pinta como texto normal sin
  imagen. La imagen flota a la izquierda (`width: 5.25rem` = 84 px, `height:
  auto`, unas tres líneas) y el resto del párrafo fluye a su derecha y bajo ella.
  Accesibilidad sin duplicar letra: el párrafo original completo va en
  `<span class="sr-only">` y tanto `<img>` (`alt=""`) como el texto visible sin
  la primera letra (`parrafo.slice(1)`) llevan `aria-hidden="true"`.
- **Taller integrado** (`.taller.panel`, base `.panel`): dos columnas iguales
  por encima de 900 px y una columna a 900 px o menos. Selector `.fases`
  (`role="tablist"`, pestañas `role="tab"` con foco itinerante y flechas
  conservados) con lenguaje jade y dorado del segmentado de Configuración:
  cápsula `border-radius: 999px` con degradado `--jv-jade-panel-2/3` y filete
  dorado; opción activa `.fase.activa` con borde `--jv-jade-panel-gold`, fondo
  mezcla `--jv-jade-panel-1`/`--jv-lacquer` y texto oro en Niramit (contraste
  >7,4:1 en ambos temas). Tablero `TableroAjedrez` sin marco adicional ad hoc en
  `.tablero-zona` y `max-width: 480px`; `.fase-contenido` es columna de contenido
  sin borde ni fondo de tarjeta anidada. Indicador `.paso` (`Paso {n} de {total}`
  con `n` de 0 a 3, en `--jv-gold`) y botones `.segmento` circulares de 40 px
  (`completo` borde y texto `--jv-gold`; `actual` fondo `--jv-accent-jade` y
  tinta `--jv-accent-jade-ink`, con `aria-current="step"`), sin `min-height`
  artificial en `.demo-texto`. Los botones de acción de la Academia conservan
  relleno `0.6rem 1.4rem` y sus estados. Las acciones principales `.boton.primario`
  —«Abrir lección», Siguiente paso, Practicar lo aprendido, «Jugar una
  partida» y Ver solución— usan el jade intenso del «Jugar ahora» del hero:
  degradado verde con luz superior, borde y filete dorados, sombra de asiento y
  texto oro cálido `#f0d48e`. Las secundarias —«Volver al índice», Anterior,
  Reiniciar y Pista— y la navegación entre lecciones usan los tokens de laca
  `--jv-boton-laca-*` (laca y oro en oscuro; marfil dorado y marrón cálido en
  claro). Las pestañas `.fase` y los pasos `.segmento` mantienen su lenguaje
  propio.
- **Callouts con borde lateral**: los bloques didácticos y de ayuda
  (`.principio`, `.demo-cierre`, `.mensaje`, `.pista` en Academia y
  `.mensaje-ayuda` en el duelo) comparten un patrón único de borde izquierdo de
  3 px con el color semántico del estado y fondo de superficie; **se conserva**
  como patrón del sistema (decisión del PO en `jv-84`), sin tratamiento visual
  nuevo.
- **Estados y mensajes diferenciados**: etiqueta textual siempre presente y
  barra/borde de 3 px sobre fondo sólido `var(--jv-surface)` y cuerpo en
  `--jv-text` (contraste AA verificado): acierto con `--jv-victory` (jade) y
  etiqueta «Correcto» (`textoAcierto` solamente); error con `--jv-defeat`
  (cinabrio) y etiqueta «Prueba otra vez» (`eligeOtra`); demostración completada
  con `--jv-draw` (oro) en `.demo-cierre` con etiqueta «Demostración
  completada.» y `demostracion.cierre`; solución mostrada con estilo `info`
  neutro (`--jv-border-strong`, etiqueta «Solución»), no como acierto. La
  `.mensaje` solo existe en el DOM cuando hay mensaje y `ejercicio.conclusion`
  se renderiza una única vez en el bloque `.conclusion` de práctica (eliminada
  la doble aparición dentro del mensaje y debajo).
- **Acciones y navegación**: «Practicar lo aprendido» aparece en el botón
  principal al completar la demostración y cambia a la pestaña de ejercicio
  interactivo (`Práctica`) llevando el foco a `#tab-practica`. «Jugar una
  partida» (`academia.practicar`) va sola en `.practicar` (sin `.panel` ni
  `.practicar-desc`), usa `.boton.primario` y emite `practicar`, que `App.vue`
  conecta a `irAPreparar` (preparación de partida real, igual que en Progreso).
  La navegación libre se conserva: botón «Volver al índice», rejilla
  `.navegacion` con lección anterior y siguiente (`.boton.secundario` con
  etiqueta y título de destino) y acceso directo desde los botones de la
  portada (`leccionInicial`).
- **Contenido y reglas**: posiciones FEN, jugadas de demostración, criterios de
  solución, tipos de `Leccion` (`conceptos` se mantiene en datos y contrato) y
  validación con el motor no cambian. Solo se corrigen textos de
  `src/academia/contenidos.ts` y su presentación: centro de 6×6 formado por
  `c3, d3, c4 y d4`, términos «columnas» y «filas» en lugar de «archivos» y
  «rangos», salto `b1-c3` descrito como una columna y dos filas, avance de peón
  de una casilla (RJ-06), las tres respuestas legales al jaque (mover el rey,
  capturar la atacante o interponer cuando sea posible) y descripciones tácticas
  exactas (recaptura del caballo en `c4` tras `d2-d3` y protección de damas en
  los mates), sin ampliar temario ni añadir ejercicios. La guarda de
  `src/arquitectura.test.ts` admite «columna/columnas» en `src/academia/`
  (vocabulario del tablero) y sigue vetando «gravedad», «fichas» y «conectar
  cuatro» allí y «columnas» en dominio, persistencia y progresión. Evidencia en
  la sección 34 de [`verificacion.md`](verificacion.md); recursos locales,
  `prefers-reduced-motion`, foco visible y contraste AA.

### 5.9 Progreso: Sala de Honores (`jv-22`, refinada en `jv-54`)

- **Escenario propio**: la vista usa `--jv-escena-honores` (día y noche) anclada
  al borde inferior de la barra de navegación, con la clase compartida
  `.escena-ambiental` que iguala su tamaño y tratamiento a la Cámara de
  Estrategia del duelo (`clamp(720px, 112svh, 1020px)`, ancho de ventana,
  máscara al 74 % y fundido hacia `--jv-bg`); la cabecera se presenta sobre un
  panel de jade con `--jv-jade-panel-text` y `--jv-jade-panel-text-soft`,
  legible en ambos temas. Progreso y Configuración usan la cabecera interior
  común `CabeceraSeccion.vue` descrita en 5.2 («Tu progreso» con icono
  `portada/honors-medallion.webp` y «Prepara la partida» con
  `portada/botones/configurar.webp`). La vista de Configuración reutiliza el
  mismo escenario (`jv-23`, `jv-40`) y en `jv-42` pasa al contenedor general de
  1180 px con la composición descrita en 5.2.
- **Indicadores y gráficos**: los indicadores se agrupan en una fila de siete
  tarjetas en escritorio, cuatro en pantallas medianas y dos en móvil. Los
  gráficos (resultados, evolución, por variante, por nivel, por modo y
  actividad) se distribuyen en una rejilla de dos columnas que se apila en una
  sola; las tarjetas de variante, nivel y modo solo aparecen cuando existen
  partidas reales del grupo. Los paneles usan el estilo base `.panel` sin
  sobrescrituras de borde ad hoc.
- **Resultados**: el donut, su leyenda y los chips del historial usan
  `--jv-victory` (jade), `--jv-defeat` (cinabrio) y `--jv-draw` (oro) como
  fuente única de color, siempre con texto.
- **Evolución**: `ProgresoLinea.vue` traza hasta doce partidas reales en un SVG
  de 360 × 116 con marco, rejillas, eje y marcas, área y polilínea en oro
  neutro, y puntos y halos coloreados por el resultado real mediante las clases
  `resultado-victoria`, `resultado-tablas` y `resultado-derrota`; mantiene el
  soporte de un único punto. Las etiquetas de nivel son «Victoria», «Tablas» y
  «Derrota»; muestra las fechas reales de inicio y fin y una flecha de sentido
  antiguo → reciente (`progreso.evolucionSentido`, «De la más antigua a la más
  reciente»). El `aria-label` amplía la descripción con el número de puntos, el
  sentido y las fechas cuando existen.
- **Barras por variante, nivel y modo**: `ProgresoBarras.vue` recibe
  `ItemBarra` con `etiqueta`, `victorias` y `total`; la longitud de cada barra
  es el porcentaje real redondeado, limitado a 0–100 %, y el detalle es
  homogéneo (`victorias/total · porcentaje %`). El pie de escala marca 0 %, 50 %
  y 100 %. Los grupos sin partidas se omiten en `VistaProgreso.vue`, y los
  porcentajes nulos o negativos se limitan al rango 0–100.
- **Actividad**: `ProgresoActividad.vue` muestra los 14 días reales con
  etiquetas de fecha `dd/mm` bajo el eje cada 3 días y en el último, acompañadas
  de marcas de eje, y conserva títulos por barra con día y número de partidas.
- **Condecoraciones**: en Progreso se elimina la fila superior de medallones de
  `VitrinaLogros.vue` para no duplicar las ocho condecoraciones; el bloque
  conserva las ocho tarjetas `MedallaLogro` en rejilla de cuatro, dos o una
  columna, con la cabecera «Vitrina de honores» (`progreso.logros`), un contador
  dinámico `n / total` y texto accesible con el personaje seleccionado
  (`progreso.logrosDescPersonaje`: «{personaje}: {n} de {total}
  desbloqueadas.»). Desde `jv-88` incluye un selector de los cinco personajes
  (`fieldset.logros-personajes` con `aria-label` de `progreso.logrosPersonaje`,
  botones `.boton.filtro` con `aria-pressed` y estado activo jade), que reevalúa
  las ocho condecoraciones sobre el historial de ese personaje. Las conseguidas
  usan borde y fondo dorados con estado en texto, y las bloqueadas usan borde
  discontinuo, fondo apagado y candado, sin depender solo del color.
  `VitrinaLogros.vue` no cambia y sigue en la portada y en El duelo, donde
  muestra las condecoraciones del personaje activo o de la partida con el
  subtítulo por personaje; la portada le pasa su título propio «La Vitrina de
  Honores».
- **Historial**: tabla con cabecera diferenciada, filas alternas, chips de
  resultado con texto y los tokens semánticos, filtros y paginación con el
  mismo diseño y ornamentos de laca, diferenciados por color: el filtro activo
  usa el jade intenso con borde y texto dorados, y la paginación un jade más
  sereno también con texto dorado; los filtros inactivos conservan la laca
  temática. En pantallas estrechas cada partida se presenta como
  ficha con etiquetas de columna. Se elimina la nota inferior «Datos locales de
  este navegador» y su clave `progreso.nota` en `textos.ts`.
- Contratos de estadísticas y logros sin cambios y sin datos ficticios; los
  recursos son locales y se respetan `prefers-reduced-motion`, foco visible y
  etiquetas accesibles. La comprobación técnica de `jv-54` está en la sección 33
  de [`verificacion.md`](verificacion.md); la verificación en navegador no se
  ejecutó y la aceptación visual del PO queda pendiente.

### 5.10 Fichas narrativas de personajes y adversarios

- **Componente único**: `FichaPersonaje.vue` es un diálogo modal reutilizable
  para las diez fichas, montado por `App.vue` en una `<Transition name="ficha-modal" appear>`
  a partir de `fichaAbierta` (`FichaReferencia`: `{ tipo: "personaje" | "rival", id }`),
  con `contenidoFicha` de `fichas.ts` como composición única: nombre y nivel
  reales de `textos.ts` (`personaje.<id>`, `rival.<id>`, `nivel.<id>`), subtítulo,
  historia, cita e ilustración. No crea rutas ni pantallas nuevas; las
  personalidades y adversarios se abren desde Inicio, Configuración y el duelo.
- **Contenido**: nombre centrado con Takashi Japan y degradado de titular
  (`--jv-title-gradient`, color de respaldo `--jv-gold`), subtítulo centrado en
  KoHo itálico dorado y **dificultad sin cápsula** solo en adversarios
  (`p.ficha-dificultad` sin borde, fondo ni clase `chip`, tipografía mono en
  mayúsculas, oro `--jv-gold`, `letter-spacing: 28%` y texto centrado; las cinco
  personalidades no muestran dificultad). La biografía va en Niramit con
  `--jv-text`, alineación izquierda y sin tarjeta. La **cita** es un
  `blockquote.ficha-cita` sin cartela: sin borde, radio, fondo ni sombra
  (`padding: 0`, `background: none`), con KoHo itálico dorado, peso 600,
  centrada, comillas angulares y `text-wrap: balance`. No añade estadísticas,
  insignias, poderes ni textos redundantes; el motor, los niveles, las ayudas y
  el tiempo de partida no cambian.
- **Selección**: en Inicio y Configuración la ficha muestra la acción explícita
  «Elegir personaje» o «Elegir adversario» (`puedeElegirFicha`); emitir `elegir`
  aplica `seleccionarPersonaje` o `seleccionarNivel` y cierra. Cerrar la ficha
  por botón, Escape o pulsación exterior no cambia la selección. La navegación
  entre fichas emite `navegar`, que `App.vue` atiende con `abrirFicha` sin
  modificar la selección; «Elegir» sigue siendo el único cambio de selección.
  En el duelo (`puedeElegir` falso) la ficha es solo informativa y no ofrece
  acción.
- **Navegación de fichas**: dos controles circulares montados sobre el punto
  medio de los bordes laterales (`.ficha-nav-anterior` y `.ficha-nav-siguiente`,
  `46 × 46 px`, mínimo `44 px`, `top: 50%`, `left`/`right: -23px`), con aro
  dorado y fondo de laca como el cierre. Reutilizan
  `portada/botones/continuar.webp` (`width`/`height` 128): el siguiente se
  muestra normal y el anterior refleja solo la imagen (`scaleX(-1)`), no la
  zona interactiva. `fichasVecinas` de `fichas.ts` recorre en circular las
  cinco personalidades o los cinco adversarios en el orden del catálogo, sin
  mezclar grupos. Los nombres accesibles son «Personaje anterior/siguiente» o
  «Adversario anterior/siguiente» (`textos.ts`); `ArrowLeft`/`ArrowRight`
  navegan cuando el modal está abierto y el foco no está en un campo editable,
  y se precargan como máximo las dos imágenes vecinas.
- **Marco y ornamentos**: el diálogo tiene **doble borde dorado** —borde
  exterior de 2 px en `color-mix` de `--jv-gold` y `--jv-border`, y pseudo
  elemento `::after` con filete interior de 2 px en `--jv-gold`/`--jv-gold-bright`
  insertado 4 px y sombra de laca—, radio reducido `--jv-radius-m` (interior
  `calc(var(--jv-radius-m) - 3px)`) y cuatro esquinas `.ficha-esquina` con el SVG
  existente `duelo/esquina-imperial.svg` girado en cada vértice
  (`clamp(38px, 4.4vw, 56px)`, `aria-hidden="true"`). El separador existente
  `ornamentos/separador.webp` (`img.ficha-separador`, `width: min(200px, 60%)`,
  centrado, `alt=""`, `aria-hidden="true"`) se intercala entre la dificultad y la
  biografía y, cuando la ficha es selectiva, otra vez antes del botón de acción.
  El **cierre está centrado en el borde superior**: botón circular `.ficha-cerrar`
  de 46 × 46 px (mínimo 44 px), `top: -23px`, `left: 50%` y
  `translateX(-50%)`, borde dorado, fondo de laca y el icono ilustrado
  `cerrar.webp` (`img.ficha-cerrar-icono`, 128 × 128, `alt=""`,
  `aria-hidden="true"`); conserva `aria-label` «Cerrar ficha de {personaje}»,
  hover con `scale(1.06)` y foco visible. La ilustración reutiliza
  `duelo/esquina-imperial.svg`, `ornamentos/separador.webp` y
  `portada/botones/continuar.webp` sin duplicar ficheros; el conjunto de tres
  controles circulares no recorta su desbordamiento porque `.ficha-capa` reserva
  `padding: 1.85rem clamp(1.85rem, 2.6vw, 2.4rem)`.
- **Composición, texturas y temas**: en escritorio (más de 760 px) el diálogo
  mide hasta 1040 px de ancho, `max-height: min(calc(100dvh - 3.7rem), 820px)` y
  `overflow: visible` para que asomen cierre y controles laterales; la capa
  reserva `padding: 1.85rem clamp(1.85rem, 2.6vw, 2.4rem)`. El scroll interno
  vive en `.ficha-cuerpo` (`max-height: inherit; overflow-y: auto;
  overscroll-behavior: contain`), con **reparto 50/50**
  `grid-template-columns: repeat(2, minmax(0, 1fr))`. La ilustración de la
  izquierda se muestra completa con `object-fit: contain`, `width: 100%` y
  `max-height: min(86dvh, 760px)`, sin filtros ni variantes por tema, separada
  por un filete dorado vertical. El fondo de la ilustración de **personalidades**
  es verde jade con textura `--jv-textura-panel-jade`, degradado
  `--jv-jade-panel-1` a `--jv-jade-panel-3` y resplandor dorado; el de
  **adversarios** (`.ficha-dialogo-rival`) es cinabrio rojo con textura
  `--jv-textura-panel-cinabrio`, degradado `#742821`, `#521814` y `#2a0907` y
  resplandor dorado `#f3d89a`. El contenido de la derecha es un bloque narrativo
  centrado verticalmente (`display: flex; flex-direction: column;
  justify-content: center; gap: 0.65rem`) sin `margin-top: auto` y con fondo
  liso con los tokens `--jv-ficha-contenido-1/2` (lino cálido
  `#e9dcc4`–`#e0cfb1` en claro; superficie jade oscura en oscuro), sin textura
  de pergamino, padding `clamp(1rem, 2.4vw, 1.85rem)` con padding superior
  `clamp(2.6rem, 4.6vw, 3.4rem)` para librar el cierre, y **sin cartelas** en
  biografía ni cita. Ambos temas comparten las mismas ilustraciones transparentes
  y las texturas de panel se adaptan a la paleta claro/oscuro; la referencia de
  composición fue el boceto `docs/Perfil de la Emperatriz Jade VI.png`, material
  local cuyo descarte autorizó el PO; su ruta se cita como referencia histórica y
  no forma parte del repositorio.
- **Botón imperial de duelo**: la acción selectiva
  `.ficha-elegir.boton.primario` usa el material `--jv-boton-jade` con
  `border-image` (`slice 20 fill`, borde 12 px, `border-radius: 0`, sin fondo ni
  sombra), texto dorado `#f0d48e` en Niramit 1 rem/700, ancho máximo 360 px y
  alto mínimo 52 px, centrada bajo el separador y separada 0.9 rem por arriba
  (`.ficha-acciones`); el filete visible es el del
  borde exterior de la textura, sin pseudo-elemento interior adicional, y
  conserva hover
  (`brightness`/`translateY(-1px)`), pulsación y foco visible de 3 px con
  `--jv-jade-panel-gold`. En el duelo no se muestra.
- **Materiales versionados y fuentes de entrega**: el contenido narrativo vivo
  está en `src/interfaz/textos.ts`; las ilustraciones servidas, en
  `public/art/jade-vi/fichas-personajes/*.webp` y
  `public/art/jade-vi/cerrar.webp`; y el PNG original preservado del icono de
  cierre, en `docs/art-originals/fichas-personajes/cerrar.png`. El PO autorizó
  descartar las fuentes locales de esta entrega:
  `docs/jade-vi-fichas-personajes.zip`, `docs/Jade-VI-Fichas-y-prompt.md`,
  `docs/cerrar.webp` (idéntico al servido) y el boceto
  `docs/Perfil de la Emperatriz Jade VI.png`. No forman parte del repositorio; sus
  rutas, la comprobación de identidad y la referencia de composición se citan
  solo como procedencia histórica.
- **Carga bajo demanda**: la ilustración de la ficha (`width="1024"
  height="1536"`, `decoding="async"`) solo se monta al abrir la ficha; las diez
  ilustraciones no se precargan al iniciar la aplicación ni se añaden al
  precache del service worker. El service worker cachea la ilustración y el
  icono de cierre bajo demanda al solicitarlos.
- **Accesibilidad**: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` al
  nombre y `aria-describedby` al subtítulo; el foco inicial va al diálogo
  (`tabindex="-1"`), Tab y Mayús+Tab quedan confinados a los controles del
  diálogo, Escape, el botón visible de cierre y la pulsación sobre el fondo
  exterior (`.ficha-fondo`, un `div` decorativo con `aria-hidden="true"`)
  cierran. Mientras la ficha está abierta o en salida (`fichaModalAbierta`),
  `App.vue` aplica `inert` a cabecera, navegación, `<main>`, `.arena` y pie, y
  desactiva las acciones de juego (`puedeJugar`, deshacer y sugerencia); abrir
  otro modal o cambiar de vista cierra la ficha. El botón de cierre tiene
  `aria-label` «Cerrar ficha de {personaje}»; las esquinas, los separadores y
  el icono de cierre son decorativos con `aria-hidden="true"`; los botones de
  retrato tienen `aria-haspopup="dialog"` o `aria-label` «Abrir ficha de
  {personaje}». El foco vuelve al elemento de origen tras terminar la salida
  (`restaurarFoco=false` en el componente y restauración en `App.vue` al
  completar la transición o al desmontar sin cierre animado). El botón de cierre
  conserva foco visible de 3 px con `--jv-focus` y el botón de acción con
  `--jv-jade-panel-gold`; los botones de navegación tienen nombres accesibles
  «Personaje/Adversario anterior/siguiente», foco visible y flechas
  izquierda/derecha cuando el modal está abierto y no interfieren con un campo
  editable. La restauración del foco al elemento original se mantiene al cerrar
  y al navegar no se cierra ni reabre el modal.
- **Movimiento**: la `<Transition name="ficha-modal" appear>` de `App.vue`
  activa la entrada y la salida del velo y del diálogo solo cuando no hay otro
  modal (`:css="modal === null"`). La entrada dura `var(--jv-dur-entrada)` con
  `ficha-velo` y `ficha-entrada` solo de opacidad (sin desplazamiento ni
  escala); la salida dura `calc(var(--jv-dur-entrada) * 0.7)` con
  `ficha-velo-salida` y `ficha-salida` también solo de opacidad, con
  `pointer-events: none` durante la salida; `@before-leave` y `@after-leave`
  coordinan el estado `fichaEnCierre` y la restauración del foco. Al cambiar de
  ficha, `.ficha-cuerpo-navegada .ficha-imagen` y `.ficha-narrativa` aplican
  `ficha-intercambio` solo de opacidad (0→1, `ease`, `var(--jv-dur-entrada)`),
  sin desplazamiento y sin animar todo el modal. Con
  `prefers-reduced-motion: reduce` se anulan las animaciones y transiciones del
  velo, el diálogo, los controles de cierre y navegación, el botón de acción y
  el intercambio de ficha. El diseño adaptable se describe en la sección 7.

## 6. Movimiento

- El cambio entre secciones principales usa
  `<Transition name="vista-seccion" mode="out-in" :duration="duracionMovimientoVista">` en `App.vue`:
  el fundido y el desplazamiento vertical corto (6 px de entrada, -4 px de salida, curva
  `var(--jv-curva)` `cubic-bezier(0.22, 1, 0.36, 1)`) se aplican únicamente a contenedores de
  contenido marcados con `.movimiento-vista`, que nunca contienen capas de fondo de pantalla; las
  raíces de vista no reciben `opacity` ni `transform` de transición. La duración explícita es de
  340 ms de entrada y 170 ms de salida (≈ 0,5× de la entrada), calculada por
  `duracionTransicionVista`, y pasa a `0/0 ms` cuando el destino o el origen es `juego` o con
  `prefers-reduced-motion` activo, de modo que entrar o salir de la partida no transiciona ni
  retrasa el tablero.
- Los fondos de imágenes de las pantallas (`.hero-escena`, `.escena-ambiental` en Configuración,
  Academia, Progreso y Duelo, y `.inicio-biblioteca-escena`, además del cielo de la cabecera fuera
  de `<main>`) permanecen siempre estáticos: sin fundido, desplazamiento, transición propia ni
  heredada por un ancestro durante la carga y los cambios de sección; conservan su `opacity` y su
  `transform` estáticos (como el centrado de `.escena-ambiental`). Las cabeceras comunes
  `CabeceraSeccion` de Configuración, Academia y Progreso permanecen igualmente estáticas y aparecen
  directamente con el fondo: `.movimiento-vista` se aplica al contenido posterior (`.preparacion`
  en Configuración y `.indice` en el catálogo de Academia) o no se aplica cuando los propios
  elementos ya se revelan con `v-revelar` (Progreso, incluido su estado vacío `.vacio`), y ninguna
  etiqueta con `movimiento-vista` o `v-revelar` envuelve esas cabeceras. Solo se animan elementos
  de contenido, y los tableros de la Cámara de Estrategia y del taller de la Academia no
  transicionan ni retrasan su interactividad.
- La directiva reutilizable `v-revelar` (`src/interfaz/revelar.ts`, estilos en `tema.css`) revela
  una sola vez por montaje de la vista: usa `IntersectionObserver` con `threshold: 0.15` y
  `rootMargin` inferior de 40 px y deja de observar (`disconnect`) tras el primer disparo, de modo
  que salir de una sección y volver a ella dentro del mismo montaje no repite la animación. Solo
  anima `opacity` y `transform`, con desplazamientos cortos (≤ 12 px), duración
  `var(--jv-dur-panel)` (340 ms) y curva `var(--jv-curva)`.
- El cambio de tema presenta las escenas diurna y nocturna como el mismo palacio bajo distinta
  luz. `src/interfaz/escena-tema.ts` espera la imagen de destino y funde la opacidad de las capas
  de fondo durante 600 ms, con el mismo encuadre y los degradados existentes; con
  `prefers-reduced-motion` cambia sin fundido.
- El modificador `v-revelar.grupo` escalona los hijos directos mediante `--i` (tope 8) con un paso
  de 40 ms y un retardo total máximo de 320 ms, por debajo de 600 ms. Los grupos usan
  `animation-fill-mode: backwards` (sin `forwards` ni `both`) para volver a su CSS natural al
  terminar sin pisar el `transition` ni el `transform` de `:hover`, `:active` o `.seleccionado` de
  las tarjetas. En la portada, `.hero-texto` entra con una entrada inicial suave y
  `.identidad-indicadores` se escalona al estar en el primer viewport; caminos, variantes,
  protagonistas y retratos, libros de la Biblioteca de portada, catálogo de Academia, preparación de
  partida, KPIs y paneles de Progreso, cabeceras y bloques de logros e historial se revelan al
  entrar en pantalla. En la Cámara de Estrategia (`.vista-juego`), el fondo (`.vista-juego-escena`)
  y el área de juego (`.mesa-juego`: cartela de turno y tablero) son estáticos e interactivos desde
  el primer instante; los elementos animan al montar la vista: `.arena-cabecera` y
  `.vitrina-arena` con `v-revelar`, y las columnas laterales `.arena-columna-izq` y
  `.arena-columna-der` con `v-revelar.grupo` (tres paneles escalonados cada una).
- Deslizamiento de la pieza jugada desde su casilla de origen hasta la de destino en la Cámara de
  Estrategia y en la demostración de la Academia (`animar` activo): el desplazamiento se calcula
  con las coordenadas de ambas casillas, respeta la orientación del tablero y se aplica sobre
  `.pieza-forma` con `transform` y `opacity` durante `--jv-dur-pieza` (260 ms) y `--jv-curva`, con
  una ligera escala de asiento; la clave de la pieza animada incluye la longitud del historial
  para que cada jugada reinicie el deslizamiento. Con `prefers-reduced-motion` la animación se
  anula y la pieza aparece directamente en su casilla de destino.
- Captura con marca clara del cambio de estado.
- Aviso de jaque y presentación de jaque mate o tablas con texto y símbolo.
- Celebración de victoria y presentación de desbloqueo de logro sin tapar el
  tablero ni impedir la lectura del resultado.
- Los tableros de muestra de la portada («Las variantes de Jade VI»: Imperial, Caballería y Los
  Álamos) y de la vista previa de Configuración reproducen una partida automática ficticia con
  guiones de seis movimientos legales preprogramados por variante (`src/interfaz/demo-tablero.ts`,
  validados con el motor puro y sin azar): `TableroDemo.vue` avanza una jugada con el
  deslizamiento de piezas de `TableroAjedrez` (`animar` y `ultimoMovimiento`). En la portada cada
  variante tiene una cadencia claramente distinta y un desfase inicial propio (Imperial 1900 ms y
  pausa 3200 ms, sin desfase; Caballería 2700 ms, pausa 4000 ms y desfase 700 ms; Los Álamos
  3600 ms, pausa 4800 ms y desfase 1400 ms) para que los tres tableros no muevan a la vez ni al
  mismo tempo; la vista previa de Configuración usa un ritmo único de 1800 ms con pausa de
  3000 ms y sin desfase. Tras la pausa final vuelve a la inicial para repetir el ciclo. Solo se
  reproduce cuando el tablero está visible en pantalla (se pausa al salir y con la pestaña
  oculta), se reinicia al cambiar de variante y permanece estático en la posición inicial con
  `prefers-reduced-motion` o sin `IntersectionObserver`, sin bloquear la interacción ni competir
  con el tablero de juego.
- Las microinteracciones de hover, foco y pulsación se conservan con los tokens `--jv-dur-micro`
  (140 ms) y `--jv-dur-entrada` (220 ms) para dar respuesta inmediata sin retrasar el clic:
  `.camino-tarjeta` y `.inicio-tratado-portada` completan su estado de pulsación y `.variante-vista`
  realza su borde sin transformar la previsualización del tablero.
- Accesibilidad: un `focusin` antes del disparo revela el contenido al instante, sin animación ni
  retardo de escalonado, para que el foco por teclado sea visible de inmediato. Con
  `prefers-reduced-motion: reduce` la directiva no se arma (sin estado oculto inicial), la duración
  explícita de `<Transition>` es 0 y los overrides de `tema.css` y `App.vue` anulan animaciones y
  transformaciones de entrada, hover y pulsación; sin JavaScript o sin `IntersectionObserver` todo
  el contenido permanece visible desde el primer momento.
- Con `prefers-reduced-motion` se anula el movimiento: las animaciones
  decorativas y de celebración, el desplazamiento de piezas, la escena de tema
  y la transición de vista aparecen de inmediato, mientras las transiciones
  breves de color, opacidad y contorno se conservan para que los cambios de
  estado sigan siendo visibles y comprensibles. Nada decorativo
  compite con el tablero. La cobertura técnica de esta capa de movimiento se
  verifica con las pruebas unitarias y la puerta del proyecto; la revisión
  renderizada en navegador fue realizada por el PO el 2026-12-28 con resultado
  conforme, y el detalle se registra en la sección 38 de
  [`verificacion.md`](verificacion.md).

## 7. Responsive y estructura

- Sin desbordamiento horizontal en anchos de 1440, 1024, 768, 390 y 320 px.
- Entre 761 y 960 px la barra mantiene destinos y acciones en una sola fila con
  `justify-content: space-between` y acciones en flujo (`position: static`) para
  evitar el solape con la navegación centrada al usar iconos de 24 px. En pantallas
  de hasta 760 px las acciones pasan a una fila centrada sobre la navegación y en
  ≤ 640 px los cinco destinos envuelven en dos filas centradas de tres y dos
  botones (`flex: 1 1 30%`, misma altura, tipografía de 0,84 rem y espaciado), sin
  recorte ni desplazamiento horizontal a 320 px. Los iconos se mantienen a 24 px.
- El tablero es la pieza central en todos los anchos; las secciones se apilan
  sin perder el orden de lectura ni la legibilidad de coordenadas.
- La portada presenta esta estructura:

1. **Cabecera panorámica con marca central y navegación**: uno de los cinco
   paisajes v2 y el emblema v3 con «Ajedrez 6×6»; pulsar navega a Inicio sin
   repetir paisaje. La navegación principal da acceso a Inicio, Jugar/Duelo,
   Academia, Progreso y Configuración con textura de jade y detalles dorados.
2. **Escena protagonista y contenido editorial**: un solo fondo día/noche a
   ancho completo bajo la navegación, con antetítulo «El Palacio de Jade»,
   título «El arte del ajedrez en su forma esencial», descripción y acciones
   refinadas «Jugar ahora», «Entrar en la Academia» y «Configurar partida» sobre
   veladuras localizadas; cartela «Continuar partida» solo si hay partida
   recuperable.
3. **Cuatro paneles de resumen**: icono WebP sin medallón circular desde
   `jv-57`, cifra real (3 variantes,
   5 personalidades, 5 adversarios y 8 condecoraciones), título, descripción
   breve y acción hacia Configuración o Progreso; rejilla 4/2/1 columnas.
4. **«Elige tu camino»**: tres entradas ilustradas con título HTML: Jugar,
   Academia y Progreso.
5. **«Las variantes de Jade VI»**: tres previsualizaciones reales de
   `TableroAjedrez` derivadas del catálogo y botón «Elegir en Configuración».
6. **«Los protagonistas del duelo»**: paneles de jade y cinabrio con las cinco
   personalidades humanas y los cinco adversarios, selección visible y acciones
   que abren Configuración reutilizando el estado existente.
7. **«Biblioteca Imperial»**: bloque editorial con la escena de la biblioteca
   por tema, las ocho portadas de la Academia en dos filas de cuatro columnas,
   sin leyenda bajo cada imagen, y acceso directo a cada lección.
8. **«La Vitrina de Honores»**: vitrina compartida en jade oscuro con marco
   dorado, ocho condecoraciones reales, titular y contador reforzados y botón
   «Consultar mi progreso».
9. **Pie ilustrado**: dos recursos independientes con fundido sobre la imagen,
   texto HTML central y ornamento; en escritorio reduce su altura alrededor de
   un 20 % y conserva la composición en ambos temas.

- Los modos e instrucciones viven en Configuración y en la preparación de
  partida (`PreparacionPartida.vue`), que conserva variante, color, modo,
  personaje, rival y ajustes; las personalidades y adversarios se seleccionan
  también desde la portada reutilizando ese mismo estado.

- Configuración (`jv-42`): cabecera interior común `CabeceraSeccion.vue` y
  composición de dos columnas por encima de 980 px (una columna en 980 px o
  menos), dentro del contenedor general de 1180 px; los cuatro modos forman una
  rejilla 2×2 en escritorio y una columna hasta 460 px; el panel «Tu duelo» es
  sticky solo con `min-width: 981px` y `min-height: 860px`; sin desbordamiento
  horizontal en 1440, 1024, 768, 390 y 320 px en ambos temas.
- Las fichas (`FichaPersonaje.vue`) se adaptan a 760 px o menos: la capa reserva
  `padding: 1.85rem 1.85rem 1rem` para no recortar cierre ni controles laterales,
  `.ficha-cuerpo` pasa a una columna (`minmax(0, 1fr)`), la ilustración queda
  arriba con `max-height: min(38dvh, 340px)`, padding superior `1.75rem` y borde
  inferior, el contenido se apila debajo con scroll interno de `.ficha-cuerpo` y
  el diálogo conserva `max-height: min(calc(100dvh - 3.2rem), 92dvh)`; el botón
  de elegir ocupa el ancho completo, los separadores se reducen a
  `min(160px, 54%)`, las esquinas miden 34 px con 4 px de margen y el cierre y
  los controles laterales mantienen su posición sobre los bordes. En escritorio
  el diálogo permanece centrado con dos columnas iguales y no supera
  `min(calc(100dvh - 3.7rem), 820px)`.
- La portada conserva las tres previsualizaciones reales de `TableroAjedrez`
  derivadas del catálogo; Configuración (`jv-42`) presenta variantes y color
  como tarjetas homogéneas con piezas derivadas del catálogo (seis piezas
  blancas de `VARIANTES[id].filaPrincipal` y reyes blancos o negros según el
  color) y una única previsualización de `TableroAjedrez` en el panel «Tu
  duelo».
- Academia (índice) y Progreso comparten con Configuración la cabecera interior
  común de 105 px y 1180 px en escritorio descrita en 5.2, con icono temático
  reutilizado y sin etiquetas de capítulo.
- Las estadísticas y el progreso muestran desglose por variante, nivel y modo
  cuando corresponda, sin inventar valores.

## 8. Accesibilidad visual

- Foco visible y orden de tabulación coherente en todos los controles. El
  anillo global usa `--jv-focus`; sobre fondos oscuros (hero, paneles de jade y
  diálogos de resultado) el foco usa `--jv-jade-panel-gold` o el token de oro
  del panel que lo contiene, para mantener el contraste AA en ambos temas.
- El `theme-color` oscuro de `index.html` y los colores del manifiesto usan
  `#101816`, valor de `--jv-bg` oscuro.
- Objetivo de contraste WCAG 2.2 AA para texto, iconos, bordes de foco y
  estados en ambos temas.
- No depender solo del color: piezas con forma/símbolo y texto; casillas
  legales, capturas, selección, última jugada y jaque con marcas y texto;
  las bandejas de capturas de la Cámara de Estrategia agrupan las piezas reales
  con contador visible y etiqueta accesible de tipo y cantidad; variantes con
  nombre y fila principal; estados con etiqueta.
- Textos de anuncios y mensajes de estado accesibles para lectores de pantalla;
  diálogos modales con nombre, foco atrapado y cierre por teclado.
- Respeto de `prefers-reduced-motion`, objetivos táctiles suficientes y
  declaración `lang="es"`.
- Las fichas narrativas usan un diálogo modal accesible (`role="dialog"`,
  `aria-modal="true"`, `aria-labelledby`, `aria-describedby`), con foco inicial,
  confinamiento de Tab, cierre por Escape, botón visible ilustrado con nombre
  accesible, cierre exterior, restauración del foco al origen tras la salida e
  `inert` en el resto de la interfaz; las esquinas, los separadores y la imagen
  del botón de cierre son decorativos (`alt=""`, `aria-hidden="true"`); los
  retratos que las abren son botones con nombre accesible y
  `aria-haspopup="dialog"`. Los controles circulares de navegación de ficha
  tienen nombre accesible por grupo («Personaje/Adversario anterior/siguiente»)
  y flechas izquierda/derecha cuando el modal está abierto; la navegación no
  cambia la selección. La transición de entrada, salida e intercambio de ficha
  respeta `prefers-reduced-motion`. No se ha medido sobre el render real el
  contraste de temas, móvil ni esta primera muestra P1; la aceptación visual del
  PO está pendiente.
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
  y 320 px; la primera entrega artística comprueba la cabecera, la navegación, el
  pie y la Cámara de Estrategia, y la segunda añade la portada y la tipografía
  Niramit/KoHo. La Academia ya incorpora su composición editorial (`jv-21`), la
  configuración su composición en dos columnas (`jv-20`), rediseñada en `jv-42`;
  la revisión visual `jv-42` se registra en la sección 32 de `verificacion.md`
  para Configuración, Academia y Progreso en 1440 × 900, 1024 × 900,
  768 × 1024, 390 × 844 y 320 × 640 px en ambos temas (la primera iteración del
  rediseño de Configuración se conserva en la sección 31); el Progreso mantiene
  su composición de la Sala de Honores (`jv-22`) y el refinamiento transversal
  (`jv-23`) revisó todas las vistas en Chromium headless en 1440, 390 y 320 px
  en ambos temas. El refinamiento artístico v3 (`jv-26`) revisó la portada en
  1440 × 900, 1024 × 768, 768 × 900, 390 × 844 y 320 × 640 px en ambos temas,
  sin desplazamiento horizontal, sin imágenes rotas, con movimiento reducido y
  foco visible en la navegación (sección 22 de `verificacion.md`). El
  refinamiento v4 (`jv-27`) volvió a revisar la portada en los cinco anchos y
  ambos temas, con detalle de botones, protagonistas, Biblioteca Imperial,
  vitrina y pie, y comprobó selección persistente, acceso directo a lecciones,
  cartela de continuación, foco, movimiento reducido y ausencia de
  desbordamientos (sección 25 de `verificacion.md`). El refinamiento `jv-37`
  verificó la Cámara de Estrategia en 1920, 1440, 1024, 768, 390 y 320 px en
  ambos temas, con capturas, selección, jaque, turno adversario, promoción,
  resultados y variantes (sección 26 de `verificacion.md`). El refinamiento de
  Progreso (`jv-54`) está cubierto por la puerta técnica y la comprobación de
  contraste de tokens; su verificación en navegador no se ejecutó y se declara
  en la sección 33 de `verificacion.md`. La aceptación visual del PO queda
  pendiente.
- El movimiento reducido está cubierto y nada decorativo compite con el tablero.
- La primera muestra P1 (`jv-65`) fue rechazada por el PO: el hero recupera
  su estilo local y el PO pide después reducirlo a 60 px de alto, iconos de
  36 px, letra de 16 px y 8 px de separación; el duelo conserva su
  receta local de `.juego-acciones` y overrides de resultado, se retiran los
  patrones nuevos de `.panel` y de la ficha, y la ficha mantiene la navegación
  circular 5+5 con fundido de opacidad sin desplazamiento. El menú central
  opaco y los tokens vivos en claro se conservan. La revisión visual en
  aplicación, el contraste real en ambos temas y móvil, y la aceptación del PO
  siguen pendientes; P2 no se declara implementado.
- Las previsualizaciones de variantes se derivan del catálogo real y no
  duplican posiciones iniciales.
- El contraste calculado sobre los tokens de `tema.css` y la medición sobre
  píxeles del render final están registrados en [`verificacion.md`](verificacion.md)
  (sección 21); la revisión responsive se hizo en Chromium headless en 1440,
  1024, 768, 390 y 320 px en ambos temas, y la revisión v3 (`jv-26`) de la
  portada se registra en la sección 22 del mismo documento y la revisión v4
  (`jv-27`) en la sección 25. Quedan pendientes el lector de pantalla, el
  dispositivo táctil real, otros navegadores y la aceptación visual del PO. Las
  fichas narrativas cuentan con pruebas unitarias en `FichaPersonaje.test.ts`,
  `App.test.ts`, `PreparacionPartida.test.ts`, `arte.test.ts` y `textos.test.ts`
  que cubren las diez fichas, la carga bajo demanda, la selección exclusiva
  desde el modal en Configuración, las fichas informativas durante el duelo, el
  foco, el icono de cierre servido, el marco con esquinas y
  separador, las texturas por tipo y la transición de salida. El PO confirmó la
  revisión de las fichas y dio su visto bueno; compartió una captura de El
  Erudito en modo oscuro de escritorio. El agente no tomó capturas propias. La
  prueba de foco superpuesto con stub en jsdom pasó, pero no equivale a una
  comprobación en navegador. Este documento no declara verificaciones no
  ejecutadas.

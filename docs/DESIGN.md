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
texturas y separadores. La configuración de partida (`jv-20`) incorpora la
composición en dos columnas con resumen visual, la Academia (`jv-21`) adopta
la composición editorial de la Biblioteca Imperial con escenario propio y el
Progreso (`jv-22`) adopta la Sala de Honores. El refinamiento transversal
(`jv-23`) corrige la navegación a 320 px y ajusta el contraste del tema claro en
paneles de jade, cabecera del duelo y pie. La verificación visual de estas
vistas en Chromium headless está registrada en
[`verificacion.md`](verificacion.md); la medición de contraste sobre el render
final se registra en la sección 21 y la aceptación visual del PO queda
pendiente. La fuente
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
noche en los dos bloques claros), así como las texturas
`--jv-textura-pergamino`, `--jv-textura-jade`, `--jv-textura-madera`,
`--jv-textura-celosia`, `--jv-textura-ondas`, `--jv-textura-bambu`,
`--jv-textura-cinabrio` y `--jv-textura-oro`, viven en ese fichero. El contraste se ha calculado sobre los tokens de
`tema.css` y se ha medido sobre el render final en Chromium headless (detalle en
[`verificacion.md`](verificacion.md), sección 21).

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
- El contraste calculado sobre los tokens de `tema.css` se registra en
  [`verificacion.md`](verificacion.md): en oscuro, `text/bg` 15,46 y
  `text-soft/surface` 8,57; en claro, `text/bg` 12,97 y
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
- **Títulos y etiquetas de sección**: KoHo de Google Fonts, servida localmente
  bajo licencia OFL (`public/fonts/koho-400.woff2`, `-500`, `-600`, `-700` y
  `OFL-KoHo.txt`), con tracking contenido y sin sustituir la jerarquía por
  decoración.
- **Coordenadas, notación e historial**: KoHo asume también el rol de
  `--jv-font-mono` para coordenadas de casilla, notación de jugadas, contadores
  y listas de movimientos; toda la interfaz emplea solo Niramit y KoHo.
- Sin fuentes externas ni CDN. Los textos de interfaz mantienen tamaño y
  contraste legibles en ambos temas y en los anchos soportados; los tokens
  `--jv-font`, `--jv-font-title` y `--jv-font-mono` son la fuente única y
  declaran las ocho caras locales con `font-display: swap`.

## 4. Forma y profundidad

- **Jade imperial y celadón**: superficies principales de paneles y barras de
  navegación; en el tema claro aportan contraste cálido sobre el pergamino y
  en el oscuro se hunden en laca y jade profundo con iluminación localizada.
- **Laca oscura y madera**: fondos, marcos y superficies de profundidad; los
  tokens `--jv-jade-panel-1..3`, `--jv-wood` y `--jv-wood-deep` fijan la
  gradación material sin depender de un filtro global sobre el tema claro.
- **Papel de arroz, marfil y pergamino**: fondos y superficies de lectura con
  textura contenida, sin ruido que reduzca la legibilidad
  (`--jv-paper-1`, `--jv-paper-2`, `--jv-bg`, `--jv-surface`).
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

## 5. Componentes

Los componentes están implementados en `src/interfaz/` (`jv-9`) y consumen los
tokens de `tema.css`: `App.vue`, `TableroAjedrez.vue`, `PreparacionPartida.vue`,
`Academia.vue`, `VistaProgreso.vue`, `VitrinaLogros.vue`, `MedallaLogro.vue`,
`Icono.vue`, `ProgresoActividad.vue`, `ProgresoBarras.vue`, `ProgresoDonut.vue`
y `ProgresoLinea.vue`. Las pruebas unitarias están en verde; las sesiones reales en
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
  visible; áreas táctiles suficientes y etiquetas accesibles.
- Diálogos accesibles de resultado, confirmación, desbloqueo de logro y
  promoción, con gestión de foco y cierre por teclado.
- La configuración (`jv-20`) se compone en dos columnas en escritorio: a la
  izquierda las opciones de variante, color, modo, personaje, rival y ajustes,
  y a la derecha un resumen visual con los retratos seleccionados, una única
  previsualización real del tablero de la variante elegida (orientada al color
  humano) y el resumen con «Empezar partida». El selector de variantes mantiene
  nombre, fila principal, promociones y acento propio sin duplicar tableros; en
  pantallas estrechas la composición se apila en una columna. La vista comparte
  el escenario de la Sala de Honores de Progreso (`--jv-escena-honores`) anclado
  al borde inferior de la barra de navegación, con la misma máscara, fundido y
  cabecera de panel de jade.
- Implementado en `PreparacionPartida.vue` y `App.vue`: variantes con
  previsualización real del catálogo, color, personaje, nivel, ayudas, modos y
  controles de partida, ayuda, deshacer y abandono.

### 5.3 Primera entrega artística: cabecera, navegación, pie y Cámara de Estrategia

- **Cabecera dinámica**: cabecera panorámica de altura contenida con cinco
  paisajes WebP (`public/art/jade-vi/cabeceras/*.webp`), uno elegido al azar al
  iniciar la aplicación. Pulsar la cabecera navega a Inicio y cambia de paisaje
  sin repetir el actual. El emblema es independiente y transparente
  (`emblema.webp`), sin halo rectangular, y la lógica de rotación no depende
  del recurso concreto; cada paisaje define su posición vertical de encuadre.
- **Navegación y controles**: barra de jade oscuro con detalles dorados donde
  conviven los cinco destinos, el sonido y la apariencia; el foco y los estados
  activos mantienen contraste en ambos temas.
- **Pie**: ilustración local integrada con el tema mediante degradado y fundido
  superior, sin bloques ajenos a la página.
- **Cámara de Estrategia**: escena ambiental imperial anclada al borde inferior
  de la barra de navegación, con altura controlada y fundido inferior
  (`--jv-escena-duelo`, día y noche). El tablero funcional queda en el centro,
  flanqueado por los paneles de personajes en jade; los controles de juego se
  agrupan en el panel del adversario, el historial se integra bajo el
  personaje y la vitrina de condecoraciones se sitúa bajo el tablero. El
  tablero sigue siendo un componente SVG funcional, no una imagen rasterizada.
- **Portada (`jv-19`, recursos v2 en `jv-24`, escena unificada en `jv-23`)**:
  mantiene sus diez bloques en orden. El hero usa la misma escena que la vista
  de juego (`camara-estrategia-dia/noche.webp`) y comparte con ella el bloque de
  geometría: ancho completo, misma altura, encuadre superior, máscara y fundido,
  sin capa de opacidad ni velo; añade un panel editorial para el titular, la
  descripción, las acciones y los
  indicadores, y una composición central con el tablero funcional flanqueado
  por los retratos v2 del personaje y del rival seleccionados. Los modos se
  presentan en una rejilla compacta, las personalidades y los rivales ocupan
  dos paneles de jade equilibrados, la Academia usa la escena
  `biblioteca-imperial-dia/noche.webp` con panel propio, la vitrina de honores
  ocupa todo el ancho del contenedor (ocho columnas desde 900 px) y cuatro
  separadores `ornamentos/separador.webp` marcan el ritmo entre secciones. Las
  piezas del tablero son imágenes WebP dentro del SVG funcional; los retratos
  son tarjetas rectangulares enmarcadas y las condecoraciones usan su
  ilustración propia por logro y estado. La configuración de partida incorpora
  la composición en dos columnas descrita en 5.2 (`jv-20`), la Academia
  incorpora la composición editorial descrita en 5.8 (`jv-21`) y el Progreso
  adopta la composición de la Sala de Honores descrita en 5.9 (`jv-22`).

### 5.4 Secciones de la portada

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
la portada ya incorpora el lenguaje artístico de la Cámara de Estrategia y su
aceptación visual y la de los recursos definitivos quedan pendientes del PO.

### 5.5 Iconografía, ornamentos y gráficos

- Iconografía y ornamentos locales, de trazo editorial coherente con gouache,
  tinta y textura de papel; sin iconos externos.
- Gráficos de estadísticas y progreso legibles en ambos temas, con texto y no
  solo color.
- Medallas y condecoraciones con forma reconocible y etiqueta textual; las
  imágenes se sirven en formatos locales optimizados.

Implementado con `Icono.vue`, `MedallaLogro.vue`, `VitrinaLogros.vue`, los
componentes `Progreso*.vue`, el módulo de rutas `arte.ts` y los recursos de
`public/art/jade-vi/`.

### 5.6 Inventario de arte

El arte servido y optimizado que consume la interfaz está en
`public/art/jade-vi/`:

- `emblema.webp` y `footer.webp`: emblema transparente y pie ilustrado.
- `cabeceras/palacio.webp`, `palacio-nocturno.webp`, `jardin-amanecer.webp`,
  `jardin-ocaso.webp` y `montanas.webp`: los cinco paisajes panorámicos de la
  cabecera dinámica.
- `escenas/camara-estrategia-dia/noche.webp`,
  `escenas/biblioteca-imperial-dia/noche.webp` y
  `escenas/sala-honores-dia/noche.webp`: escenas ambientales por vista.
- `piezas/<bando>-<tipo>.webp`: las doce piezas normalizadas sobre un lienzo
  común con transparencia.
- `retratos/<nombre>.webp`: los cinco retratos de `PERSONAJES_HUMANOS` y los
  cinco de `NIVELES_IA` (`aprendiz`, `erudito`, `general`, `emperador`,
  `emperatriz`).
- `academia-tablero-y-piezas.webp`, `academia-desarrollo-y-centro.webp`,
  `academia-jaque-y-jaque-mate.webp` y `academia-promocion-y-finales.webp`:
  portadas de los cuatro tratados de Academia.
- `condecoraciones/<logro>.webp` y `<logro>-bloqueada.webp`: las dieciséis
  ilustraciones de los ocho logros del dominio.
- `ornamentos/separador.webp`, `cartela.webp`, `dragon.webp` y `borla.webp`;
  `esquina.svg`, `filigrana.svg` y `celosia.svg`: ornamentos y motivos.
- `texturas/pergamino.webp`, `jade.webp`, `madera.webp`, `celosia.webp`,
  `ondas.webp`, `bambu.webp`, `cinabrio.webp` y `oro.webp`: muestras de
  material expuestas mediante tokens.
- Icono propio en `public/favicon.svg`.

Las hojas fuente originales se conservan fuera del directorio servido en
`docs/art-originals/` (`sky-original.png` y `source/*`), y los paquetes
entregados por el PO permanecen en `docs/`. El origen, las dimensiones, el peso
real, las decisiones de descarte y las solicitudes pendientes están en
[`art-inventory.md`](art-inventory.md).

### 5.7 PWA e interfaz

- `index.html`, `public/manifest.webmanifest` y `public/sw.js` con identidad
  Jade VI, caché `jade-vi-v4`, precarga de las fuentes locales Niramit y KoHo,
  el emblema, el pie, los cinco paisajes, las seis escenas, las doce piezas,
  los diez retratos, las dieciséis condecoraciones, las portadas de Academia,
  los ornamentos y las texturas servidas, sin recursos externos; icono local
  `public/favicon.svg`.
- Service worker cache-first, sin CDN ni descargas externas en ejecución.
- La sesión real de Chromium headless de `jv-9` verificó el service worker y la
  recarga offline sobre la caché anterior; la primera entrega artística amplía
  la precarga y está cubierta por las pruebas unitarias de la PWA y por la
  comprobación de navegador registrada en
  [`verificacion.md`](verificacion.md). La instalación y otros flujos offline en
  navegadores quedan pendientes.

### 5.8 Academia editorial: Biblioteca Imperial (`jv-21`)

- **Escenario propio**: la vista usa `--jv-escena-biblioteca` (día y noche)
  anclada al borde inferior de la barra de navegación, con altura contenida y
  fundido hacia `--jv-bg`; la cabecera
  se presenta sobre un panel de jade con `--jv-jade-panel-text` y
  `--jv-jade-panel-text-soft`, legible en ambos temas.
- **Índice de lecciones**: los cuatro tratados conservan sus portadas
  ilustradas actuales y se presentan en rejilla de 4 columnas en escritorio,
  2 en tablet y 1 en móvil. Cada volumen enmarca la portada, muestra número,
  título, resumen, conceptos y la acción «Abrir lección», y el encabezado del
  índice usa una bandeja translúcida para mantener el contraste sobre la
  escena.
- **Ficha didáctica**: la cabecera de lección enmarca una portada grande; la
  nota didáctica compone prosa y principio estratégico en la columna principal
  y la conclusión práctica en una tarjeta lateral de jade, apilada cuando el
  ancho no permite dos columnas.
- **Taller integrado**: demostración y práctica comparten la misma mesa de
  estudio; el tablero recupera el marco de madera y oro del duelo con ancho de
  referencia máximo de 560 px y el contenido de la fase se agrupa en una
  tarjeta coherente. La navegación entre lecciones conserva los botones de
  lección anterior y siguiente e indica el título de destino.
- Contenidos, ejercicios y validación de `src/academia/` no cambian; los
  recursos son locales y se respetan `prefers-reduced-motion`, foco visible y
  etiquetas accesibles.

### 5.9 Progreso: Sala de Honores (`jv-22`)

- **Escenario propio**: la vista usa `--jv-escena-honores` (día y noche) anclada
  al borde inferior de la barra de navegación, con máscara y fundido hacia
  `--jv-bg`; la cabecera se presenta sobre un
  panel de jade con `--jv-jade-panel-text` y `--jv-jade-panel-text-soft`,
  legible en ambos temas. La vista de Configuración reutiliza el mismo escenario
  y tratamiento de cabecera.
- **Indicadores y gráficos**: los indicadores se agrupan en una fila de siete
  tarjetas en escritorio, cuatro en pantallas medianas y dos en móvil. Los
  gráficos (resultados, evolución, por variante, por nivel, por modo y
  actividad) se distribuyen en una rejilla de dos columnas que se apila en una
  sola; las tarjetas de variante, nivel y modo solo aparecen cuando existen
  partidas reales del grupo.
- **Condecoraciones**: la vitrina superior resume las ocho condecoraciones y el
  detalle las presenta en rejilla de cuatro, dos o una columna; las conseguidas
  usan borde y fondo dorados con estado en texto, y las bloqueadas usan borde
  discontinuo, fondo apagado y candado, sin depender solo del color.
- **Historial**: tabla con cabecera diferenciada, filas alternas, chips de
  resultado con texto y color semántico, filtros y paginación; en pantallas
  estrechas cada partida se presenta como ficha con etiquetas de columna.
- Contratos de estadísticas y logros sin cambios y sin datos ficticios; los
  recursos son locales y se respetan `prefers-reduced-motion`, foco visible y
  etiquetas accesibles.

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
  implementado en `tema.css` y en los componentes y se comprobó en Chromium
  headless (`jv-23`, sección 21 de [`verificacion.md`](verificacion.md)); queda
  pendiente en otros navegadores.

## 7. Responsive y estructura

- Sin desbordamiento horizontal en anchos de 1440, 1024, 768, 390 y 320 px.
- En pantallas de hasta 640 px los botones de navegación pueden envolver en dos
  filas centradas; a 320 px «Configuración» pasa a la segunda fila sin recorte
  ni desplazamiento horizontal.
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
  y 320 px; la primera entrega artística comprueba la cabecera, la navegación, el
  pie y la Cámara de Estrategia, y la segunda añade la portada y la tipografía
  Niramit/KoHo. La Academia ya incorpora su composición editorial (`jv-21`), la
  configuración su composición en dos columnas (`jv-20`), el Progreso su
  composición de la Sala de Honores (`jv-22`) y el refinamiento transversal
  (`jv-23`) revisó todas las vistas en Chromium headless en 1440, 390 y 320 px
  en ambos temas. La aceptación visual del PO queda pendiente.
- El movimiento reducido está cubierto y nada decorativo compite con el tablero.
- Las previsualizaciones de variantes se derivan del catálogo real y no
  duplican posiciones iniciales.
- El contraste calculado sobre los tokens de `tema.css` y la medición sobre
  píxeles del render final están registrados en [`verificacion.md`](verificacion.md)
  (sección 21); la revisión responsive se hizo en Chromium headless en 1440,
  1024, 768, 390 y 320 px en ambos temas. Quedan pendientes el lector de
  pantalla, el dispositivo táctil real, otros navegadores y la aceptación visual
  del PO. Este documento no declara verificaciones no ejecutadas.

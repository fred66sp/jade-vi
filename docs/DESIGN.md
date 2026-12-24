# DESIGN — Sistema visual de ajedrez 6×6

Sistema visual del producto. Este documento fija la dirección, los roles de color
propuestos, la tipografía, la forma, los componentes y los criterios de
calidad; no afirma que existan tokens ni componentes implementados. Los tokens
definitivos se implementarán en `src/interfaz/tema.css` en jv-9. La fuente
normativa de reglas y variantes es [`rules-and-variants.md`](rules-and-variants.md)
y los requisitos de producto están en [`PRD.md`](PRD.md).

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
  verifican en navegador cuando exista implementación; las comprobaciones
  visuales del producto están pendientes en jv-9.

## 2. Color

Los nombres `--jv-*` son propuestas de tokens semánticos para jv-9. Los valores
hexadecimales son la dirección aprobada; la medición formal de contraste y la
fijación de los tokens se realizarán en jv-9. Todo texto y estado debe cumplir
WCAG 2.2 AA en ambos temas; ninguna medición se declara en este documento.

### 2.1 Tema claro «palacio de día»

| Token propuesto | Valor | Uso |
|---|---|---|
| `--jv-bg` | `#f2e8d5` | Fondo general |
| `--jv-bg-2` | `#e7d8bd` | Fondo secundario y bandas |
| `--jv-surface` | `#fbf5e8` | Superficie de paneles y tarjetas |
| `--jv-surface-2` | `#efe1c8` | Superficie secundaria y controles |
| `--jv-text` | `#2a211b` | Texto principal |
| `--jv-text-soft` | `#5a4a3d` | Texto secundario y metadatos |
| `--jv-border` | `#b79b73` | Bordes y separadores |
| `--jv-accent-jade` | `#2f6f63` | Acento jade principal |
| `--jv-accent-cinnabar` | `#a83a2a` | Acento cinabrio y sellos |
| `--jv-gold` | `#8a6420` | oro envejecido y filetes |
| `--jv-lacquer` | `#1c1816` | laca negra en piezas y contraste |
| `--jv-focus` | `#1f5a50` | Anillo de foco visible |
| `--jv-victory` | `#8a6420` | Estado semántico de victoria |
| `--jv-defeat` | `#9b2f2f` | Estado semántico de derrota |
| `--jv-draw` | `#5a4a3d` | Estado semántico de tablas |

### 2.2 Tema oscuro «sala de laca»

| Token propuesto | Valor | Uso |
|---|---|---|
| `--jv-bg` | `#141110` | Fondo general |
| `--jv-bg-2` | `#1d1815` | Fondo secundario y bandas |
| `--jv-surface` | `#221c18` | Superficie de paneles y tarjetas |
| `--jv-surface-2` | `#2d2520` | Superficie secundaria y controles |
| `--jv-text` | `#f2e8d5` | Texto principal |
| `--jv-text-soft` | `#c7b79d` | Texto secundario y metadatos |
| `--jv-border` | `#6b5a45` | Bordes y separadores |
| `--jv-accent-jade` | `#7fc7b6` | Acento celadón principal |
| `--jv-accent-cinnabar` | `#e07a63` | Acento cinabrio y sellos |
| `--jv-gold` | `#d6b26a` | oro envejecido y filetes |
| `--jv-lacquer` | `#0f0d0c` | laca negra en fondos y piezas |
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
- El contraste de texto principal, texto suave, foco y estados se medirá sobre
  la implementación en jv-9; este documento no adelanta mediciones.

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

Los componentes se implementarán en jv-9 y consumirán los tokens definitivos de
`src/interfaz/tema.css`. Ninguno se declara existente.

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

### 5.2 Controles de partida y configuración

- Selector de variantes con previsualizaciones derivadas del catálogo real, sin
  duplicar posiciones iniciales en la interfaz.
- Selector de color/figura: blancas, negras o aleatorio; la interfaz explica que
  las blancas comienzan siempre.
- Controles de juego en el hero: iniciar o continuar según el modo, elegir modo
  y abrir configuración; los detalles concretos se fijan en jv-9 sin cambiar
  los requisitos.
- Botones y controles con estados normal, hover, activo, deshabilitado y foco
  visible; áreas táctiles suficientes y etiquetas accesibles.
- Diálogos accesibles de resultado, confirmación, desbloqueo de logro y
  promoción, con gestión de foco y cierre por teclado.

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

### 5.4 Iconografía, ornamentos y gráficos

- Iconografía y ornamentos locales, de trazo editorial coherente con gouache,
  tinta y textura de papel; sin iconos externos.
- Gráficos de estadísticas y progreso legibles en ambos temas, con texto y no
  solo color.
- Medallas y condecoraciones con forma reconocible y etiqueta textual; las
  imágenes se sirven en formatos locales optimizados.

### 5.5 Inventario de arte fuente

Fuentes de arte disponibles en `public/art/jade-vi/`:

- `sky-original.png`: cabecera panorámica.
- `source/cartela.png`: emblema de la marca con «Ajedrez 6×6».
- `source/footer-original.png`: composición para el pie ilustrado.
- `source/personajes-sheet.png`: hoja de cinco personalidades.
- `source/rivales-sheet.png`: hoja de cinco rivales.
- `source/academia-medallas-sheet.png`: cuatro cubiertas de Academia y ocho
  medallas.

Estas fuentes no están conectadas a la interfaz. jv-5 las recortará y
optimizará a WebP en `public/art/jade-vi/`; jv-9 las integrará en la interfaz.
El arte heredado de `public/art/` raíz se conserva hasta que la nueva interfaz
deje de referenciarlo (jv-10) y no se mezcla ni se sobrescribe. El icono y los
recursos de la PWA serán locales.

### 5.6 PWA e interfaz

- Manifest, service worker cache-first, icono local y recursos propios; sin
  CDN ni descargas externas en ejecución.
- Instalación y funcionamiento offline sujetos a verificación en jv-9 y
  registro en [`verificacion.md`](verificacion.md).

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
  compite con el tablero.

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
  y 320 px.
- El movimiento reducido está cubierto y nada decorativo compite con el tablero.
- Las previsualizaciones de variantes se derivan del catálogo real y no
  duplican posiciones iniciales.
- La medición formal de contraste, la inspección visual en navegador, la
  revisión responsive y de accesibilidad del producto están pendientes en jv-9 y
  deben registrarse en [`verificacion.md`](verificacion.md). Este documento no
  declara verificaciones no ejecutadas.

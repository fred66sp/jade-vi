# Accesibilidad de Jade VI

Especificación de accesibilidad de Jade VI, con referencia **WCAG 2.2 AA**.
Este documento fija los requisitos y describe la implementación de la interfaz
de Jade VI (`jv-9`) en `src/interfaz/`; no declara conformidad WCAG verificada.
La verificación sobre el render final, el lector de pantalla y el dispositivo
táctil real queda por completar. Algunas comprobaciones reales de navegador
(teclado básico del tablero, ausencia de desbordamiento horizontal y recarga
offline) se registran en [`verificacion.md`](verificacion.md).

La referencia de producto y reglas es
[`rules-and-variants.md`](rules-and-variants.md); el sistema visual y los
criterios de interfaz están en [`DESIGN.md`](DESIGN.md).

## 1. Estructura y navegación

- Un solo `<h1>` por vista, con jerarquía de secciones coherente.
- Navegación principal con estado actual anunciado mediante `aria-current`.
- Enlace de salto al contenido como primer elemento enfocable, visible al
  recibir foco, con destino en el contenido principal.
- Vistas principales: Inicio, Jugar/Duelo, Academia, Progreso y Configuración.
- Las secciones y regiones tienen nombre accesible cuando sea necesario.

## 2. Teclado y foco

- Todos los controles son elementos nativos o tienen rol, nombre accesible y
  comportamiento de teclado equivalentes.
- El foco es siempre visible y se distingue con claridad en ambos temas.
- El tablero de 6×6 permite recorrer las 36 casillas con las flechas y activar
  una casilla con `Enter` o `Espacio`.
- La interacción por teclado permite seleccionar una pieza, seleccionar un
  destino legal, cancelar la selección con `Escape` y elegir la pieza de
  promoción autorizada por la variante.
- Los diálogos usan `role="dialog"`, `aria-modal="true"`, nombre accesible,
  foco inicial dentro del diálogo, cierre con `Escape` y control de retorno de
  foco al elemento que los abrió; el fondo queda inerte mientras el diálogo está
  abierto.
- No hay trampas de foco fuera de los diálogos modales.

## 3. Lectura del estado

La interfaz debe comunicar en texto accesible, y actualizar en una región
`aria-live="polite"`, como mínimo:

- turno y bando al que corresponde mover;
- variante activa;
- color elegido por el jugador;
- piezas y capturas;
- estado de jaque;
- movimientos legales disponibles de la pieza seleccionada;
- elección de promoción cuando corresponda;
- resultado de la partida y motivo de terminación (jaque mate, ahogado, triple
  repetición, cien medios movimientos, posición muerta o abandono);
- estado de la IA pensando;
- jugada realizada y resultado cuando la partida termina.

El historial de movimientos debe ser accesible y legible en texto, con una
representación comprensible de cada jugada legal y de la promoción cuando
exista.

## 4. Alternativas al color

- Las piezas blancas y negras se distinguen por forma o símbolo además del
  color, y llevan etiqueta textual.
- Las casillas legales, las capturas, la última jugada y el jaque se marcan con
  indicadores no cromáticos además del color.
- Los resultados, el turno, la variante y los motivos de terminación se ofrecen
  como texto.
- Las medallas y logros se anuncian con nombre, descripción, estado y progreso
  en texto, no solo mediante imagen o color.

## 5. Contraste y legibilidad

- Los colores y estados cumplen el contraste AA en ambos temas aprobados
  (claro y oscuro) según `DESIGN.md`.
- El texto mantiene tamaño y legibilidad suficientes en las vistas y en los
  estados de foco, selección, jaque y resultado.
- Los objetivos táctiles tienen tamaño suficiente para uso táctil, también en
  pantallas estrechas.

## 6. Movimiento y sonido

- La preferencia `prefers-reduced-motion` se respeta: las animaciones y
  transiciones se reducen o eliminan sin ocultar información ni impedir el uso.
- El sonido es opcional. Si está desactivado, no se construye ningún contexto de
  audio.

## 7. Idioma

- El documento declara `lang="es"`.
- La interfaz se ofrece en castellano como único idioma.

## 8. Implementación y verificación

Implementado en `src/interfaz/` (`jv-9`): enlace de salto y `aria-current` en
`App.vue`, `lang="es"` en `index.html`; tablero de 36 botones con flechas,
`Enter`/`Espacio`, `Escape` y diálogo de promoción con foco atrapado en
`TableroAjedrez.vue`; diálogos modales con `role="dialog"`, `aria-modal`,
`aria-labelledby`, cierre con `Escape`, foco atrapado con `Tab`, retorno del
foco al control de origen y fondo inerte (`inert` en cabecera, navegación, pie
y arena) en `App.vue`; región
`aria-live="polite"` para anuncios; piezas, casillas, logros y estados con texto
o símbolo además del color; `prefers-reduced-motion` en `tema.css` y los
componentes; sonido opcional que no construye `AudioContext` si está desactivado.
En el refinamiento de El duelo (`jv-37`) las bandejas de capturas exponen el
tipo y la cantidad de piezas con texto accesible, la cartela de turno y los
paneles alternan texto e indicadores además del color, y la Crónica del duelo
mantiene la notación y añade marcas de bando y de última jugada; los diálogos
modales se conservan con fondo inerte y foco gestionado. En `jv-38` la barra
sobre el tablero concentra tiempo, turno y movimientos con texto y no depende
solo del color; los paneles simplificados muestran el rey del color asignado con
texto alternativo accesible y el dato de ayudas o nivel; las bandejas mantienen
los nombres de bando y cantidad; las casillas de jade y marfil conservan las
marcas de selección, destino legal, captura, última jugada y jaque con formas,
contornos y texto accesible; y los botones de acciones sin iconos mantienen su
nombre textual, foco visible de 3 px y estados deshabilitados distinguibles. El
detalle de tokens y componentes está en [`DESIGN.md`](DESIGN.md).

En la sesión real de Chromium headless registrada en
[`verificacion.md`](verificacion.md) (sección 6.6) se observó teclado real en el
tablero: foco en `d2`, `Enter` seleccionó (1 selección y 1 casilla legal),
flecha arriba movió el foco a `d3` y `Escape` limpió la selección. El contraste
se calculó sobre los tokens de `tema.css` y se midió sobre píxeles del render
final en `jv-23` (sección 21 del mismo documento), en Chromium headless a 1440,
390 y 320 px y en ambos temas: no se detectó texto por debajo del umbral AA en
las vistas y estados recorridos. También se comprobaron el foco visible del
enlace de salto y de la navegación, el diálogo modal con foco atrapado y retorno
al cerrar, la reducción de movimiento y la carga de recursos sin errores. Esta
medición no declara conformidad WCAG ni cubre estados transitorios no
recorridos.

En la revisión v3 (`jv-26`) se comprobó en Chromium headless, sobre el servidor
local y con perfil en memoria, el foco visible en la navegación con contorno
sólido, el uso de controles HTML nativos, la vigencia del contraste en los
tokens de `tema.css` y el respeto del movimiento reducido (`transitionDuration`
`1e-05s`) en 1440, 1024, 768, 390 y 320 px y ambos temas. Quedan como límites
la aceptación visual pendiente del PO, la ausencia de datos reales en la sesión
y la falta de lector de pantalla, dispositivo táctil real, otros navegadores y
auditoría WCAG completa; el detalle está en
[`verificacion.md`](verificacion.md), sección 22.

Queda pendiente de verificación sobre la interfaz implementada de Jade VI:

- auditoría con lector de pantalla real (por ejemplo NVDA o VoiceOver);
- recorrido completo de teclado y foco en todas las vistas, tablero,
  promociones y diálogos;
- uso en dispositivo táctil real;
- comprobación del sonido desactivado en navegador;
- revisión responsive en otros navegadores;
- auditoría WCAG 2.2 AA completa y aceptación visual del PO.

Ninguna de estas comprobaciones pendientes se declara ejecutada en este
documento.

## 9. Referencias

- Reglamento y catálogo: [`rules-and-variants.md`](rules-and-variants.md).
- Sistema visual y criterios de interfaz: [`DESIGN.md`](DESIGN.md).
- Estado de verificación: [`verificacion.md`](verificacion.md).


Las barras de desplazamiento personalizadas usan los tokens
`--jv-scroll-thumb`/`--jv-scroll-track` con contraste ≥ 3:1 en ambos temas y
mantienen el ancho nativo (`scrollbar-width: thin`); se comprueban en
`tema.test.ts`.

En `jv-26`, la tipografía de titulares Takashi Japan Demo (uso no comercial)
mantiene KoHo como fallback para los glifos ausentes de la demo y los diálogos
conservan KoHo; la revisión en Chromium headless comprobó que la fuente carga y
que no aparece desbordamiento horizontal a 390 px. La licencia y las
limitaciones de glifos están en `public/fonts/TakashiJapan-LICENSE.txt` y en
[`verificacion.md`](verificacion.md), sección 23.

# PRD — Jade VI — Ajedrez 6×6

> Documento de producto propio de Jade VI. La fuente normativa de reglas,
> variantes y criterios del motor es [`rules-and-variants.md`](rules-and-variants.md);
> la evaluación experimental se rige por
> [`variant-evaluation-plan.md`](variant-evaluation-plan.md). Este PRD no
> declara resultados de pruebas: el motor puro 6×6 está implementado en `jv-6`,
> la IA 6×6 en `jv-7`, dominio, persistencia, progresión y Academia en `jv-8`,
> y la interfaz de Jade VI en `jv-9`; las sesiones reales en Chromium headless
> registradas en [`verificacion.md`](verificacion.md) incluyen la revisión
> transversal de `jv-23` con medición de contraste sobre el render final,
> responsive y accesibilidad básica; quedan pendientes el lector de pantalla, el
> dispositivo táctil real, otros navegadores y la aceptación del PO.

## 1. Metadatos

| Campo | Valor |
|---|---|
| Nombre | Jade VI — Ajedrez 6×6 |
| Descripción | Juego de ajedrez 6×6 para navegador, local, sin registro, sin servidor, sin cuentas, sin red ni telemetría, inspirado en los palacios de la China imperial |
| Versión | 0.1.2 |
| Estado | Especificación de producto consolidada; motor puro 6×6 implementado en `jv-6`; IA 6×6 implementada en `jv-7` (núcleo, niveles, worker y gestor); dominio, persistencia, progresión y Academia implementados en `jv-8`; interfaz de Jade VI implementada en `jv-9`; puerta técnica en verde en Node y sesiones reales en Chromium headless registradas en [`verificacion.md`](verificacion.md), con contraste sobre el render final medido en `jv-23`; quedan por verificar el lector de pantalla, el táctil real, otros navegadores y la aceptación del PO |
| Fecha | 2026-12-25 |
| Idioma | Castellano (español de España), interfaz monolingüe |
| Fuentes canónicas | [`rules-and-variants.md`](rules-and-variants.md), [`variant-evaluation-plan.md`](variant-evaluation-plan.md), [`DESIGN.md`](DESIGN.md), [`motor.md`](motor.md), [`ia.md`](ia.md), [`accesibilidad.md`](accesibilidad.md), [`verificacion.md`](verificacion.md) |

Nota de estado: el motor puro 6×6 está implementado en `src/motor/` (`jv-6`), la
IA 6×6 en `src/ia/` con worker y gestor en `src/interfaz/` (`jv-7`), el
dominio, la persistencia, la progresión y la Academia en `src/dominio/`,
`src/persistencia/`, `src/progresion/` y `src/academia/` (`jv-8`; contrato en
[`dominio.md`](domain.md)), y la interfaz de Jade VI en `src/interfaz/`
(`jv-9`), que consume las capas nuevas. El cierre idempotente de partida
(serie, historial, logros e instantánea) vive en `src/interfaz/cierre.ts`.
Los restos heredados de CONNECT IV se retiraron en `jv-10`. El arte servido
está en `public/art/jade-vi/`. Este documento
describe el producto Jade VI; la puerta técnica en Node está en verde y se
ejecutó una sesión real puntual en Chromium headless (carga, partida con Worker
real, sugerencia, recarga, service worker y recarga offline, algunos anchos y
teclado básico del tablero; detalle en [`verificacion.md`](verificacion.md)).
La revisión transversal de `jv-23` midió el contraste sobre el render final en
1440, 390 y 320 px y ambos temas, y revisó el responsive y la accesibilidad
básica en Chromium headless. Quedan pendientes el lector de pantalla, el
dispositivo táctil real, otros navegadores y la aceptación del PO.

## 2. Visión, problema y propuesta de valor

**Visión.** Un juego de ajedrez 6×6 en el navegador, local y sin cuentas, con
reglas claras, tres variantes seleccionables, rival de cinco niveles, progreso
guardado en el propio dispositivo y una identidad visual inspirada en los
palacios de la China imperial.

**Problema.** Las versiones web de ajedrez suelen mezclar cuentas, servidores,
publicidad y rivales opacos, o carecen de un registro fiable de lo jugado y de
un aprendizaje guiado. El jugador que quiere una partida rápida, practicar
táctica o medir su progreso sin salir del dispositivo no dispone de una
experiencia local, predecible y privada.

**Propuesta de valor.**

- Reglamento común de ajedrez 6×6 en un único motor puro, con criterios de
  aceptación verificables.
- Tres variantes declaradas como datos (`imperial`, `caballeria`,
  `los-alamos`), con `imperial` como predeterminada.
- Cuatro modos de juego: clásica, rápida, mejor de tres y entrenamiento.
- IA local de cinco niveles con comportamiento diferenciado y observable,
  ejecutada en Web Worker, sin LLM ni servicios externos.
- Academia con ocho lecciones tácticas guiadas y ejercicios interactivos.
- Progresión derivada solo de partidas reales: historial, estadísticas y ocho
  logros objetivos por personaje.
- Privacidad por diseño: sin cuentas, sin red, sin cookies, sin telemetría y
  sin LLM; datos en almacén local versionado.
- Identidad propia de palacios de la China imperial, arte local, dos temas
  equivalentes y PWA offline.

## 3. Alcance y no-objetivos

### 3.1 En alcance

- Motor puro de ajedrez 6×6 con el reglamento común RJ-01 a RJ-20 y una única
  implementación de las reglas comunes.
- Catálogo declarativo, tipado e inmutable de las tres variantes, con sus
  posiciones iniciales exactas y promociones autorizadas.
- Tablero plano e inmutable de 36 celdas con la convención de índice
  `(rango - 1) * 6 + archivo`.
- Cuatro modos de juego (clásica, rápida, mejor de tres y entrenamiento) y
  ayudas de dominio.
- IA local de cinco niveles con garantías de legalidad, promoción autorizada,
  presupuesto de tiempo y nodos, cancelación y determinismo con azar inyectado.
- Personajes y rivales con arte local; la personalidad no altera reglas,
  dificultad ni variantes, pero cada uno de los cinco personajes acumula sus
  propias ocho condecoraciones.
- Academia con ocho lecciones tácticas y ejercicios interactivos sin progreso
  académico persistido.
- Historial de partidas terminadas, estadísticas globales y por variante,
  logros objetivos por personaje y vitrina de condecoraciones.
- Persistencia local versionada con claves propias de Jade VI, validación por
  forma y descarte aislado de registros corruptos o incompatibles.
- Accesibilidad orientada a WCAG 2.2 AA, interfaz en castellano, sonido
  sintetizado, identidad visual propia, dos temas equivalentes y PWA offline.
- Portada editorial con escena protagonista, contenido HTML, botones
  refinados, cuatro indicadores reales, accesos ilustrados, tres
  previsualizaciones de variantes, protagonistas del duelo, Biblioteca
  Imperial, vitrina de honores y pie común; vistas de Inicio, Jugar/Duelo,
  Academia, Progreso y Configuración.

### 3.2 No-objetivos

- Juego online, multijugador remoto, salas, emparejamiento o cuentas.
- Backend, base de datos remota o funciones de servidor.
- IA basada en modelos de lenguaje o servicios externos; la IA es búsqueda
  local sobre el motor.
- Telemetría, analítica, cookies o publicidad.
- Descarga de recursos externos en ejecución: fuentes, arte, sonido y recursos
  propios son locales; sin CDN.
- Declarar equilibrio o superioridad de variantes sin evidencia experimental
  conforme a [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Declarar invencible al nivel experto de la IA.

## 4. Reglas, tablero y variantes

La fuente normativa completa es [`rules-and-variants.md`](rules-and-variants.md).
Este apartado la resume y no puede contradecirla; ante duda, manda el documento
normativo. El detalle del motor está en [`motor.md`](motor.md) y el estudio de
posición muerta en [`dead-position-study.md`](dead-position-study.md).

### 4.1 Tablero, coordenadas y convención de índice

El tablero tiene 6 × 6 casillas, 36 en total. Los archivos son `a`–`f`, de
izquierda a derecha para quien mira desde el lado de las blancas; los rangos
son `1`–`6`, de abajo arriba. Blancas en rangos 1–2, negras en rangos 5–6 y
rangos 3–4 vacíos al inicio. Las blancas comienzan siempre.

| Rango \ Archivo | a | b | c | d | e | f |
|---|---|---|---|---|---|---|
| 6 | a6 (30) | b6 (31) | c6 (32) | d6 (33) | e6 (34) | f6 (35) |
| 5 | a5 (24) | b5 (25) | c5 (26) | d5 (27) | e5 (28) | f5 (29) |
| 4 | a4 (18) | b4 (19) | c4 (20) | d4 (21) | e4 (22) | f4 (23) |
| 3 | a3 (12) | b3 (13) | c3 (14) | d3 (15) | e3 (16) | f3 (17) |
| 2 | a2 (6) | b2 (7) | c2 (8) | d2 (9) | e2 (10) | f2 (11) |
| 1 | a1 (0) | b1 (1) | c1 (2) | d1 (3) | e1 (4) | f1 (5) |

Convención de modelo: el tablero es una colección plana e inmutable de 36
celdas; fila 0 = rango 1, fila 5 = rango 6; columna 0 = archivo `a`, columna
5 = archivo `f`; índice de una casilla `(rango - 1) * 6 + archivo`, con
valores de 0 a 35.

### 4.2 Reglamento común RJ-01 a RJ-20

| ID | Enunciado | Aclaración |
|---|---|---|
| RJ-01 | Tablero de 6 × 6 casillas, 36 en total. | Se identifica cada casilla por archivo `a`–`f` y rango `1`–`6`; todo movimiento fuera de límites es inválido. |
| RJ-02 | Coordenadas con archivos `a`–`f` y rangos `1`–`6`. | La orientación de referencia tiene las blancas abajo. |
| RJ-03 | Las blancas comienzan siempre. | Elegir blancas, negras o color aleatorio no altera el primer turno. |
| RJ-04 | Turnos alternos, un único movimiento por turno. | Cada jugada legal cambia el bando; una inválida o rechazada no consume turno. |
| RJ-05 | Movimientos y capturas tradicionales del ajedrez, con las restricciones y ausencias de RJ-06 a RJ-09 y RJ-11. | Torre, alfil, dama, caballo, rey y peón se mueven y capturan según [`rules-and-variants.md`](rules-and-variants.md). |
| RJ-06 | Los peones avanzan una sola casilla, incluso en su primer movimiento. | No existe avance doble inicial. |
| RJ-07 | Los peones capturan una casilla en diagonal hacia delante. | La casilla de destino debe estar ocupada por una pieza enemiga. |
| RJ-08 | No existe la captura al paso. | No hay estado de captura al paso ni captura sobre casilla vacía atravesada. |
| RJ-09 | No existe el enroque. | No hay enroque corto o largo ni derechos de enroque en el estado. |
| RJ-10 | La promoción es obligatoria al alcanzar la última fila, a elección entre las piezas autorizadas por la variante. | Sin elección o con pieza no autorizada la jugada es inválida; no se promociona a rey ni a peón; reinicia el contador de 100 medios movimientos. |
| RJ-11 | Ninguna jugada puede dejar al propio rey en jaque. | Una casilla está atacada según FIDE 3.1.3, aunque la pieza atacante esté clavada. |
| RJ-12 | El rey nunca se captura. | El jaque mate se detecta antes de cualquier captura del rey. |
| RJ-13 | La victoria se obtiene por jaque mate. | Pierde el bando al que corresponde mover si está en jaque y no tiene jugada legal. |
| RJ-14 | El ahogado produce tablas. | El bando a mover no está en jaque y no tiene jugada legal. |
| RJ-15 | Tablas automáticas por triple repetición de posición, considerando disposición de piezas y bando a mover. | La posición inicial cuenta como primera aparición; no se incluyen derechos de enroque, captura al paso ni contador en la clave. |
| RJ-16 | Tablas automáticas tras 100 medios movimientos consecutivos sin captura ni movimiento de peón. | El contador empieza en 0; captura o peón (incluida promoción) lo reinician; una jugada inválida no cuenta; prevalece el jaque mate. |
| RJ-17 | Tablas por posición muerta. | Definición teórica: ningún bando puede alcanzar un jaque mate por ninguna secuencia de movimientos legales; se aplica el alcance conservador aceptado. |
| RJ-18 | El abandono voluntario implica derrota. | Cualquiera de los dos bandos puede abandonar mientras la partida está en curso; no se admite tras una partida finalizada. |
| RJ-19 | Una partida finalizada no admite más movimientos. | El estado terminal y el resultado no cambian tras cualquier terminación. |
| RJ-20 | La variante permanece inmutable durante toda la partida. | Se fija al crear la partida; un identificador desconocido se rechaza en la validación de datos externos. |

### 4.3 Precedencia y motivos de terminación

Tras cada jugada, si la partida no había terminado, el orden de evaluación es:
`jaque_mate` > `ahogado` > `posicion_muerta` > `triple_repeticion` >
`cien_medios_movimientos`. El jaque mate prevalece sobre cualquier condición de
tablas alcanzada en la misma jugada. Cuando varias condiciones de tablas
coinciden se informa el motivo de mayor prioridad; el resultado es tablas. La
enumeración completa de motivos es `jaque_mate`, `ahogado`,
`triple_repeticion`, `cien_medios_movimientos`, `posicion_muerta` y
`abandono`.

### 4.4 Catálogo de variantes

Tres variantes con identificadores estables, en minúsculas; `imperial` es la
predeterminada. En todas, la fila principal negra es la minúscula de la blanca
en el mismo orden `a`–`f`, sin reflejo lateral; blancas en rangos 1–2, negras
en rangos 5–6, seis peones por bando y rangos 3–4 vacíos.

| Identificador | Nombre | Fila principal a–f | Promociones autorizadas | Predeterminada | Posición inicial exacta |
|---|---|---|---|---|---|
| `imperial` | Imperial | `RNBQKR` | `Q`, `R`, `B`, `N` | Sí | `rnbqkr/pppppp/6/6/PPPPPP/RNBQKR` |
| `caballeria` | Caballería | `RNBQKN` | `Q`, `R`, `B`, `N` | No | `rnbqkn/pppppp/6/6/PPPPPP/RNBQKN` |
| `los-alamos` | Los Álamos | `RNQKNR` | `Q`, `R`, `N` | No | `rnqknr/pppppp/6/6/PPPPPP/RNQKNR` |

Piezas iniciales por bando:

| Identificador | Torre | Caballo | Alfil | Dama | Rey | Peones |
|---|---:|---:|---:|---:|---:|---:|
| `imperial` | 2 | 1 | 1 | 1 | 1 | 6 |
| `caballeria` | 1 | 2 | 1 | 1 | 1 | 6 |
| `los-alamos` | 2 | 2 | 0 | 1 | 1 | 6 |

El catálogo es declarativo, tipado e inmutable, con identificadores estables.
Las diferencias entre variantes se expresan solo como datos: fila principal y
piezas de promoción autorizadas. Las previsualizaciones del selector se derivan
del catálogo real y no duplican posiciones iniciales en la interfaz. Un único
motor y una única implementación de las reglas comunes sirven a todas las
variantes, sin plugins, DSL ni motores paralelos. El motor es independiente de
Vue, DOM, SVG, persistencia, reloj y servicios externos; la interfaz, la IA y
la Academia consumen el mismo motor. El contraste documental de `los-alamos`
frente a la variante histórica, con sus coincidencias y diferencias declaradas,
vive en [`rules-and-variants.md`](rules-and-variants.md).

### 4.5 Posición muerta

La definición teórica de RJ-17 es que ningún bando puede alcanzar un jaque mate
mediante ninguna secuencia de movimientos legales. La detección efectiva adopta
un alcance conservador, correcto pero incompleto: solo se declara tablas por
posición muerta cuando existe evidencia suficiente (una prueba exhaustiva) de
que ningún bando puede alcanzar el jaque mate; no se declara en las posiciones
que no puede probar y no se presenta una heurística como detección exhaustiva.
No se exige búsqueda exhaustiva general del grafo de alcanzabilidad. El motor
debe exponer y documentar qué posiciones declara muertas y cuáles quedan fuera
de su alcance. La evidencia reproducible del estudio de combinaciones
materiales sin peones está en [`dead-position-study.md`](dead-position-study.md).

### 4.6 Criterios de aceptación del motor (CA-01 a CA-20)

El motor deberá demostrar los criterios CA-01 a CA-20 de
[`rules-and-variants.md`](rules-and-variants.md), que es su fuente completa. No
se declaran resultados de ejecución en este PRD.

| ID | Resumen verificable |
|---|---|
| CA-01 | Identificadores estables, `imperial` predeterminada y posiciones iniciales exactas de las tres variantes. |
| CA-02 | Conteos de jugadas legales iniciales: 8 en `imperial`, 9 en `caballeria` y 10 en `los-alamos`, para ambos bandos. |
| CA-03 | Movimiento y captura de todas las piezas en 6 × 6; avance doble rechazado; sin captura al paso. |
| CA-04 | Sin enroque ni derechos de enroque en el estado. |
| CA-05 | Caballo salta piezas; deslizantes no saltan; sin captura de pieza propia ni del rey; rey a una casilla. |
| CA-06 | Promoción obligatoria e inmediata, piezas autorizadas por variante, invalidez sin elección o con pieza no autorizada, piezas repetidas permitidas y reinicio del contador. |
| CA-07 | Legalidad de la jugada: no dejar el rey propio en jaque, ataque de pieza clavada y fixture exacto de jugadas legales del rey. |
| CA-08 | Jaque mate, ahogado y detección previa a la captura del rey con los fixtures del documento; sin captura del rey. |
| CA-09 | Triple repetición con la clave y la secuencia de prueba; la posición inicial cuenta; sin historiales ilegales. |
| CA-10 | Tablas a los 100 medios movimientos, reinicio por captura o peón, mate en la jugada 100 y jugada inválida sin incremento. |
| CA-11 | Posición muerta según las combinaciones demostradas y el alcance expuesto; sin declarar por material con peones. |
| CA-12 | Precedencia de motivos y enumeración completa de motivos de terminación. |
| CA-13 | Inmutabilidad terminal tras cualquier terminación. |
| CA-14 | Abandono de blancas y negras en curso y rechazo tras terminación. |
| CA-15 | Variante inmutable, conservada en estado, historial e instantánea; identificador desconocido rechazado. |
| CA-16 | Catálogo declarativo, tipado e inmutable; previsualizaciones derivadas sin duplicar posiciones iniciales. |
| CA-17 | Pureza y arquitectura del motor, operaciones inmutables y deterministas, pruebas sin navegador y verificación del proyecto. |
| CA-18 | Color y primer turno: blancas mueven siempre; ambos bandos mantienen la fila principal en orden `a`–`f`. |
| CA-19 | Persistencia con ida y vuelta en las tres variantes, reconstrucción determinista y rechazo de datos corruptos o incompatibles. |
| CA-20 | La IA consume el motor: jugadas legales, promoción autorizada, determinismo con semilla inyectada y sin mutar el estado. |

Estado de los criterios tras `jv-8`: CA-20 queda satisfecho para la IA
implementada en `src/ia/` y su worker/gestor, con pruebas en Node. CA-19 queda
satisfecho por la persistencia versionada de `jv-8` (claves `jade-vi.`,
instantánea compacta reconstruida de forma determinista con el motor, rechazo
de datos corruptos o incompatibles). CA-18 queda satisfecho en el dominio: la
elección de color no altera que las blancas comienzan. CA-16 (previsualizaciones
derivadas del catálogo en la interfaz) y la parte visual de CA-18 están
implementadas con pruebas unitarias en `jv-9`; su verificación en navegador
completa queda pendiente. La aceptación del PO de `jv-7` se registró; las de
`jv-8` y `jv-9` quedan pendientes.

## 5. Modos de juego

| Modo | Comportamiento exigido |
|---|---|
| Clásica | Partida única contra la máquina con configuración de variante, nivel, color y ayudas. |
| Rápida | Partida única que arranca sin pasar por configuración con la configuración vigente; sin temporizador nuevo. |
| Mejor de tres | Serie de hasta 3 rondas que termina con 2 victorias o al agotar las rondas; el empate cuenta como ronda jugada y no suma victoria; sin mayoría la serie queda empatada. |
| Entrenamiento | Permite deshacer la última jugada humana y lo posterior, reconstruye la posición desde el historial, devuelve el turno a la persona y contabiliza el deshacer. |

Ayudas de dominio: sugerencia determinista, aviso de jaque o amenaza, o
captura inmediata, y contabilización de ayudas. Están implementadas en el
dominio (`jv-8`) y en la interfaz (`jv-9`: sugerencia mediante el gestor de la
IA, aviso desde el dominio y contadores visibles); la sesión real de navegador
registrada en [`verificacion.md`](verificacion.md) cubrió la sugerencia por
Worker; la verificación completa en navegador queda pendiente.

## 6. Niveles de IA

Cinco niveles con comportamiento diferenciado y observable: principiante,
fácil, normal, difícil y experto. La IA es búsqueda local sobre el motor en un
Web Worker, sin LLM ni servicios externos. Debe respetar estas garantías:

- propone siempre una jugada legal según el motor;
- elige una pieza de promoción autorizada cuando la jugada lo exige;
- respeta los estados terminales y la variante;
- opera con presupuesto de tiempo y de nodos;
- admite cancelación con descarte de respuestas obsoletas;
- es determinista con el azar inyectado mediante semilla y no muta el estado
  que recibe.

El nivel experto no se declara invencible. Los parámetros fijados y medidos en
`jv-7`, conforme a [`variant-evaluation-plan.md`](variant-evaluation-plan.md) y
[`ia.md`](ia.md), son:

| Nivel | Profundidad máxima | Nodos máximos | Tiempo máximo (ms) | `azar` | `omiteVictoria` |
|---|---:|---:|---:|---:|---:|
| `principiante` | 1 | 500 | 100 | 0,55 | 0,5 |
| `facil` | 2 | 2 000 | 300 | 0,2 | 0 |
| `normal` | 3 | 10 000 | 800 | 0 | 0 |
| `dificil` | 4 | 30 000 | 1 500 | 0 | 0 |
| `experto` | 5 | 80 000 | 2 500 | 0 | 0 |

Todos usan profundización iterativa desde profundidad 1 y no introducen esperas
artificiales. El campo `omiteBloqueo` se retiró porque duplicaba el error
aleatorio sin comprobar la amenaza. Los presupuestos son topes; con límite
temporal real los nodos y la profundidad pueden variar según la máquina y la
carga. Las mediciones de `jv-7` son exploratorias (benchmark de 90 mediciones y
piloto de 18 partidas dependientes) y no permiten afirmar equilibrio de
variantes ni superioridad de niveles; las fases 20/100/1000 del plan no se han
ejecutado. La integración en `App.vue` con gestor y worker está implementada en
`jv-9`, con respaldo asíncrono en entornos sin `Worker`; la sesión real de
Chromium headless registrada en [`verificacion.md`](verificacion.md) verificó
una jugada de la máquina y una sugerencia mediante el Worker real. Quedan
pendientes otros flujos, navegadores y la aceptación del PO. La IA se rige
además por CA-20.

## 7. Capacidades transversales

### 7.1 Configuración, variantes, color y ayudas

La configuración inicial de partida y la preparación incluyen selector de
variante y selector de color/figura. El jugador puede elegir blancas, negras o
aleatorio sin alterar que las blancas comienzan siempre (RJ-03). La variante
elegida forma parte de las preferencias, del estado, del historial y de la
persistencia; un identificador desconocido se rechaza en datos externos. Las
previsualizaciones del selector de variantes se derivan del catálogo real sin
duplicar posiciones iniciales en la interfaz. Las ayudas de dominio descritas
en la sección 5 forman parte de la configuración y se contabilizan.

### 7.2 Progresión, estadísticas y logros

La progresión se deriva solo de partidas reales. Incluye historial de partidas
terminadas, estadísticas globales y por variante (totales, victorias, derrotas,
tablas, porcentaje sin inventar ceros, rachas, duración media, grupos por
variante, nivel y modo, y actividad de 14 días), historial paginado y filtrable,
y ocho logros objetivos por personaje evaluados solo desde el historial real
filtrado por ese personaje y persistidos una vez, con evaluación de la variante
cuando corresponda. Desde `jv-88` cada uno de los cinco personajes humanos tiene
sus propias ocho condecoraciones; la racha y las diez partidas cuentan solo las
partidas de ese personaje. La vitrina de condecoraciones muestra los honores del
personaje activo en Inicio y en Duelo (el de la partida), y Progreso permite
consultar los cinco personajes con un selector. La lógica y la persistencia de
estas piezas están implementadas en `jv-8` y su presentación visual en
`VistaProgreso.vue` y `VitrinaLogros.vue` en `jv-9`, con las condecoraciones por
personaje en `jv-88`; la verificación visual completa en navegador y la
aceptación visual del PO quedan pendientes.

### 7.3 Persistencia y privacidad

La persistencia usa un almacén local versionado con validación por forma y
descarte aislado de registros corruptos o incompatibles, con claves propias de
Jade VI de prefijo `jade-vi.` (instantánea, preferencias, historial y logros),
implementadas en `jv-8` con registro versionado, validación por forma y descarte
aislado. La interfaz nueva accede al almacén del navegador solo a través de
`src/interfaz/almacen-local.ts` y cierra cada partida de forma idempotente en
`src/interfaz/cierre.ts`. La instantánea y la persistencia deben
conservar o reconstruir de forma determinista, al reanudar, la variante, la
disposición, el bando a mover, el contador de medios movimientos, el registro
de apariciones de posiciones, el resultado y el motivo de terminación si la
partida terminó, y la versión del formato, sin duplicar datos reconstruibles
desde el historial (CA-19). La privacidad es por diseño: sin cuentas, sin red,
sin cookies, sin telemetría y sin LLM.

### 7.4 Accesibilidad

Objetivo WCAG 2.2 AA: textos de anuncios accesibles, foco visible, navegación
completa por teclado, no depender solo del color (piezas con forma/símbolo y
texto; casillas legales y capturas con marcas y texto), diálogos modales
accesibles, respeto de `prefers-reduced-motion`, objetivos táctiles y
`lang="es"`. La interfaz de `jv-9` implementa el tablero por teclado, los
diálogos modales, la región `aria-live`, el foco visible y
`prefers-reduced-motion`; el detalle vive en [`accesibilidad.md`](accesibilidad.md).
La sesión real de Chromium headless registrada en
[`verificacion.md`](verificacion.md) cubrió teclado básico del tablero y
ausencia de desbordamiento en algunos anchos; la verificación con lector de
pantalla, en dispositivo táctil, sobre el render final y la auditoría WCAG
completa quedan pendientes, y no se declara conformidad verificada.

### 7.5 Idioma

La interfaz es monolingüe en castellano. En la implementación existe un
diccionario único y tipado en `src/interfaz/textos.ts`. Este PRD y el resto de
la documentación vigente usan castellano; los nombres de fichero son en inglés
según la convención del proyecto.

### 7.6 Sonido

Efectos sintetizados con Web Audio, sin ficheros externos, opcionales y con
creación perezosa del contexto. Eventos adaptados: jugada, captura, jaque,
victoria, derrota, tablas, deshacer y recompensa. El producto no falla si no
hay Web Audio. Está implementado en `src/interfaz/sonido.ts` (`jv-9`), con
creación perezosa del contexto y sin construir audio si está desactivado; su
verificación en navegador real queda pendiente.

### 7.7 Identidad, arte y PWA

Identidad: Jade VI — Ajedrez 6×6, inspirado en los palacios de la China
imperial. Ilustración 2D editorial con gouache, tinta y textura de papel;
materiales de celadón, jade, cinabrio, laca negra, marfil y oro envejecido; sin
fotografía ni render 3D. Dos temas equivalentes: claro «palacio de día» y
oscuro «sala de laca». PWA offline cache-first con manifest, service worker,
icono y recursos locales, sin CDN ni descargas externas en ejecución.

El arte servido está en `public/art/jade-vi/`: emblema transparente v3, mitades
del pie `pie/izquierda.webp` y `pie/derecha.webp` (`footer.webp` se conserva
como fuente no consumida fuera del directorio servido), cabeceras panorámicas WebP v2, escenas
ambientales día/noche propias de duelo, Academia, Progreso y la escena de
portada v3 (`portada-v3-dia/noche.webp`), accesos ilustrados de «Elige tu
camino», piezas WebP con transparencia, retratos normalizados de
`PERSONAJES_HUMANOS` y `NIVELES_IA`, portadas de Academia, condecoraciones por
logro y estado, ornamentos y texturas de material, más el icono propio
`public/favicon.svg`; el origen, las dimensiones, el peso real y los descartes
están en [`art-inventory.md`](art-inventory.md). Las hojas fuente y los
paquetes entregados por el PO se conservan fuera del directorio servido. La PWA
(`index.html`, `manifest.webmanifest` y `sw.js`) está actualizada con identidad
Jade VI, caché `jade-vi-v7` y precarga de los recursos actuales (incluidos los
siete recursos nuevos v3: escena de portada día/noche, tres accesos y dos
mitades del pie, además de la fuente local Takashi Japan Demo para titulares y
los materiales de El duelo de `jv-38`),
sin `footer.webp` ni recursos externos; la comprobación
técnica de carga y offline se registra en [`verificacion.md`](verificacion.md).
La verificación visual completa, otros navegadores y la aceptación visual del
PO quedan pendientes. La dirección visual y los criterios de interfaz están en
[`DESIGN.md`](DESIGN.md).

### 7.8 Academia

Ocho lecciones tácticas de ajedrez 6×6 con demostración guiada y ejercicio
interactivo. Los contenidos y la lógica de validación de `jv-8` cubren el
tablero y las piezas, el desarrollo y el centro, el jaque y el jaque mate, y la
promoción y los finales, con posiciones y soluciones validadas contra el motor;
la ampliación `jv-61` añade el ataque doble, las clavadas y enfiladas, la
estructura de peones y la defensa y el contraataque, también verificados con el
motor; la presentación visual está implementada en `src/interfaz/academia/Academia.vue` (`jv-9`)
y refinada en `jv-56` (índice simplificado, cabecera interior compacta, lectura
en dos columnas con capitulares ilustradas E, U y C, taller en jade y dorado y
mensajes semánticos diferenciados, además de corrección de imprecisiones de los
textos didácticos verificada con el motor), y ampliada en `jv-61` a ocho
tratados con capitulares A, L, P y D. El estado de demostración y ejercicio
vive solo en memoria local, sin persistir progreso académico. Se ejecutó una
sesión compacta en Chromium headless en claro y oscuro y de 1440 a 320 px
([`verificacion.md`](verificacion.md), sección 34), y el PO revisó y aceptó
visualmente la distribución en dos columnas y las capitulares. Los
ejercicios tienen en cuenta la variante: usan `imperial`, `caballeria` y
`los-alamos`, y en esta última la promoción no admite alfil.

### 7.9 Portada, vistas y variantes en todas las capas

Vistas y navegación principal: Inicio, Jugar/Duelo, Academia, Progreso y
Configuración. El selector de variantes y el de color/figura aparecen en la
configuración y en la preparación de partida. La variante está presente en la
configuración inicial, las preferencias, el estado, el historial, la
persistencia, las estadísticas globales y por variante, los ejercicios de
Academia y la evaluación de logros cuando corresponda.

La portada (`jv-19`, refinada en `jv-26` y `jv-27`) presenta esta estructura:

1. Cabecera panorámica con los cinco paisajes v2, emblema independiente y
   navegación principal de jade; pulsar la cabecera navega a Inicio sin repetir
   paisaje.
2. Escena protagonista día/noche a ancho completo bajo la navegación, con
   contenido editorial HTML sobre veladuras localizadas: antetítulo «El Palacio
   de Jade», título «El arte del ajedrez en su forma esencial», descripción y
   acciones «Jugar ahora», «Entrar en la Academia», «Configurar partida» y
   «Continuar partida» (esta última solo cuando hay una partida recuperable),
   con iconos propios, tratamiento imperial, estados interactivos y una botonera
   común de rejilla adaptable.
3. Cuatro paneles de resumen con su medallón, título, descripción breve y acción
   hacia Configuración o Progreso: 3 variantes, 5 personalidades, 5 adversarios
   y 8 condecoraciones.
4. «Elige tu camino» con tres entradas ilustradas (Jugar, Academia, Progreso).
5. «Las variantes de Jade VI» con tres previsualizaciones reales de
   `TableroAjedrez` derivadas del catálogo y botón «Elegir en Configuración».
6. «Los protagonistas del duelo»: paneles de jade y cinabrio con las cinco
   personalidades humanas y los cinco adversarios, selección visible y acciones
   que abren Configuración reutilizando el estado existente.
7. «Biblioteca Imperial»: bloque editorial con la escena de biblioteca del tema,
   las ocho portadas de la Academia en dos filas de cuatro columnas, sin leyenda
   bajo cada imagen, y acceso directo a cada lección, además del botón «Entrar
   en la Academia».
8. La Vitrina de Honores en jade oscuro con marco dorado, ocho condecoraciones
   reales del personaje activo, titular y contador reforzados con el nombre del
   personaje y su subtítulo, y botón «Consultar mi progreso».
9. Pie ilustrado con dos recursos independientes, fundido sobre las
   ilustraciones laterales, texto HTML central, ornamento y adaptación móvil en
   ambos temas.

Los modos e instrucciones siguen en Configuración y en la preparación de
partida, que conserva la selección de variante, color, modo, personaje, rival y
ajustes; las selecciones de personaje y adversario se comparten entre la
portada y Configuración sin duplicar estado. La tipografía mantiene Takashi
Japan en titulares y leyendas, Niramit en prosa, botones y navegación, y KoHo en
estadísticas, notación y contadores; el tema oscuro usa laca con matiz sutil de
jade y el pie reduce su altura en escritorio sin deformar las ilustraciones.

Hay cinco personalidades humanas y cinco rivales (correspondientes a los
niveles) con arte local. La elección de personalidad no altera reglas,
dificultad ni variantes, pero cada personalidad acumula sus propias
condecoraciones evaluadas sobre su historial; se remite a los textos y retratos
aprobados sin introducir nombres nuevos desde este documento. La interfaz habla
de piezas, casillas, movimientos, capturas, turnos, jaque, jaque mate, tablas,
promoción, variante e historial.

## 8. Requisitos funcionales

El motor puro 6×6 está implementado en `jv-6`, la IA 6×6 en `jv-7`, el dominio,
la persistencia, la progresión y la Academia en `jv-8`, y la interfaz de Jade
VI en `jv-9`; su verificación se registra en
[`verificacion.md`](verificacion.md) y su contrato en
[`motor.md`](motor.md), [`ia.md`](ia.md) y [`dominio.md`](domain.md). Las
capacidades con verificación pendiente en navegador se declaran como tales en
la columna de estado, sin referencias a capas retiradas.

| ID | Requisito | Estado | Traza |
|---|---|---|---|
| RF-01 | Motor puro de ajedrez 6×6 con reglamento común y demostración de CA-01 a CA-20. | Implementado en `jv-6` (motor; CA-01 a CA-18 en su parte); CA-20 satisfecho por la IA en `jv-7`; CA-19 satisfecho por la persistencia en `jv-8` | [`rules-and-variants.md`](rules-and-variants.md), [`motor.md`](motor.md), [`dominio.md`](domain.md), [`verificacion.md`](verificacion.md) |
| RF-02 | Catálogo declarativo, tipado e inmutable con las tres variantes y sus posiciones exactas. | Implementado en `jv-6` (motor); previsualizaciones derivadas del catálogo implementadas en la interfaz en `jv-9` (`PreparacionPartida.vue`) | [`rules-and-variants.md`](rules-and-variants.md), [`motor.md`](motor.md), [`DESIGN.md`](DESIGN.md) |
| RF-03 | Tablero plano e inmutable de 36 celdas con índice `(rango - 1) * 6 + archivo`. | Implementado en `jv-6` (motor) | [`rules-and-variants.md`](rules-and-variants.md), [`motor.md`](motor.md) |
| RF-04 | Aplicación de RJ-01 a RJ-20, precedencia de motivos y estado terminal inmutable. | Implementado en `jv-6` (motor) | [`rules-and-variants.md`](rules-and-variants.md), [`motor.md`](motor.md) |
| RF-05 | Detección de posición muerta con alcance conservador y alcance expuesto. | Implementado en `jv-6` (motor, alcance conservador) | [`rules-and-variants.md`](rules-and-variants.md), [`dead-position-study.md`](dead-position-study.md), [`motor.md`](motor.md) |
| RF-06 | Selección de variante en configuración, preparación, preferencias, estado, historial y persistencia. | Implementado en `jv-8` en dominio, preferencias, instantánea, historial y estadísticas; selector visual implementado en `jv-9` en configuración y preparación (`PreparacionPartida.vue`) | [`rules-and-variants.md`](rules-and-variants.md), [`dominio.md`](domain.md), [`DESIGN.md`](DESIGN.md) |
| RF-07 | Selección de blancas, negras o aleatorio sin alterar que las blancas comienzan. | Implementado en `jv-8` en dominio y preferencias (blancas comienzan siempre); selector visual implementado en `jv-9` (`PreparacionPartida.vue`) | [`rules-and-variants.md`](rules-and-variants.md), [`dominio.md`](domain.md) |
| RF-08 | Cuatro modos de juego: clásica, rápida, mejor de tres y entrenamiento con deshacer. | Implementado en `jv-8` en dominio (modos, serie y deshacer); modos, serie y deshacer integrados en la interfaz en `jv-9` (`App.vue`), con pruebas unitarias y recorrido real parcial en Chromium headless; queda por completar la verificación en navegador | Sección 5 de este PRD, [`dominio.md`](domain.md) |
| RF-09 | Ayudas de dominio: sugerencia determinista, aviso de jaque/amenaza o captura inmediata y contabilización. | Implementado en `jv-8` en dominio (sugerencia, aviso y contadores); integración en la interfaz en `jv-9` (sugerencia por el gestor de la IA, aviso y contadores); la sesión real de Chromium headless cubrió la sugerencia por worker; queda por completar la verificación en navegador | Sección 5 de este PRD, [`dominio.md`](domain.md), [`ia.md`](ia.md) |
| RF-10 | IA local de cinco niveles en Web Worker con garantías de legalidad, promoción, presupuesto, cancelación y determinismo. | Implementado en `jv-7` (núcleo en `src/ia/`, worker y gestor en `src/interfaz/`; pruebas en Node); worker y gestor integrados en `App.vue` en `jv-9` con fuente `Worker` real y respaldo asíncrono sin `Worker`; jugada y sugerencia verificadas con Worker real en Chromium headless; quedan por verificar otros flujos, navegadores y la aceptación del PO | [`ia.md`](ia.md), [`verificacion.md`](verificacion.md), [`rules-and-variants.md`](rules-and-variants.md), CA-20 |
| RF-11 | Cinco personalidades y cinco rivales con arte local; la personalidad no altera reglas, dificultad ni variantes, pero acumula condecoraciones propias. | Implementado en `jv-9`: personalidades y rivales en la interfaz con arte recortado en `public/art/jade-vi/`; condecoraciones por personaje implementadas en `jv-88`; recorte realizado en `jv-5`; la personalidad no altera reglas, dificultad ni variantes; quedan por completar la verificación visual y la aceptación del PO | [`DESIGN.md`](DESIGN.md), [`art-inventory.md`](art-inventory.md) |
| RF-12 | Academia de ocho lecciones con demostración y ejercicio sin progreso persistido. | Implementado en `jv-8` (contenidos y lógica validados por el motor, sin persistencia); presentación visual en `src/interfaz/academia/Academia.vue` (`jv-9`, refinada en `jv-56` con corrección didáctica y capitulares); ampliada a ocho lecciones en `jv-61`; verificación en sesión compacta de Chromium headless y revisión visual del PO registradas en la sección 34 de `verificacion.md` | [`DESIGN.md`](DESIGN.md), [`dominio.md`](domain.md), sección 7.8 |
| RF-13 | Historial de partidas terminadas, estadísticas globales y por variante, filtros y paginación. | Implementado en `jv-8` (historial idempotente, estadísticas globales y por variante/nivel/modo, filtros y paginación); visualización en `VistaProgreso.vue` en `jv-9`; queda por completar la verificación visual en navegador | Sección 7.2, [`dominio.md`](domain.md) |
| RF-14 | Ocho logros objetivos por personaje evaluados desde el historial real de ese personaje, persistidos una vez y con variante cuando corresponda. | Implementado en `jv-8` (ocho logros existentes sin ampliar, persistidos y con estado conseguido/no conseguido); vitrina y detalle en `jv-9` (`VitrinaLogros.vue`, `MedallaLogro.vue`); condecoraciones por personaje en `jv-88` (`LogrosPorPersonaje`, historial filtrado por personaje, selector en Progreso y aviso con personaje); queda por completar la verificación visual en navegador | Sección 7.2, [`dominio.md`](domain.md) |
| RF-15 | Persistencia local versionada con claves `jade-vi.`, validación por forma y descarte aislado. | Implementado en `jv-8`; sin migración de claves `connect4.*` | [`rules-and-variants.md`](rules-and-variants.md), [`dominio.md`](domain.md), CA-19 |
| RF-16 | Instantánea reanudable con variante, disposición, turno, contador, apariciones, resultado, motivo y versión. | Implementado en `jv-8`: forma compacta reconstruida de forma determinista con el motor | [`rules-and-variants.md`](rules-and-variants.md), [`dominio.md`](domain.md), CA-19 |
| RF-17 | Interfaz accesible WCAG 2.2 AA objetivo, teclado, foco, anuncios y `prefers-reduced-motion`. | Implementado en `jv-9`: tablero por teclado, diálogos modales, región `aria-live`, foco visible y `prefers-reduced-motion`; la sesión real de Chromium headless verificó teclado básico del tablero; queda por completar la verificación en navegador, con lector de pantalla y en táctil real | [`accesibilidad.md`](accesibilidad.md), [`DESIGN.md`](DESIGN.md) |
| RF-18 | Interfaz monolingüe en castellano con diccionario único y tipado. | Implementado en `jv-9` en `src/interfaz/textos.ts`; pruebas unitarias en verde; queda por completar la verificación visual en navegador | [`verificacion.md`](verificacion.md) |
| RF-19 | Sonido sintetizado con Web Audio, opcional y con degradación sin fallo. | Implementado en `jv-9` en `src/interfaz/sonido.ts` (Web Audio sintetizado, creación perezosa y sin contexto si está desactivado); queda por verificar en navegador real | Sección 7.6, [`verificacion.md`](verificacion.md) |
| RF-20 | Dos temas equivalentes, arte local, tema claro «palacio de día» y oscuro «sala de laca». | Implementado en `jv-9`: tokens en `src/interfaz/tema.css`, dos temas equivalentes y arte local; contraste calculado sobre tokens y medido sobre el render final en `jv-23` en [`verificacion.md`](verificacion.md); queda por completar la aceptación visual del PO | [`DESIGN.md`](DESIGN.md), [`verificacion.md`](verificacion.md) |
| RF-21 | PWA offline cache-first con manifest, service worker e icono, sin recursos externos. | Implementado en `jv-9` y actualizado con la integración artística v2 y el refinamiento v3 (`jv-26`): `index.html`, `manifest.webmanifest`, `sw.js` con caché `jade-vi-v7` y precarga de los recursos actuales (siete recursos nuevos v3, la fuente Takashi Japan Demo, los materiales de El duelo de `jv-38` y sin `footer.webp`), y `public/favicon.svg`; pruebas unitarias en verde; la sesión real de Chromium headless verificó service worker activo y recarga offline; quedan por verificar otros flujos y navegadores | Sección 7.7, [`verificacion.md`](verificacion.md) |
| RF-22 | Portada editorial con escena protagonista, contenido HTML, botones refinados, indicadores, accesos, variantes, protagonistas, Biblioteca Imperial, vitrina y pie; vistas Inicio, Jugar/Duelo, Academia, Progreso y Configuración. | Implementado en `jv-9` en `src/interfaz/app/App.vue` y refinado en `jv-26` y `jv-27`; la sesión real de Chromium headless de `jv-27` verificó 1440, 1024, 768, 390 y 320 px en ambos temas sin desbordamiento; queda por completar la aceptación visual del PO | [`DESIGN.md`](DESIGN.md), sección 7.9, [`verificacion.md`](verificacion.md) |
| RF-23 | Variantes en estadísticas, Academia y logros; previsualizaciones derivadas del catálogo. | Implementado en `jv-8` en estadísticas por variante, Academia por variante y variante en el historial evaluado por los logros; previsualizaciones derivadas del catálogo implementadas en la interfaz en `jv-9` | [`rules-and-variants.md`](rules-and-variants.md), [`dominio.md`](domain.md), [`DESIGN.md`](DESIGN.md) |

## 9. Requisitos no funcionales

| ID | Requisito | Criterio observable | Traza |
|---|---|---|---|
| RNF-01 | Pureza y arquitectura | El motor no importa Vue, DOM, SVG, persistencia, reloj ni servicios externos; operaciones inmutables y deterministas; pruebas sin navegador. | CA-17, [`motor.md`](motor.md) |
| RNF-02 | Motor único | Una única implementación de reglas comunes; diferencias de variante solo como datos; sin plugins, DSL ni motores paralelos. | [`rules-and-variants.md`](rules-and-variants.md) |
| RNF-03 | Privacidad por diseño | Sin cuentas, red, cookies, telemetría, publicidad ni LLM; datos solo en almacén local. | [`rules-and-variants.md`](rules-and-variants.md), sección 7.3 |
| RNF-04 | Accesibilidad | Objetivo WCAG 2.2 AA con teclado, foco visible, anuncios accesibles, no dependencia exclusiva del color y movimiento reducido. | [`accesibilidad.md`](accesibilidad.md) |
| RNF-05 | Idioma | Interfaz y documentación vigente en castellano; diccionario único y tipado en la implementación. | Sección 7.5 |
| RNF-06 | Recursos locales y PWA | Funcionamiento offline cache-first; sin CDN ni descargas externas en ejecución. | Sección 7.7, [`verificacion.md`](verificacion.md) |
| RNF-07 | Dependencias mínimas | Vue 3 con Options API, TypeScript, Vite y Vitest; sin dependencias innecesarias. | `package.json`, [`verificacion.md`](verificacion.md) |
| RNF-08 | Integridad de datos | Registros corruptos o incompatibles se descartan de forma aislada sin alterar el resto; datos externos inválidos se rechazan. | CA-19, [`rules-and-variants.md`](rules-and-variants.md) |
| RNF-09 | Degradación del sonido | Si no hay Web Audio, la aplicación sigue funcionando sin error. | Sección 7.6 |
| RNF-10 | Evidencia experimental | No se afirma equilibrio ni superioridad de variantes sin muestra e intervalos conforme al plan progresivo. | [`variant-evaluation-plan.md`](variant-evaluation-plan.md) |
| RNF-11 | Verificación honesta | Lo no verificado o no implementado se declara abierto; el contraste calculado sobre tokens, la puerta de `jv-9`, las sesiones reales en Chromium headless y la medición de contraste sobre el render final de `jv-23` se registran en `docs/verificacion.md`; quedan por completar el lector de pantalla, el táctil real, otros navegadores y la aceptación del PO. | [`verificacion.md`](verificacion.md) |

## 10. Criterios de aceptación medibles

| ID | Criterio observable | Demostración prevista |
|---|---|---|
| AC-01 | La documentación vigente de producto identifica Jade VI — Ajedrez 6×6, no describe otro juego ni su estética, y recoge la especificación normativa aprobada. | Revisión de este PRD, [`DESIGN.md`](DESIGN.md) y [`rules-and-variants.md`](rules-and-variants.md). |
| AC-02 | El catálogo contiene las tres variantes `imperial`, `caballeria` y `los-alamos`, con `imperial` predeterminada, filas principales y promociones autorizadas exactas y posiciones iniciales exactas. | Prueba unitaria del catálogo (CA-01, CA-16). |
| AC-03 | El motor cumple RJ-01 a RJ-20 y demuestra los criterios CA-01 a CA-20, incluidos precedencia de motivos y posición muerta conservadora. | Batería de pruebas del motor y guarda de arquitectura (CA-01 a CA-18); registro en [`verificacion.md`](verificacion.md). |
| AC-04 | Los cuatro modos de juego, las ayudas y el deshacer de entrenamiento se comportan según la sección 5. | Lógica de dominio con pruebas en `jv-8` e integración en la interfaz en `jv-9` (`App.vue`, `PreparacionPartida.vue`); pruebas unitarias en verde; la sesión real de Chromium headless cubrió una partida y una sugerencia; queda por completar la verificación en navegador. |
| AC-05 | La IA de cinco niveles cumple legalidad, promoción autorizada, respeto de terminales y variante, presupuestos, cancelación con descarte y determinismo con semilla. | Implementado en `jv-7` en Node con CA-20 satisfecho; worker y gestor integrados en `App.vue` en `jv-9`; la sesión real de Chromium headless verificó jugada y sugerencia con Worker real; quedan por verificar otros flujos, navegadores y la aceptación del PO. Pruebas de IA y registro en [`verificacion.md`](verificacion.md). |
| AC-06 | La persistencia versionada conserva o reconstruye de forma determinista el estado reglamentario, usa claves `jade-vi.` y descarta registros corruptos o incompatibles de forma aislada. | Implementado en `jv-8`; pruebas de ida y vuelta, reconstrucción y datos inválidos (CA-19) en verde; consumo desde la interfaz en `jv-9`; la sesión real de Chromium headless recuperó la partida tras recargar; queda por verificar la persistencia real persistente y los registros corruptos en navegador. |
| AC-07 | La Academia imparte ocho lecciones con demostración y ejercicio, sin persistir progreso académico. | Contenidos y lógica con pruebas en `jv-8` y ampliación a ocho lecciones en `jv-61`; presentación y estado en memoria en `src/interfaz/academia/Academia.vue` en `jv-9`; queda por completar la verificación visual en navegador. |
| AC-08 | El historial, las estadísticas globales y por variante y los ocho logros por personaje se derivan solo de partidas reales y no inventan ceros ni datos. | Implementado y probado en `jv-8`; visualización en `VistaProgreso.vue` y `VitrinaLogros.vue` en `jv-9`; condecoraciones por personaje en `jv-88`; queda por completar la verificación visual en navegador. |
| AC-09 | La interfaz cumple los objetivos de accesibilidad de la sección 7.4 y la dirección visual de [`DESIGN.md`](DESIGN.md). | Implementado en `jv-9` (tablero por teclado, diálogos modales, `aria-live`, foco visible y `prefers-reduced-motion`); contraste calculado sobre tokens y medido sobre el render final en `jv-23` en [`verificacion.md`](verificacion.md); las sesiones reales de Chromium headless verificaron teclado básico del tablero, responsive en 1440/1024/768/390/320 px, movimiento reducido y ausencia de desbordamiento; quedan por verificar el lector de pantalla, el táctil real, otros navegadores y la aceptación visual del PO. |
| AC-10 | La PWA funciona offline cache-first con recursos locales y sin peticiones externas en ejecución. | Implementado en `jv-9` con manifest, service worker `jade-vi-v1` y recursos locales; pruebas unitarias en verde; la sesión real de Chromium headless verificó service worker activo, 22 peticiones locales sin externas y recarga offline con título, h1 y 36 botones desde caché; quedan por verificar otros flujos y navegadores. |
| AC-11 | No se declara equilibrio ni superioridad de ninguna variante sin evidencia experimental conforme a fases, muestra e intervalos de [`variant-evaluation-plan.md`](variant-evaluation-plan.md). | Revisión documental y de informes; las afirmaciones de equilibrio quedan prohibidas sin datos ejecutados. |
| AC-12 | Toda capacidad no implementada o no verificada se declara pendiente; no se presentan resultados de pruebas no ejecutados. | Revisión de este PRD, [`DESIGN.md`](DESIGN.md) y [`verificacion.md`](verificacion.md). |
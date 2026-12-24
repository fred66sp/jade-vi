# Motor de ajedrez 6×6 de Jade VI

Contrato de referencia e implementación del motor puro de ajedrez 6×6 de Jade
VI. El motor está implementado en `src/motor/` desde la tarea `jv-6`; este
documento describe el contrato público que exponen sus módulos (`index.ts`,
`tipos.ts`, `catalogo.ts`, `posicion.ts`, `ataques.ts` y `reglas.ts`) y sigue
siendo el contrato de referencia para las capas que lo consumen. No sustituye al
reglamento ni reproduce su código.

La fuente normativa del reglamento y del catálogo es
[`rules-and-variants.md`](rules-and-variants.md); este documento describe cómo
se estructura el motor para cumplirla sin contradecirla. Ante cualquier duda de
reglas, prevalece `rules-and-variants.md`.

## 1. Frontera y pureza

- El motor es un único módulo puro de ajedrez 6×6, independiente de Vue, DOM,
  SVG, persistencia, reloj, red y servicios externos.
- No conoce ni importa la interfaz, la IA, el dominio, la persistencia ni
  ningún Web Worker. Interfaz, IA y Academia consumen el mismo motor.
- Todas sus operaciones son deterministas e inmutables: reciben datos, no
  modifican sus entradas y devuelven datos nuevos.
- Existe una única implementación de las reglas comunes para las tres
  variantes. Las diferencias entre variantes se expresan solo como datos del
  catálogo; no hay plugins, lenguajes específicos de dominio, motores paralelos
  ni abstracciones especulativas.
- El motor se prueba en Node sin navegador.

El motor Connect 4 heredado se conserva sin cambios en `src/motor/heredado/`.
Solo lo consume la interfaz heredada (y sus capas antiguas aisladas en
`src/*/heredado/`), que siguen siendo Connect IV hasta `jv-9`. La IA 6×6 de
`jv-7`, el dominio, la persistencia, la progresión y la Academia de `jv-8`
consumen el motor nuevo. La base heredada de la IA se conserva separada en
`src/ia/heredado/` y `src/interfaz/heredado/`. No es un adaptador ni una
segunda implementación de Jade VI: es una separación transitoria para no romper
la puerta de verificación mientras se sustituye la interfaz.

## 2. Representación del tablero

- El tablero es un modelo plano, serializable e inmutable de **36 celdas**
  (6 archivos por 6 rangos).
- Cada celda es vacío (`null`) o una pieza con tipo (`R`, `N`, `B`, `Q`, `K`,
  `P`) y color (`blancas` o `negras`); los tipos públicos son `Bando`,
  `TipoPieza`, `Pieza`, `Celda` y `Tablero`.
- Convención de índice acordada en `rules-and-variants.md` (§2.3): fila 0 =
  rango 1, fila 5 = rango 6, columna 0 = archivo `a`, columna 5 = archivo `f`;
  índice `(rango - 1) * 6 + archivo`, con valores `0`–`35`.
- El tablero no tiene casillas fuera de los límites: todo movimiento que salga
  del tablero es inválido.
- La disposición inicial de cada variante se deriva del catálogo y conserva la
  fila principal de ambos bandos en el mismo orden `a`–`f`, sin reflejo lateral.

## 3. Catálogo de variantes

El catálogo es declarativo, tipado e inmutable, con identificadores estables.
Las diferencias entre variantes son solo datos: fila principal y piezas de
promoción autorizadas. `VARIANTES` está congelado, `VARIANTE_PREDETERMINADA` es
`imperial`, `esVarianteId` reconoce los identificadores válidos y `varianteDe`
devuelve la variante correspondiente.

| Identificador | Nombre | Fila principal a–f | Promoción autorizada | Posición inicial exacta |
|---|---|---|---|---|
| `imperial` | Imperial (predeterminada) | `RNBQKR` | `Q`, `R`, `B`, `N` | `rnbqkr/pppppp/6/6/PPPPPP/RNBQKR` |
| `caballeria` | Caballería | `RNBQKN` | `Q`, `R`, `B`, `N` | `rnbqkn/pppppp/6/6/PPPPPP/RNBQKN` |
| `los-alamos` | Los Álamos | `RNQKNR` | `Q`, `R`, `N` | `rnqknr/pppppp/6/6/PPPPPP/RNQKNR` |

Condiciones del catálogo:

- Blancas en rangos 1 y 2, con seis peones en el rango 2; negras en rangos 5 y
  6, con seis peones en el rango 5; rangos 3 y 4 vacíos.
- Las blancas comienzan siempre (RJ-03). Elegir blancas, negras o color
  aleatorio no altera esa regla.
- Un identificador de variante desconocido se rechaza en la validación de datos
  externos (RJ-20).
- Las previsualizaciones de la interfaz se derivarán del catálogo real; no se
  duplican posiciones iniciales fuera de él.

## 4. Estado de partida

El estado (`EstadoPartida`) es plano y serializable, y contiene:

- **Variante**: identificador inmutable fijado al crear la partida (RJ-20).
- **Disposición**: tablero plano de 36 celdas.
- **Turno**: bando al que corresponde mover (`blancas` o `negras`).
- **Contador de medios movimientos**: entero que empieza en 0 en la posición
  inicial (RJ-16).
- **Apariciones**: registro de claves de posición (tablero y bando a mover, sin
  contador) con su número de apariciones, necesario para la triple repetición
  (RJ-15).
- **Historial**: secuencia de `Movimiento` canónicos (`desde`, `hasta`,
  `promocion`) aplicados legalmente, suficiente para reconstruir la partida.
  Los estados de partida y de persistencia se construyen desde la posición
  inicial; `crearEstadoDesdePosicion` es un constructor de posiciones de
  prueba o puzzle con historial vacío y no una instantánea persistible.
- **Terminación**: `null` mientras la partida está en curso; `{ resultado,
  motivo }` cuando ha terminado.
- **Derechos de enroque y captura al paso**: no existen y el estado no los
  contiene (RJ-08, RJ-09).

La persistencia debe conservar o reconstruir de forma determinista la variante,
la disposición, el bando a mover, el contador de medios movimientos, el registro
de apariciones (o su reconstrucción desde el historial), el resultado y motivo
de terminación y la versión del formato; no se duplican datos reconstruibles
desde el historial.

## 5. Contrato público del motor

`src/motor/index.ts` es la superficie pública; los consumidores importan desde
ella y no desde módulos internos.

### 5.1 Tipos y catálogo

`Bando` (`"blancas" | "negras"`), `TipoPieza` (`"R" | "N" | "B" | "Q" | "K" |
"P"`), `Pieza`, `Celda`, `Tablero`, `PiezaPromocion` (`"Q" | "R" | "B" | "N"`),
`Movimiento`, `MotivoTerminacion`, `ResultadoPartida`, `Terminacion`,
`EstadoPartida`; `VarianteId`, `Variante`, `VARIANTES`,
`VARIANTE_PREDETERMINADA`, `esVarianteId` y `varianteDe`.

### 5.2 Posición y serialización

- `indiceDeCasilla("a1")` devuelve el índice o `null`; `casillaDeIndice` hace lo
  inverso.
- `serializarTablero` produce la notación de posición sin sufijo de turno;
  `serializarPosicion` y `clavePosicion` añaden ` w` o ` b` según el bando a
  mover. La notación es la de `rules-and-variants.md` (§2.2): filas del rango 6
  al 1 separadas por `/`, mayúsculas para blancas, minúsculas para negras y
  dígitos para casillas vacías consecutivas; no incluye enroque, captura al paso
  ni contadores.
- `parsearPosicion` acepta el sufijo de turno opcional (blancas por defecto) y
  valida forma, un rey por bando, ausencia de peones en los rangos 1 y 6 y que el
  bando que acaba de mover no esté en jaque; devuelve `null` si algo no encaja.

### 5.3 Creación, consulta y transiciones

- `crearEstadoInicial(variante = "imperial")` crea la posición inicial del
  catálogo con blancas a mover, contador 0, una aparición de la posición inicial
  y la terminación evaluada.
- `crearEstadoDesdePosicion(variante, posicion, opciones?)` acepta una posición
  serializada o `{ tablero, turno }` y opciones opcionales `mediosMovimientos` y
  `apariciones`; rechaza variante desconocida, posiciones inválidas, piezas
  incompatibles con la variante (por ejemplo alfil en `los-alamos`) y opciones
  inválidas, y calcula la terminación con `evaluarTerminacion`. Deja el
  historial vacío: es un constructor de posiciones de prueba, fixtures o
  puzzles, no una instantánea persistible; `validarEstadoExterno` rechaza sus
  estados porque no son reconstruibles desde la posición inicial. Para
  persistencia o reanudación deben usarse estados con historial coherente
  construidos desde `crearEstadoInicial`.
- `movimientosLegales(estado)` enumera las jugadas legales del bando a mover;
  devuelve una lista vacía si la partida ya tiene terminación; cada promoción
  autorizada es una jugada distinta; nunca genera una captura del rey.
- `casillasAtacadas(tablero, porBando)` aplica la definición FIDE 3.1.3
  (también atacan las piezas clavadas), en orden ascendente y sin repeticiones.
- `estaEnJaque`, `esJaqueMate` y `esAhogado` consultan el estado según
  `rules-and-variants.md` (RJ-11 a RJ-14).
- `evaluarTerminacion(estado)` devuelve la terminación que corresponde o `null`,
  con independencia de `estado.terminacion` y con la precedencia de la sección 7.
- `aplicarMovimiento(estado, movimiento)` devuelve `{ ok: true, estado }` con un
  estado nuevo, o `{ ok: false, motivo }` con uno de `entrada_invalida`,
  `partida_terminada`, `jugada_ilegal` o `promocion_invalida`. Una transición
  rechazada no altera el estado ni consume turno.
- `abandonar(estado, bando)` aplica el abandono (RJ-18) con el mismo tipo de
  resultado: derrota del bando que abandona y rechazo si la partida ya terminó.
- `esPosicionMuerta(tablero)` y `ALCANCE_POSICION_MUERTA` (`descripcion` y
  `combinaciones`, congelado) exponen la detección conservadora de la sección 9.

### 5.4 Generación de jugadas legales y capturas

El generador cubre, en cada variante, exactamente los movimientos admitidos por
`rules-and-variants.md`:

- Movimientos tradicionales de torre, caballo, alfil, dama, rey y peón en 6×6.
- Peones de una sola casilla, sin avance doble inicial y sin captura al paso
  (RJ-06, RJ-07, RJ-08).
- Sin enroque (RJ-09).
- Promoción obligatoria e inmediata al alcanzar la última fila, avanzando o
  capturando, restringida a las piezas autorizadas por la variante (RJ-10). Cada
  pieza autorizada es una jugada distinta en la enumeración legal. Sin elección
  o con pieza no autorizada, la jugada es inválida. No se promociona a rey ni a
  peón y se permiten varias piezas iguales.
- Una jugada legal no puede dejar al propio rey en jaque (RJ-11).
- El ataque se calcula según FIDE 3.1.3: una pieza ataca las casillas que podría
  capturar según su movimiento y captura, aunque esté clavada o aunque moverla
  dejara a su propio rey en jaque. Los reyes atacan las casillas adyacentes, por
  lo que dos reyes no pueden quedar adyacentes.
- No se captura al rey (RJ-12): ninguna jugada generada ni aplicada retira el
  rey del tablero.
- El ahogado y el jaque mate se detectan antes de cualquier captura del rey.

## 6. Jaque, jaque mate y ahogado

- Una posición está en jaque cuando el rey del bando a mover está atacado.
- Jaque mate (RJ-13): el bando a mover está en jaque y no tiene ninguna jugada
  legal. Pierde el bando que recibe el jaque mate.
- Ahogado (RJ-14): el bando a mover no está en jaque y no tiene ninguna jugada
  legal. La partida termina en tablas.

## 7. Terminación, precedencia y motivos

Tras cada jugada legal, si la partida no había terminado, el evaluador de
terminación comprueba en este orden:

1. `jaque_mate` → gana el bando que lo da;
2. `ahogado` → tablas;
3. `posicion_muerta` demostrada → tablas;
4. `triple_repeticion` → tablas;
5. `cien_medios_movimientos` → tablas.

Cuando varias condiciones de tablas coinciden se informa el motivo de mayor
prioridad; el jaque mate prevalece siempre sobre cualquier condición de tablas
alcanzada en la misma jugada. Los motivos de terminación quedan enumerados
exactamente como: `jaque_mate`, `ahogado`, `triple_repeticion`,
`cien_medios_movimientos`, `posicion_muerta`, `abandono`.

Reglas de estado terminal:

- El abandono de cualquiera de los dos bandos mientras la partida está en curso
  implica derrota de quien abandona, con motivo `abandono` (RJ-18).
- Tras cualquier terminación no se acepta ninguna jugada nueva y el estado
  terminal y su resultado no cambian (RJ-19).
- Una jugada inválida o rechazada no consume turno ni modifica el estado.

## 8. Triple repetición y contador de 100 medios movimientos

- **Triple repetición (RJ-15)**: la clave de posición es la disposición
  completa de las piezas más el bando al que corresponde mover. No incluye
  derechos de enroque ni casilla al paso (no existen) ni el contador de medios
  movimientos. La posición inicial cuenta como primera aparición; cada posición
  legal tras una jugada cuenta una aparición. Cuando la misma clave aparece por
  tercera vez, no necesariamente consecutiva, la partida termina automáticamente
  en tablas.
- **100 medios movimientos (RJ-16)**: el contador empieza en 0. Tras cada jugada
  legal, una captura o un movimiento de peón (incluida la promoción) lo
  reinician a 0; en otro caso se incrementa en 1. Al llegar a 100, la partida
  termina automáticamente en tablas, salvo que esa misma jugada dé jaque mate.

## 9. Posición muerta

La definición teórica de RJ-17 es la posición en la que ningún bando puede
alcanzar un jaque mate mediante ninguna secuencia de movimientos legales.

El alcance implementado es **conservador, correcto pero incompleto**: el motor
solo declara tablas por posición muerta cuando dispone de evidencia suficiente
de que ningún bando puede alcanzar el jaque mate; no declara tablas en las
posiciones que no puede probar y no presenta una aproximación heurística como
detección exhaustiva.

`ALCANCE_POSICION_MUERTA` expone la descripción y las combinaciones declaradas
muertas, todas sin peones y limitadas a las demostradas en
[`dead-position-study.md`](dead-position-study.md):

- `K` vs `K`;
- `K+B` vs `K`;
- `K+N` vs `K`;
- `K+B` vs `K+B` con alfiles en casillas del mismo color;
- `K+B+B` vs `K` con los dos alfiles en casillas del mismo color.

El conjunto es cerrado bajo capturas posteriores porque no hay peones y, por
tanto, no hay promociones. Quedan fuera de su alcance las posiciones con peones,
las combinaciones que admiten jaque mate en abstracto y las posiciones muertas
posicionales no probadas; no se hace búsqueda general de alcanzabilidad. La
evidencia reproducible está en [`dead-position-study.md`](dead-position-study.md)
y [`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs); el script
no forma parte del motor de producción.

## 10. Serialización y validación de entradas

- La posición serializada usa la notación de `rules-and-variants.md` (§2.2):
  filas del rango 6 al 1 separadas por `/`, mayúsculas para blancas,
  minúsculas para negras, dígitos para casillas vacías consecutivas y sufijo
  ` w` o ` b` para el bando a mover cuando el caso lo necesite.
- La notación no incluye campos de enroque, captura al paso ni contadores.
- Todo dato externo (persistencia, posición serializada, variante, jugada o
  elección de promoción) se valida por forma y por reglas antes de aceptarse.
- `parsearPosicion` valida la forma y coherencia de la posición;
  `crearEstadoDesdePosicion` valida variante, compatibilidad de piezas y
  opciones, y produce estados de posición no persistibles; `validarEstadoExterno(entrada: unknown)` valida la forma del estado y
  lo reconstruye aplicando el historial desde la posición inicial de la variante,
  comparando tablero, turno, contador de medios movimientos, apariciones y
  terminación. En una partida no terminal reconstruida acepta únicamente un
  abandono coherente; rechaza variante desconocida, entradas mal formadas e
  incoherencias sin mutar la entrada.
- Se rechazan: variante desconocida, versión de formato desconocida o
  incompatible, jugada sobre partida terminada, promoción no autorizada y
  jugada ilegal. El rechazo no altera el resto de registros.
- Las transiciones del motor son totales en el sentido de contrato: una entrada
  inválida se rechaza de forma explícita y nunca produce un estado parcial.

## 11. Criterios de aceptación e invariantes

Los criterios verificables del motor son **CA-01 a CA-20** de
`rules-and-variants.md` (§8). Este contrato los referencia sin reproducirlos. En
la parte correspondiente al motor se cubren CA-01 a CA-18:

- CA-01 a CA-02: catálogo, posiciones iniciales exactas y conteo de jugadas
  legales iniciales (8 en `imperial`, 9 en `caballeria`, 10 en `los-alamos`).
- CA-03 a CA-07: generación de movimientos y capturas, ausencia de enroque y de
  avance doble o captura al paso, promoción, ataque según FIDE 3.1.3 y
  legalidad del rey con el fixture de pieza clavada.
- CA-08: jaque mate y ahogado.
- CA-09 a CA-12: triple repetición, contador de 100 medios movimientos,
  posición muerta, precedencia y enumeración de motivos.
- CA-13 a CA-15: inmutabilidad terminal, abandono e inmutabilidad de variante.
- CA-16: el catálogo y su derivación están en el motor; las previsualizaciones
  en la interfaz quedan pendientes de `jv-9`.
- CA-17: pureza, arquitectura y pruebas sin navegador.
- CA-18: el primer turno de las blancas está en el motor; la elección de color
  corresponde al dominio y a la interfaz.

CA-19 y CA-20 no quedan satisfechos por el motor por sí solo: el motor aporta la
serialización, la clave de posición, el registro de apariciones y la validación
de estado para la persistencia, y el contrato de movimientos legales y
promociones para la IA. CA-20 queda satisfecho por la IA implementada en `jv-7`
y CA-19 por la persistencia implementada en `jv-8`
(ver [`ia.md`](ia.md), [`dominio.md`](domain.md) y
[`verificacion.md`](verificacion.md)).

## 12. Pruebas sin navegador y guarda de arquitectura

- La batería del motor se ejecuta con Vitest en Node, sin navegador, sin Vue y
  sin persistencia.
- `src/motor/jade.test.ts`, `src/motor/partidas.test.ts` y
  `src/motor/perft.test.ts` cubren las reglas, los fixtures de
  `rules-and-variants.md`, partidas completas de las tres variantes con semillas
  fijas y la comparación de perft.
- La evidencia independiente de perft está en
  [`evidence/perft-6x6.mjs`](evidence/perft-6x6.mjs); no importa `src/` y genera
  sus jugadas desde el reglamento. Con profundidad 4 observa: `imperial`
  d1=8, d2=64, d3=668, d4=7022; `caballeria` d1=9, d2=81, d3=921, d4=10557;
  `los-alamos` d1=10, d2=100, d3=1212, d4=14332.
- La evidencia de rendimiento del motor está en
  [`evidence/motor-throughput-6x6.mjs`](evidence/motor-throughput-6x6.mjs), que
  importa `src/motor/index.ts` y mide perft de profundidad 3 y coste de
  enumeración y aplicación de jugadas en apertura, medio juego y final de las
  tres variantes.
- La guarda de arquitectura de `src/arquitectura.test.ts` comprueba que el
  motor nuevo solo importa módulos relativos del propio motor, no importa
  `heredado`, no usa APIs de navegador, reloj, red ni azar global, y que las
  variantes solo aparecen como datos en el catálogo, sin motores paralelos.
- Las pruebas y la evidencia no cubren las capas futuras ni sustituyen la
  verificación del dominio, la persistencia o la interfaz.

### 12.1 Cambios de robustez y rendimiento en `jv-7`

Aunque el contrato público y la semántica del motor no cambian, `jv-7` añadió
tres mejoras verificadas:

- `esTableroForma` exige las 36 posiciones propias (`Object.hasOwn`) y rechaza
  tableros dispersos; hay regresión con `crearEstadoDesdePosicion`,
  `validarEstadoExterno` y `esPosicionMuerta`.
- Las pruebas de equivalencia de `casillasAtacadas` y `estaCasillaAtacada`
  cubren 7 posiciones representativas y partidas deterministas (semillas 1 y
  42, 24 plies) de las tres variantes.
- Se añadió una comprobación interna de existencia de jugada legal con salida
  temprana, usada por `evaluarTerminacion`, `esJaqueMate` y `esAhogado`, sin
  cambiar API ni semántica. En medio juego, `aplicarMovimiento` pasó de
  12–15 µs/op a ~4,6–5,1 µs/op y perft de profundidad 3 de ~2,1–2,5 ms a
  1,3–1,9 ms. Perft se conserva exacto: `imperial` 8/64/668/7022, `caballeria`
  9/81/921/10557, `los-alamos` 10/100/1212/14332.

## 13. Complejidad

- El tablero tiene 36 celdas fijas; las consultas sobre celdas y la aplicación
  de una jugada tienen coste acotado por el tamaño constante del tablero.
- La generación de jugadas legales y la detección de jaque recorren como máximo
  las 36 celdas y las direcciones de cada pieza. Las consultas de existencia de
  jugada legal tienen salida temprana.
- La validación de una jugada comprueba la legalidad y el ataque sin depender
  del historial completo; la triple repetición se resuelve sobre la clave de
  posición y el registro de apariciones.
- La detección de posición muerta se limita a la evidencia disponible sin
  búsqueda exhaustiva general.

## 14. Referencias

- Reglamento común, catálogo de variantes y CA-01 a CA-20:
  [`rules-and-variants.md`](rules-and-variants.md).
- Plan de evaluación experimental: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md).
- Evidencia de perft: [`evidence/perft-6x6.mjs`](evidence/perft-6x6.mjs).
- Evidencia de rendimiento: [`evidence/motor-throughput-6x6.mjs`](evidence/motor-throughput-6x6.mjs).
- Contrato de la IA: [`ia.md`](ia.md).
- Producto y diseño: [`PRD.md`](PRD.md) y [`DESIGN.md`](DESIGN.md), en lo que no
  contradigan `rules-and-variants.md`.

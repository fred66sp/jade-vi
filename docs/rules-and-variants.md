# Reglas y variantes de Jade VI

Especificación normativa de Jade VI, aceptada por el responsable de producto
(PO) el 2026-12-24. Estado: vigente y vinculante para la implementación del
motor. Las decisiones aceptadas figuran en la sección 7.1. No describe un motor
implementado.

## 1. Alcance

Jade VI es un producto de ajedrez sobre tablero de 6 × 6 con variantes
seleccionables, inspirado en palacios de la China imperial. Este documento fija:

- el reglamento común de la partida;
- el catálogo de variantes de la primera versión y sus posiciones iniciales;
- el contraste documental de la variante Los Álamos;
- las implicaciones funcionales del catálogo;
- los casos límite y las decisiones aceptadas;
- los criterios de aceptación verificables del futuro motor.

La documentación heredada del repositorio no forma parte de esta especificación
y no se traslada a Jade VI.

## 2. Notación y convenciones

### 2.1 Coordenadas y piezas

- El tablero tiene 6 columnas llamadas archivos `a`–`f`, de izquierda a derecha
  para quien mira desde el lado de las blancas, y 6 filas llamadas rangos
  `1`–`6`, de abajo arriba. El rango 1 es el lado de las blancas y el rango 6 el
  de las negras.
- Notación de piezas: `R` torre, `N` caballo, `B` alfil, `Q` dama, `K` rey,
  `P` peón. Mayúsculas para las blancas; minúsculas para las negras.
- Las filas principales de ambos bandos mantienen el mismo orden de columnas
  `a`–`f`: las negras no están reflejadas lateralmente en la fila principal.
- Las blancas ocupan inicialmente los rangos 1 y 2; las negras, los rangos 5
  y 6. Cada bando tiene seis peones en su segunda fila (blancas en el rango 2,
  negras en el rango 5). Los rangos 3 y 4 empiezan vacíos.
- Las blancas comienzan siempre la partida.

### 2.2 Notación de posición

Para que las posiciones iniciales y los casos de prueba sean inequívocos se usa
la siguiente notación de posición:

1. Las filas se escriben del rango 6 al rango 1, separadas por `/`.
2. Las piezas blancas se escriben en mayúscula (`K`, `Q`, `R`, `B`, `N`, `P`) y
   las negras en minúscula (`k`, `q`, `r`, `b`, `n`, `p`).
3. Cada dígito `1`–`6` cuenta casillas vacías consecutivas dentro de la fila.
4. El bando al que corresponde mover se indica aparte con el sufijo ` w`
   (blancas) o ` b` (negras) cuando el caso lo necesite; en las posiciones
   iniciales se omite porque RJ-03 fija que comienzan las blancas.
5. No se usan campos de enroque, captura al paso ni contadores: son campos de
   la notación FEN completa que no aplican a Jade VI y no forman parte de esta
   notación.

Orientación del tablero (las blancas abajo):

```text
rango 6  a6 b6 c6 d6 e6 f6
rango 5  a5 b5 c5 d5 e5 f5
rango 4  a4 b4 c4 d4 e4 f4
rango 3  a3 b3 c3 d3 e3 f3
rango 2  a2 b2 c2 d2 e2 f2
rango 1  a1 b1 c1 d1 e1 f1
          a  b  c  d  e  f
```

### 2.3 Convención de índice del tablero

Convención de representación para el futuro motor, no regla de juego:

- El tablero es una colección plana e inmutable de 36 celdas.
- Fila 0 = rango 1; fila 5 = rango 6. Columna 0 = archivo `a`; columna 5 =
  archivo `f`.
- Índice de una casilla: `(rango - 1) * 6 + archivo`, con valores `0`–`35`.

Esta convención es coherente con el principio del proyecto de tablero plano e
inmutable.

## 3. Reglamento común (RJ-01 a RJ-20)

Los veinte requisitos siguientes son el reglamento común aprobado. Cada uno se
reproduce y se desarrolla de forma implementable. Las aclaraciones marcadas como
«interpretación normativa» fueron confirmadas por el PO.

### 3.1 Tablero y turnos

**RJ-01.** El tablero tiene 6 × 6 casillas, 36 en total.

Cada casilla se identifica por archivo (`a`–`f`) y rango (`1`–`6`). No hay
casillas fuera del tablero: todo movimiento que salga de los límites es
inválido.

**RJ-02.** Las coordenadas son archivos `a`–`f` y rangos `1`–`6`.

**RJ-03.** Las blancas comienzan siempre.

La elección de color del jugador (blancas, negras o color aleatorio) no altera
esta regla: en toda partida el primer turno pertenece a las blancas.

**RJ-04.** Los turnos son alternos y cada turno comprende un único movimiento.

El bando al que corresponde mover cambia tras cada jugada legal. Una jugada
inválida o rechazada no consume turno ni cambia el estado.

### 3.2 Movimientos y capturas

**RJ-05.** Los movimientos y las capturas son los tradicionales del ajedrez,
con las restricciones y ausencias que fijan RJ-06 a RJ-09 y RJ-11.

Movimiento de cada pieza en 6 × 6:

- **Torre (`R`)**: cualquier número de casillas en horizontal o vertical, sin
  saltar piezas.
- **Alfil (`B`)**: cualquier número de casillas en diagonal, sin saltar piezas.
  No existe en la variante `los-alamos`.
- **Dama (`Q`)**: combina el movimiento de torre y el de alfil, sin saltar
  piezas.
- **Caballo (`N`)**: salto en L de dos casillas en un eje y una en el otro;
  salta sobre piezas intermedias.
- **Rey (`K`)**: una casilla en cualquier dirección.
- **Peón (`P`)**: avanza una casilla hacia delante en línea recta si la casilla
  de destino está vacía; captura una casilla en diagonal hacia delante si la
  casilla de destino está ocupada por una pieza enemiga.

Reglas comunes de movimiento y captura:

- Ninguna pieza puede moverse a una casilla ocupada por una pieza de su color.
- Una pieza enemiga situada en la casilla de destino es capturada y retirada del
  tablero.
- El rey nunca se captura (RJ-12); una jugada contra el rey no es una captura
  válida sino un jaque.
- Los peones blancos avanzan hacia el rango creciente (de la fila 2 a la 6) y
  promocionan al alcanzar el rango 6. Los peones negros avanzan hacia el rango
  decreciente (de la fila 5 a la 1) y promocionan en el rango 1.
- Ningún peón retrocede ni captura hacia atrás.

**RJ-06.** Los peones avanzan una sola casilla, incluso en su primer movimiento.

No existe avance doble inicial para ningún peón y ningún bando puede jugarlo.
Un intento de avance de dos casillas se rechaza por inválido.

**RJ-07.** Los peones capturan una casilla en diagonal hacia delante.

La captura exige que la casilla diagonal de destino esté ocupada por una pieza
enemiga. Si está vacía, la captura no es legal.

**RJ-08.** No existe la captura al paso.

Ningún peón puede capturar en una casilla vacía que haya atravesado un peón
enemigo; no hay estado de captura al paso.

**RJ-09.** No existe el enroque.

Ningún rey ni ninguna torre pueden realizar enroque corto o largo, ni existen
derechos de enroque en el estado de la partida.

### 3.3 Promoción

**RJ-10.** La promoción es obligatoria al alcanzar la última fila, a elección
del jugador entre las piezas autorizadas por la variante.

Desarrollo:

- Un peón blanco que alcanza el rango 6, avanzando o capturando, promociona de
  forma obligatoria e inmediata en la misma jugada. Un peón negro que alcanza el
  rango 1 hace lo mismo.
- El jugador elige una pieza entre las autorizadas por la variante:
  - `imperial`: `Q`, `R`, `B`, `N`;
  - `caballeria`: `Q`, `R`, `B`, `N`;
  - `los-alamos`: `Q`, `R`, `N` (no se puede promocionar a alfil).
- La promoción no se limita a piezas capturadas ni al número inicial de piezas:
  puede haber varias damas, torres, caballos o alfiles del mismo bando.
- No se puede promocionar a rey (`K`) ni a peón (`P`).
- La elección debe estar presente en la jugada. Sin elección o con una pieza no
  autorizada, la jugada es inválida. En la enumeración de jugadas legales, cada
  pieza de promoción autorizada constituye una jugada distinta.
- La pieza promocionada puede dar jaque o jaque mate.
- La promoción cuenta como movimiento de peón a efectos de RJ-16: reinicia el
  contador de medios movimientos.
- Tras la promoción el peón deja de existir como peón. No hay promoción
  diferida.

### 3.4 Jaque, legalidad y terminación

**RJ-11.** Ninguna jugada puede dejar al propio rey en jaque.

Una jugada es legal solo si, tras aplicarla, el rey propio no está en jaque.
La comprobación se aplica a movimientos y capturas de cualquier pieza, incluida
la promoción.

**Interpretación normativa confirmada por el PO (coherente con el ajedrez
tradicional y FIDE 3.1.3).** Una casilla está atacada por una pieza enemiga si esta podría capturar
en ella según su movimiento y captura, aunque al hacerlo dejara o pusiera a su
propio rey en jaque. Los reyes atacan las casillas adyacentes, por lo que dos
reyes no pueden quedar en casillas adyacentes. Consecuencias:

- El rey no puede situarse en una casilla atacada, incluso si la pieza atacante
  está clavada.
- El resto de piezas tampoco pueden mover si dejan al rey propio en jaque.
- Una pieza clavada sigue atacando casillas a efectos de impedir el movimiento
  del rey enemigo.

**RJ-12.** El rey nunca se captura.

No existe ninguna jugada que retire el rey del tablero ni se admite mover una
pieza a la casilla del rey rival. El jaque mate se detecta antes de cualquier
captura del rey.

**RJ-13.** La victoria se obtiene por jaque mate.

Jaque mate es la posición en la que el bando al que corresponde mover está en
jaque y no tiene ninguna jugada legal. Pierde el bando que recibe el jaque mate.

**RJ-14.** El ahogado produce tablas.

Ahogado es la posición en la que el bando al que corresponde mover no está en
jaque y no tiene ninguna jugada legal. La partida termina en tablas.

**RJ-15.** Tablas automáticas por triple repetición de posición, considerando la
disposición de piezas y el bando al que corresponde mover.

Desarrollo:

- La clave de posición es la disposición completa de las piezas (tipo y color en
  cada casilla) más el bando al que corresponde mover.
- Como no existe enroque ni captura al paso, no hay derechos de enroque ni
  casilla al paso que formen parte de la clave. El contador de medios movimientos
  no forma parte de la clave.
- La posición inicial cuenta como primera aparición. Cada posición legal
  alcanzada tras una jugada cuenta una aparición.
- Cuando la misma clave aparece por tercera vez, no necesariamente consecutiva,
  la partida termina automáticamente en tablas tras esa jugada. En una partida
  legal una posición de jaque mate no puede aparecer por tercera vez, porque su
  primera aparición ya habría terminado la partida; la precedencia general del
  jaque mate se aplica en el evaluador de terminación sin exigir historiales
  ilegales (véase 3.5).
- Las capturas y las promociones cambian la disposición; los movimientos de peón
  también.

**RJ-16.** Tablas automáticas tras 100 medios movimientos consecutivos sin
captura ni movimiento de peón.

Desarrollo:

- El contador de medios movimientos (plejes) empieza en 0 en la posición
  inicial.
- Tras cada jugada legal: si la jugada es una captura o un movimiento de peón
  (incluida la promoción), el contador pasa a 0; en otro caso se incrementa en 1.
- Si tras una jugada el contador llega a 100, la partida termina automáticamente
  en tablas, salvo que esa misma jugada dé jaque mate (prevalece el jaque mate).
- No reinician el contador los jaques, el enroque (inexistente) ni otros
  movimientos de pieza.
- Una jugada inválida o rechazada no cuenta.
- 100 medios movimientos equivalen a 50 jugadas completas (cada bando 50
  jugadas); las tablas se declaran al completarse el medio movimiento número
  100.

**RJ-17.** Tablas por posición muerta.

La posición muerta se entiende como aquella en la que ningún bando puede
alcanzar un jaque mate mediante ninguna secuencia de movimientos legales.

Estudio reproducible documentado en [`dead-position-study.md`](dead-position-study.md)
y [`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs), realizado
por enumeración exhaustiva de colocaciones de piezas en 6 × 6 con simetría D4,
sin peones, comprobando la existencia de posiciones legales de jaque mate. No es
una prueba de alcanzabilidad desde una posición concreta ni forma parte del motor
de producción. Resultados verificados:

- No existe ninguna posición de jaque mate para las combinaciones materiales sin
  peones: `K` vs `K`; `K+B` vs `K`; `K+N` vs `K`; `K+B` vs `K+B` con los dos
  alfiles en casillas del mismo color; `K+B+B` vs `K` con los dos alfiles del
  mismo color.
- Sí existe posición de jaque mate, y por tanto la mera combinación de material
  no permite declarar posición muerta, para: `K+R` vs `K`; `K+Q` vs `K`;
  `K+B+N` vs `K`; `K+N+N` vs `K`; `K+B+B` vs `K` con alfiles de distinto color;
  `K+B` vs `K+B` con alfiles de distinto color; `K+N` vs `K+N`; `K+N` vs `K+B`;
  `K+B` vs `K+N`. En general, piezas defensoras pueden bloquear casillas de
  escape y habilitar el mate (por ejemplo caballos o alfiles defensores en
  `K+N` vs `K+N`, `K+N` vs `K+B` o `K+B` vs `K+N`).
- Ejemplos verificados de jaque mate en 6 × 6 con el bando negro a mover:
  `6/6/6/1K4/2N3/kn4` (`K+N` vs `K+N`) y `6/6/6/2N3/2N3/k1K3`
  (`K+N+N` vs `K`).
- No debe trasladarse la heurística de material insuficiente del ajedrez 8 × 8
  sin comprobarla: `K+N+N` vs `K` no es material muerto; `K+B` vs `K+B` de
  distinto color tampoco. La heurística de 8 × 8 coincide con `K` vs `K`,
  `K+B` vs `K`, `K+N` vs `K` y `K+B` vs `K+B` del mismo color.
- Con peones no se puede declarar posición muerta por heurística de material:
  la promoción puede permitir el mate. Existen además posiciones muertas
  posicionales con material inmovilizado cuya detección exige prueba sobre la
  posición concreta.
- El juego tiene estado finito (el número de piezas nunca aumenta; las
  promociones conservan el número), pero la búsqueda exhaustiva general del
  grafo de alcanzabilidad es inabordable en el navegador.

**Decisión aceptada por el PO (alcance de la detección).** La definición de
RJ-17 es la definición teórica: una posición es muerta si ningún bando puede
alcanzar un jaque mate mediante ninguna secuencia de movimientos legales. La
detección efectiva en Jade VI adopta un alcance conservador, correcto pero
incompleto: el motor solo declara tablas por posición muerta cuando dispone de
evidencia suficiente (una prueba exhaustiva) de que ningún bando puede alcanzar
el jaque mate; no declara tablas en las posiciones que no puede probar y no
presenta una aproximación heurística como detección exhaustiva. No se exige una
búsqueda exhaustiva general del grafo de alcanzabilidad ni soluciones de coste
desproporcionado. El motor debe exponer y documentar qué posiciones declara
muertas (al menos las combinaciones materiales sin mate demostradas en el
estudio) y cuáles quedan fuera de su alcance. La evidencia reproducible se
conserva en [`dead-position-study.md`](dead-position-study.md) y
[`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs).

**RJ-18.** El abandono voluntario implica derrota.

Cualquiera de los dos bandos puede abandonar en cualquier momento mientras la
partida esté en curso; el bando que abandona pierde y la partida termina en ese
instante. No se acepta abandono tras una partida ya finalizada.

**RJ-19.** Una partida finalizada no admite más movimientos.

Tras cualquier terminación (jaque mate, ahogado, posición muerta, triple
repetición, 100 medios movimientos o abandono) no se acepta ninguna jugada nueva
y el estado terminal y su resultado no cambian.

**RJ-20.** La variante permanece inmutable durante toda la partida.

El identificador de variante se fija al crear la partida y no cambia durante la
partida. Forma parte del estado, del historial y de la instantánea. Para cambiar
de variante hay que iniciar una partida nueva. Un identificador de variante
desconocido se rechaza en la validación de datos externos.

### 3.5 Precedencia y motivos de terminación

**Regla de precedencia.** El jaque mate prevalece sobre las condiciones de
tablas que pudieran alcanzarse simultáneamente.

**Orden de evaluación confirmado por el PO.** Tras cada jugada, si la partida
no había terminado:

1. jaque mate → gana el bando que lo da;
2. si no, ahogado → tablas;
3. si no, posición muerta demostrada → tablas;
4. si no, triple repetición → tablas;
5. si no, 100 medios movimientos → tablas.

Cuando varias condiciones de tablas coinciden se informa el motivo de mayor
prioridad de esta lista; el resultado (tablas) es el mismo. El jaque mate
prevalece siempre sobre cualquier condición de tablas alcanzada en la misma
jugada. Un motivo de terminación queda enumerado exactamente como:
`jaque_mate`, `ahogado`, `triple_repeticion`, `cien_medios_movimientos`,
`posicion_muerta`, `abandono`.

## 4. Catálogo de variantes

Tres variantes desde la primera versión. Identificadores estables, en
minúsculas:

| Identificador | Nombre | Fila principal a–f | Promoción autorizada | Predeterminada |
|---|---|---|---|---|
| `imperial` | Imperial | `RNBQKR` | `Q`, `R`, `B`, `N` | Sí |
| `caballeria` | Caballería | `RNBQKN` | `Q`, `R`, `B`, `N` | No |
| `los-alamos` | Los Álamos | `RNQKNR` | `Q`, `R`, `N` | No |

Posiciones iniciales exactas (notación de la sección 2.2; mueven blancas,
RJ-03):

| Identificador | Posición inicial exacta |
|---|---|
| `imperial` | `rnbqkr/pppppp/6/6/PPPPPP/RNBQKR` |
| `caballeria` | `rnbqkn/pppppp/6/6/PPPPPP/RNBQKN` |
| `los-alamos` | `rnqknr/pppppp/6/6/PPPPPP/RNQKNR` |

Piezas por bando al inicio:

| Identificador | Torre | Caballo | Alfil | Dama | Rey | Peones |
|---|---:|---:|---:|---:|---:|---:|
| `imperial` | 2 | 1 | 1 | 1 | 1 | 6 |
| `caballeria` | 1 | 2 | 1 | 1 | 1 | 6 |
| `los-alamos` | 2 | 2 | 0 | 1 | 1 | 6 |

Condiciones comunes del catálogo:

- En las tres variantes la fila principal negra es la minúscula de la blanca,
  en el mismo orden `a`–`f` (sin reflejo lateral). Blancas en rangos 1 y 2;
  negras en rangos 5 y 6; peones blancos en el rango 2 y negros en el rango 5;
  rangos 3 y 4 vacíos.
- El jugador puede elegir blancas, negras o color aleatorio sin alterar que las
  blancas comienzan siempre (RJ-03).
- El catálogo es declarativo, tipado e inmutable, con identificadores estables.
  Las diferencias entre variantes se expresan solo como datos: fila principal y
  piezas de promoción autorizadas.
- Las previsualizaciones del selector de variantes se derivan del catálogo real;
  la interfaz no duplica posiciones iniciales.
- Un único motor y una única implementación de las reglas comunes sirven a todas
  las variantes. No hay plugins, lenguajes específicos de dominio, motores
  paralelos ni abstracciones especulativas.
- El motor es independiente de Vue, DOM, SVG, persistencia, reloj y servicios
  externos. La interfaz, la IA y la Academia consumen el mismo motor.
- Un identificador desconocido se rechaza en la validación de datos externos
  (RJ-20).

## 5. Contraste documental de Los Álamos

Se contrasta `los-alamos` con la variante histórica de Los Álamos a partir de
las fuentes citadas. Este contraste no se basa en el manuscrito original del
reglamento, sino en el artículo publicado y en descripciones secundarias.

Fuentes consultadas:

- Kister, Stein, Ulam, Walden y Wells, «Experiments in Chess», 1956 (ACM,
  DOI `10.1145/320868.320877`).
- Wikipedia, «Los Alamos chess».
- `chessvariants.org/small.dir/losalamos.html`.
- Los Alamos National Laboratory, Bradbury, «MANIAC and Los Alamos Chess»
  (`discover.lanl.gov`).
- `chessage.com/variants/los-alamos-chess`.
- `chess.morzeux.com/los-alamos-chess`.
- Fuentes divergentes: `moddable.games` (afirma que el ahogado es derrota) y
  Wolfram Demonstrations (admisión moderna de enroque).

Coincidencias con la variante histórica:

- Tablero 6 × 6 sin alfiles.
- Posición `RNQKNR`: rey en `d`, dama en `c`, torres en `a` y `f`, caballos en
  `b` y `e`, seis peones en la segunda fila.
- Peones sin paso doble ni captura al paso.
- Sin enroque.
- Promoción sin alfil, por tanto `Q`, `R`, `N`.
- Movimiento y captura tradicionales del resto de piezas.
- Victoria por jaque mate.

Diferencias declaradas:

- **(a) Promoción.** El artículo de 1956 dice «promotion as usual» sin enumerar
  las piezas. Jade VI fija `Q`, `R`, `N`, coherente con la ausencia de alfiles.
- **(b) Ahogado.** Una fuente secundaria (`moddable.games`) afirma que el
  ahogado es derrota, mientras que las descripciones modernas mayoritarias
  aplican las reglas del ajedrez (ahogado = tablas) y el artículo de 1956 no
  establece una excepción al ahogado. Jade VI aplica RJ-14 (tablas por ahogado)
  y declara la discrepancia con esa fuente.
- **(c) Enroque.** Una recreación moderna (Wolfram Demonstrations) permite
  enroque. Jade VI sigue la regla histórica RJ-09 (sin enroque).
- **(d) Tablas automáticas.** Las reglas comunes de tablas automáticas por
  triple repetición (RJ-15), 100 medios movimientos (RJ-16) y posición muerta
  (RJ-17) son reglas comunes modernas de Jade VI no documentadas en el artículo
  de 1956; se declaran como añadidos de nuestro reglamento, no como reglas
  históricas.
- **(e) Abandono.** RJ-18 es una convención de juego y no una regla de
  movimiento.

Conclusión: Los Álamos de Jade VI es fiel a la variante histórica en las reglas
de movimiento, posición, promoción permitida, ausencia de enroque y de paso
doble o al paso; las diferencias y añadidos quedan declarados arriba. Imperial y
Caballería son configuraciones propias de Jade VI, no variantes históricas.

## 6. Implicaciones funcionales del catálogo

- La variante forma parte de la configuración inicial de la partida, de las
  preferencias del usuario, del estado de la partida, del historial y de la
  persistencia.
- La persistencia conserva o reconstruye de forma determinista, al reanudar, la
  variante, la disposición, el bando a mover, el contador de medios movimientos,
  el registro de apariciones de posiciones, el resultado y el motivo de
  terminación si la partida terminó, y la versión del formato de persistencia.
  Una partida reanudada debe conservar exactamente las mismas condiciones
  reglamentarias que tenía antes de guardarse; no se duplican datos que puedan
  reconstruirse de forma determinista desde el historial.
- Las estadísticas se registran globales y por variante. Los ejercicios de la
  Academia y la evaluación de logros tienen en cuenta la variante cuando
  corresponda.
- Elegir blancas, negras o color aleatorio no altera RJ-03: las blancas mueven
  siempre primero.
- Las previsualizaciones del selector de variantes se derivan del catálogo real
  y no duplican posiciones iniciales en la interfaz.
- El catálogo es declarativo, tipado e inmutable, con identificadores estables.
  Las diferencias entre variantes se expresan solo como datos (fila principal y
  piezas de promoción).
- Existe un único motor y una única implementación de las reglas comunes; no hay
  plugins, DSL, motores paralelos ni abstracciones especulativas.
- El motor no depende de Vue, DOM, SVG, persistencia, reloj ni servicios
  externos. Interfaz, IA y Academia consumen el mismo motor.
- La IA propone únicamente jugadas legales según el motor, elige una pieza de
  promoción autorizada por la variante cuando la jugada lo exige, es
  determinista con la semilla inyectada y no modifica el estado que recibe.
  Una respuesta obsoleta o cancelada se descarta y no se aplica a la partida.

## 7. Casos límite y decisiones aceptadas

Casos límite que el reglamento debe resolver sin ambigüedad:

- **Ataque con pieza clavada.** Definición de ataque de la sección 3.4
  (interpretación normativa confirmada, FIDE 3.1.3). Caso de prueba: con el bando blanco a
  mover en `k5/r5/3K2/6/6/R5 w`, la torre negra de `a5` está clavada contra el
  rey negro de `a6` por la torre blanca de `a1`, pero su ataque sobre la fila 5
  impide al rey blanco de `d4` mover a `c5`, `d5` ni `e5`. El conjunto exacto
  de jugadas legales del rey blanco es `c3`, `c4`, `d3`, `e3` y `e4`.
- **Reyes no adyacentes.** Dos reyes no pueden ocupar casillas adyacentes porque
  cada rey ataca las casillas adyacentes.
- **Promoción obligatoria y restringida.** Debe resolverse en la misma jugada y
  con una pieza autorizada por la variante; la ausencia o una pieza no
  autorizada invalida la jugada. No se promociona a rey ni a peón.
- **Repetición.** La clave no incluye derechos de enroque ni casilla al paso
  (no existen) ni el contador de medios movimientos. La posición inicial cuenta
  como primera aparición; la segunda y la tercera pueden alcanzarse en cualquier
  momento, no necesariamente consecutivas.
- **Precedencia de motivos de terminación.** Orden confirmado en la sección 3.5;
  el jaque mate prevalece sobre las tablas y se informa un único motivo.
- **Contador de 100 medios movimientos.** Empieza en 0; suma 1 por jugada legal
  sin captura ni peón; vuelve a 0 con captura o movimiento de peón (incluida la
  promoción); las tablas se declaran al llegar a 100, salvo jaque mate.
- **Posición muerta.** Alcance conservador aceptado en RJ-17: solo se declara
  muerta con evidencia suficiente; el motor expone qué posiciones declara
  muertas y cuáles no.
- **Abandono.** Se admite en cualquier momento mientras la partida esté en
  curso; el bando que abandona pierde; no se admite tras una partida finalizada.
- **Terminal inmutable.** Tras cualquier terminación no se acepta ninguna jugada
  nueva y el resultado no cambia.
- **Variante inmutable.** No puede cambiarse a mitad de partida; un
  identificador desconocido se rechaza en la validación de datos externos.
- **Color y primer turno.** La elección de color no altera que las blancas
  comienzan.
- **Fila principal.** Ambos bandos mantienen el mismo orden `a`–`f`, sin reflejo
  lateral.
- **Los Álamos.** No tiene alfiles; se rechazan las piezas no autorizadas
  (alfil) en promoción y no existen movimientos de alfil en la variante.

### 7.1 Decisiones aceptadas por el PO

El PO aceptó el 2026-12-24:

1. **Alcance de la detección de posición muerta:** alcance conservador, correcto
   pero incompleto; solo se declaran tablas cuando existe evidencia suficiente;
   no se exige búsqueda exhaustiva general ni soluciones de coste
   desproporcionado (RJ-17 y `dead-position-study.md`).
2. **Ataques de piezas clavadas:** interpretación FIDE 3.1.3 (sección 3.4).
3. **Precedencia de motivos de terminación:**
   `jaque_mate` > `ahogado` > `posicion_muerta` > `triple_repeticion` >
   `cien_medios_movimientos` (sección 3.5).
4. **Convención de índice del tablero plano e inmutable:** sección 2.3.
5. **Tres variantes, posiciones iniciales, promociones, identificadores e
   Imperial como predeterminada:** sección 4.
6. **Arquitectura de motor único y catálogo declarativo:** secciones 4 y 6.
7. **Plan de evaluación experimental progresivo:** fases exploratoria, inicial y
   ampliada en `variant-evaluation-plan.md`.

## 8. Criterios de aceptación verificables del futuro motor

Cada criterio describe una comprobación observable para el motor cuando se
implemente. Son criterios futuros: este documento no declara resultados de
ejecución.

| ID | Criterio | Evidencia observable |
|---|---|---|
| CA-01 | Las tres variantes tienen identificadores estables (`imperial`, `caballeria`, `los-alamos`), `imperial` es la predeterminada y sus posiciones iniciales exactas son `rnbqkr/pppppp/6/6/PPPPPP/RNBQKR`, `rnbqkn/pppppp/6/6/PPPPPP/RNBQKN` y `rnqknr/pppppp/6/6/PPPPPP/RNQKNR`. | Prueba unitaria que compara la posición serializada de cada variante con la cadena literal y comprueba la variante predeterminada. |
| CA-02 | Con blancas y negras a mover desde la posición inicial, las jugadas legales son 8 en `imperial`, 9 en `caballeria` y 10 en `los-alamos`: seis avances de peón más 2 movimientos del caballo de `b1` en `imperial`; más 1 del caballo de `f1` a `e3` en `caballeria`; y 2 del caballo de `b1` y 2 del caballo de `e1` en `los-alamos`. Las negras dan los mismos conteos. | Prueba unitaria que genera jugadas legales en las posiciones iniciales de cada variante y para ambos bandos. |
| CA-03 | La generación de movimientos y capturas cubre todas las piezas en 6 × 6: el peón avanza una casilla y captura en diagonal hacia delante; se rechaza el avance de dos casillas; no existe captura al paso. | Prueba unitaria por pieza con casos de avance, captura, bloqueo y límites de tablero; intento explícito de avance doble rechazado; intento de captura al paso rechazado. |
| CA-04 | No existe enroque: ningún rey ni torre puede enrocarse y no hay derechos de enroque en el estado. | Prueba unitaria que intenta el enroque corto y largo y comprueba que no se genera ni se acepta; inspección del estado sin derechos de enroque. |
| CA-05 | El caballo salta piezas intermedias; torre, alfil y dama no saltan; no se captura una pieza propia; no se captura al rey; el rey mueve una casilla en cualquier dirección. | Prueba unitaria con tablero ocupado alrededor de caballo y deslizantes, destino propio y destino con rey enemigo. |
| CA-06 | La promoción es obligatoria e inmediata al alcanzar la última fila, tanto avanzando como capturando; las elecciones válidas son `Q`, `R`, `B`, `N` en `imperial` y `caballeria`, y `Q`, `R`, `N` en `los-alamos`; sin elección o con pieza no autorizada (por ejemplo `B` en `los-alamos`, o `K`/`P` en cualquiera) la jugada es inválida; se permiten varias piezas iguales; la promoción reinicia el contador de 100 medios movimientos. | Prueba unitaria de peón blanco en el rango 5 y negro en el rango 2 con avance y captura, matriz de piezas de promoción por variante (cada pieza autorizada es una jugada legal distinta en la enumeración), casos inválidos y verificación del contador tras promocionar. |
| CA-07 | Ninguna jugada legal deja al rey propio en jaque; el rey no puede mover a una casilla atacada por una pieza clavada; dos reyes no quedan adyacentes. Fixture `k5/r5/3K2/6/6/R5 w`: el rey blanco de `d4` no puede mover a `c5`, `d5` ni `e5`, y su conjunto exacto de jugadas legales es `c3`, `c4`, `d3`, `e3` y `e4`. | Prueba unitaria de legalidad con el fixture de pieza clavada comparando el conjunto exacto de movimientos legales del rey; pruebas de rey amenazado y de reyes adyacentes. |
| CA-08 | Jaque mate, ahogado y detección previa a captura del rey: `6/6/6/1K4/2N3/kn4 b` y `6/6/6/2N3/2N3/k1K3 b` son jaque mate con derrota del bando negro; una posición sin jaque y sin jugada legal es ahogado con tablas; el motor detecta el jaque mate sin producir una captura del rey. | Prueba unitaria de estado terminal y motivo para ambos fixtures de mate, fixture de ahogado y comprobación de que ninguna jugada generada captura al rey. |
| CA-09 | Triple repetición: la secuencia legal `1. Nb1-a3 Nb6-a4 2. Na3-b1 Na4-b6` repetida una vez (8 medios movimientos) lleva la posición inicial a su tercera aparición y termina automáticamente en tablas por `triple_repeticion`; el contador de medios movimientos no forma parte de la clave; la posición inicial cuenta como primera aparición. Una posición de jaque mate no puede aparecer por tercera vez en una partida legal, porque su primera aparición ya habría terminado la partida; no se construyen historiales ilegales para probar esa combinación. | Prueba unitaria que aplica la secuencia legal en cada variante y comprueba la terminación y el motivo; prueba de que contadores distintos con la misma disposición y bando conservan la clave; la precedencia entre jaque mate y tablas se prueba por separado en el evaluador de terminación (CA-12) sin historiales ilegales. |
| CA-10 | 100 medios movimientos: con contador en 99 una jugada sin captura ni peón termina en tablas por `cien_medios_movimientos`; con contador en 98 no termina; una captura o un movimiento de peón (incluida la promoción) reinician el contador a 0; si la jugada que llega a 100 da jaque mate, gana el mate; una jugada inválida no incrementa el contador. | Prueba unitaria que fija el contador en 98, 99 y 100, ejercita captura, peón, promoción, jaque, mate en la jugada 100 y jugada inválida. |
| CA-11 | Posición muerta: `K` vs `K`, `K+B` vs `K`, `K+N` vs `K`, `K+B` vs `K+B` con alfiles del mismo color y `K+B+B` vs `K` con alfiles del mismo color se declaran muertas; `K+N` vs `K+N` como el fixture de mate no se declara muerto; `K+N+N` vs `K` no se declara muerto por material; ninguna posición con peones se declara muerta solo por material sin prueba; la heurística no se presenta como detección exhaustiva; el alcance declarado coincide con lo probado. | Prueba unitaria de cada combinación material y del fixture de mate; prueba de que la interfaz de detección expone su alcance y que una combinación sin prueba no devuelve muerta. |
| CA-12 | Precedencia y motivo: cuando una misma jugada o posición satisface varias condiciones posibles en una partida legal, se informa el motivo de mayor prioridad (`jaque_mate` > `ahogado` > `posicion_muerta` > `triple_repeticion` > `cien_medios_movimientos`) y el resultado no cambia; el jaque mate prevalece sobre cualquier tablas simultánea (por ejemplo, jaque mate en el medio movimiento 100); las combinaciones imposibles por historial (como una posición de jaque mate o de ahogado repetida por tercera vez) no se usan para probar la precedencia. Todo motivo pertenece a la enumeración `jaque_mate`, `ahogado`, `triple_repeticion`, `cien_medios_movimientos`, `posicion_muerta`, `abandono`. | Prueba unitaria aislada del evaluador de terminación con estados de entrada que combinan jaque mate con 100 medios movimientos, ahogado con 100 medios movimientos, posición muerta con 100 medios movimientos y triple repetición con 100 medios movimientos; comprobación del motivo devuelto y de la enumeración de motivos. |
| CA-13 | Inmutabilidad terminal: tras cualquier terminación no se acepta ninguna jugada nueva y el estado y el resultado no cambian. | Prueba unitaria que intenta aplicar jugadas tras jaque mate, ahogado, posición muerta, triple repetición, 100 medios movimientos y abandono, y compara el estado antes y después. |
| CA-14 | Abandono: cualquiera de los dos bandos puede abandonar mientras la partida está en curso y pierde; no se acepta abandono tras una partida ya finalizada. | Prueba unitaria de abandono de blancas y de negras en curso, y de rechazo tras terminación con motivo `abandono`. |
| CA-15 | Variante inmutable: el identificador fijado al crear la partida no cambia a mitad de partida, se conserva en estado, historial e instantánea y un identificador desconocido se rechaza en la validación de datos externos. | Prueba unitaria que intenta cambiar la variante en curso, inspecciona estado, historial e instantánea y valida un identificador desconocido. |
| CA-16 | El catálogo es declarativo, tipado e inmutable, con las diferencias entre variantes expresadas solo como datos (fila principal y piezas de promoción); la interfaz deriva las previsualizaciones del catálogo sin duplicar posiciones iniciales. | Prueba unitaria del catálogo y de la función de previsualización; comprobación de que las posiciones iniciales no están repetidas fuera del catálogo. |
| CA-17 | Pureza y arquitectura: el motor no importa Vue, DOM, SVG, persistencia, reloj ni servicios externos; sus operaciones son inmutables y deterministas; las pruebas se ejecutan sin navegador; la guarda de arquitectura está actualizada; typecheck, tests, lint y build terminan en verde. | Prueba de arquitectura que inspecciona importaciones y mutaciones; ejecución no interactiva de la batería de pruebas del motor; comandos de verificación del proyecto. |
| CA-18 | Color y primer turno: elegir blancas, negras o color aleatorio no cambia que las blancas mueven primero; ambos bandos usan la misma fila principal en el orden `a`–`f`. | Prueba unitaria de creación de partida con cada elección de color y comparación de la fila principal negra con la minúscula de la blanca. |
| CA-19 | Persistencia: la instantánea y el historial permiten reanudar una partida conservando exactamente las mismas condiciones reglamentarias: variante, disposición, bando a mover, contador de medios movimientos, registro de apariciones de posiciones (o su reconstrucción determinista desde el historial), resultado y motivo de terminación si la partida terminó, y versión del formato de persistencia. Se acepta no duplicar datos que puedan reconstruirse de forma determinista desde el historial. Datos externos con versión desconocida o incompatible, variante desconocida, jugada sobre partida terminada o promoción no autorizada se rechazan; la validación no altera el resto de registros. | Pruebas unitarias de ida y vuelta con partidas en curso y terminadas en las tres variantes comprobando contador, apariciones, resultado, motivo y versión; prueba de reconstrucción determinista desde el historial cuando no se dupliquen datos; casos corruptos y de versión incompatible. |
| CA-20 | La IA consume el motor: solo propone jugadas legales, elige una pieza de promoción autorizada cuando corresponde, es determinista con la semilla inyectada y no muta el estado recibido. | Prueba de la IA en posiciones de las tres variantes y con semilla fija, comprobando legalidad con el motor y ausencia de mutaciones. |

## 9. Referencias

- Conocimiento de producto y criterios generales: [`PRD.md`](PRD.md) y
  [`DESIGN.md`](DESIGN.md), en lo que no contradigan esta especificación.
- Contraste de Los Álamos:
  - Kister, Stein, Ulam, Walden y Wells, «Experiments in Chess», 1956 (ACM,
    DOI `10.1145/320868.320877`).
  - Wikipedia, «Los Alamos chess».
  - `chessvariants.org/small.dir/losalamos.html`.
  - Los Alamos National Laboratory, Bradbury, «MANIAC and Los Alamos Chess»
    (`discover.lanl.gov`).
  - `chessage.com/variants/los-alamos-chess`.
  - `chess.morzeux.com/los-alamos-chess`.
  - `moddable.games` (fuente divergente sobre el ahogado).
  - Wolfram Demonstrations (fuente divergente sobre el enroque).
- Plan de evaluación experimental: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md) y
  [`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs).
- Reglas FIDE citadas: artículo 3.1.3 para la definición de ataque.

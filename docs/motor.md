# Motor de ajedrez 6×6 de Jade VI

Contrato de diseño del motor puro de ajedrez 6×6 de Jade VI. **No es una
documentación de código implementado**: la implementación de Jade VI todavía no
ha comenzado y corresponde a la tarea `jv-6`. El código actual de `src/motor/`
pertenece a la base heredada y no es el motor de Jade VI.

La fuente normativa del reglamento y del catálogo es
[`rules-and-variants.md`](rules-and-variants.md); este documento describe cómo
debe estructurarse el motor para cumplirla sin contradecirla. Ante cualquier
duda de reglas, prevalece `rules-and-variants.md`.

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
- El motor debe poder probarse en Node sin navegador.

## 2. Representación del tablero

- El tablero es un modelo plano, serializable e inmutable de **36 celdas**
  (6 archivos por 6 rangos).
- Cada celda contiene vacío o una pieza con tipo (`R`, `N`, `B`, `Q`, `K`, `P`)
  y color (blancas o negras).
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
promoción autorizadas.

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
- Las previsualizaciones de la interfaz se derivan del catálogo real; no se
  duplican posiciones iniciales fuera de él.

## 4. Estado de partida mínimo

El estado de una partida contiene, como mínimo:

- **Variante**: identificador inmutable fijado al crear la partida (RJ-20).
- **Disposición**: tablero plano de 36 celdas.
- **Bando a mover**: blancas o negras.
- **Contador de medios movimientos**: entero que empieza en 0 en la posición
  inicial (RJ-16).
- **Registro de apariciones de posiciones**: necesario para la triple repetición
  (RJ-15), o su reconstrucción determinista desde el historial de movimientos.
- **Historial de movimientos**: secuencia de jugadas legales aplicadas, con la
  información suficiente para reconstruir la partida.
- **Resultado y motivo de terminación**: ausentes mientras la partida está en
  curso; presentes cuando termina.
- **Derechos de enroque y captura al paso**: no existen. El estado no los
  contiene (RJ-08, RJ-09).

La persistencia debe conservar o reconstruir de forma determinista la variante,
la disposición, el bando a mover, el contador de medios movimientos, el registro
de apariciones (o su reconstrucción desde el historial), el resultado y motivo
de terminación y la versión del formato; no se duplican datos reconstruibles
desde el historial.

## 5. Generación de jugadas legales y capturas

El generador de jugadas legales debe cubrir, en cada variante, exactamente los
movimientos admitidos por `rules-and-variants.md`:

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
- El ataque se calcula según la interpretación FIDE 3.1.3 adoptada: una pieza
  ataca las casillas que podría capturar según su movimiento y captura, aunque
  esté clavada o aunque moverla dejara a su propio rey en jaque. Los reyes
  atacan las casillas adyacentes, por lo que dos reyes no pueden quedar
  adyacentes.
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

El alcance aceptado para la detección efectiva es **conservador, correcto pero
incompleto**: el motor solo declara tablas por posición muerta cuando dispone
de evidencia suficiente de que ningún bando puede alcanzar el jaque mate; no
declara tablas en las posiciones que no puede probar y no presenta una
aproximación heurística como detección exhaustiva. No se exige búsqueda
exhaustiva general del grafo de alcanzabilidad ni soluciones de coste
desproporcionado.

El motor debe exponer y documentar qué posiciones declara muertas (al menos las
combinaciones materiales sin mate demostradas en el estudio) y cuáles quedan
fuera de su alcance. La evidencia reproducible está en
[`dead-position-study.md`](dead-position-study.md) y
[`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs); el script
no forma parte del motor de producción.

## 10. Serialización y validación de entradas

- La posición serializada usa la notación de `rules-and-variants.md` (§2.2):
  filas del rango 6 al 1 separadas por `/`, mayúsculas para blancas,
  minúsculas para negras, dígitos para casillas vacías consecutivas y sufijo
  ` w` o ` b` para el bando a mover cuando el caso lo necesite.
- La notación no incluye campos de enroque, captura al paso ni contadores.
- Todo dato externo (persistencia, posición serializada, variante, jugada o
  elección de promoción) se valida por forma y por reglas antes de aceptarse.
- Se rechazan: variante desconocida, versión de formato desconocida o
  incompatible, jugada sobre partida terminada, promoción no autorizada y
  jugada ilegal. El rechazo no altera el resto de registros.
- Las transiciones del motor son totales en el sentido de contrato: una entrada
  inválida se rechaza de forma explícita y nunca produce un estado parcial.

## 11. Criterios de aceptación e invariantes

Los criterios verificables del futuro motor son **CA-01 a CA-20** de
`rules-and-variants.md` (§8). Este contrato los referencia sin reproducirlos:

- CA-01 a CA-02: catálogo, posiciones iniciales exactas y conteo de jugadas
  legales iniciales (8 en `imperial`, 9 en `caballeria`, 10 en `los-alamos`).
- CA-03 a CA-07: generación de movimientos y capturas, ausencia de enroque y de
  avance doble o captura al paso, promoción, ataque según FIDE 3.1.3 y
  legalidad del rey con el fixture de pieza clavada.
- CA-08: jaque mate y ahogado.
- CA-09 a CA-12: triple repetición, contador de 100 medios movimientos,
  posición muerta, precedencia y enumeración de motivos.
- CA-13 a CA-15: inmutabilidad terminal, abandono e inmutabilidad de variante.
- CA-16: catálogo declarativo y previsualizaciones derivadas.
- CA-17: pureza, arquitectura y pruebas sin navegador.
- CA-18 a CA-20: color y primer turno, persistencia y consumo del motor por la
  IA.

## 12. Pruebas sin navegador y guarda de arquitectura

- La batería del motor se ejecuta con Vitest en Node, sin navegador, sin Vue y
  sin persistencia.
- Las pruebas de reglas cubren cada criterio CA-01 a CA-20, incluidos los
  fixtures exactos de `rules-and-variants.md`.
- Una guarda de arquitectura comprueba que el motor no importa Vue, DOM, SVG,
  persistencia, reloj, red ni servicios externos, y que las operaciones no
  mutan sus entradas.
- Mientras la implementación no exista, estas pruebas y la guarda son trabajo
  previsto de `jv-6`, no resultados declarados.

## 13. Complejidad

- El tablero tiene 36 celdas fijas; las consultas sobre celdas y la aplicación
  de una jugada tienen coste acotado por el tamaño constante del tablero.
- La generación de jugadas legales y la detección de jaque recorren como máximo
  las 36 celdas y las direcciones de cada pieza.
- La validación de una jugada comprueba la legalidad y el ataque sin depender
  del historial completo; la triple repetición puede resolverse sobre la clave
  de posición y el registro de apariciones.
- La detección de posición muerta se limita a la evidencia disponible sin
  búsqueda exhaustiva general.

## 14. Referencias

- Reglamento común, catálogo de variantes y CA-01 a CA-20:
  [`rules-and-variants.md`](rules-and-variants.md).
- Plan de evaluación experimental: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md).
- Contrato de la IA: [`ia.md`](ia.md).
- Producto y diseño: [`PRD.md`](PRD.md) y [`DESIGN.md`](DESIGN.md), en lo que no
  contradigan `rules-and-variants.md`.

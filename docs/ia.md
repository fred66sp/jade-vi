# IA rival de Jade VI

Contrato y estado real de la IA rival de Jade VI. El núcleo de ajedrez 6×6
está implementado en `src/ia/` (`azar.ts`, `niveles.ts`, `evaluacion.ts`,
`busqueda.ts` e `index.ts`) desde la tarea `jv-7`; el worker y su gestor están
en `src/interfaz/ia.worker.ts` y `src/interfaz/ia-gestor.ts`. Los restos
heredados de CONNECT IV se retiraron en `jv-10`. El dominio de `jv-8` consume la IA 6×6 nueva a través de
`buscarMovimiento`, la interfaz de `jv-9` integra el worker y el gestor en
`App.vue`, y el motor puro de ajedrez 6×6 está implementado en `src/motor/`
desde `jv-6`.

La IA consume el mismo motor puro de ajedrez 6×6 descrito en
[`motor.md`](motor.md) y cumple el reglamento y el catálogo de
[`rules-and-variants.md`](rules-and-variants.md).

## 1. Principio

- La IA es local: no usa LLM, modelos externos, red ni servicios de terceros.
- Propone únicamente jugadas legales según el motor, para la variante de la
  partida. No genera ni modifica reglas ni duplica un segundo motor.
- Elige una pieza de promoción autorizada por la variante cuando la jugada lo
  exige (`Q`, `R`, `B`, `N` en `imperial` y `caballeria`; `Q`, `R`, `N` en
  `los-alamos`).
- No modifica el estado que recibe.
- Su comportamiento es determinista con el azar inyectado y un presupuesto de
  nodos sin límite temporal.
- El nivel `experto` no se declara invencible.

## 2. Niveles y comportamiento observable

Cinco niveles con comportamiento observable diferenciado y parámetros fijados
y medidos en `jv-7`:

| Nivel | Profundidad máxima | Nodos máximos | Tiempo máximo (ms) | `azar` | `omiteVictoria` |
|---|---:|---:|---:|---:|---:|
| `principiante` | 1 | 500 | 100 | 0,55 | 0,5 |
| `facil` | 2 | 2 000 | 300 | 0,2 | 0 |
| `normal` | 3 | 10 000 | 800 | 0 | 0 |
| `dificil` | 4 | 30 000 | 1 500 | 0 | 0 |
| `experto` | 5 | 80 000 | 2 500 | 0 | 0 |

Todos los niveles usan profundización iterativa desde profundidad 1 y no
introducen esperas artificiales. Los presupuestos de nodos y tiempo son topes:
en las posiciones medidas del benchmark las profundidades 2 a 5 se completaron
sin agotar el presupuesto temporal.

El campo `omiteBloqueo` se retiró del contrato: duplicaba el error aleatorio sin
comprobar la amenaza. En la revisión de perfiles, sobre 500 semillas, el error
deliberado observado antes del ajuste fue del 86,4 % en `principiante` y del
47,6 % en `facil`; tras el ajuste quedó en 56,6 % y 19,4 % respectivamente, y en
0 en `normal`, `dificil` y `experto`.

| Nivel | Comportamiento observable |
|---|---|
| `principiante` | Comete errores visibles y puede dejar pasar tácticas inmediatas; error aleatorio configurado. |
| `facil` | A veces falla; error aleatorio menor y profundidad 2. |
| `normal` | No regala tácticas elementales; profundidad 3 sin error aleatorio. |
| `dificil` | Castiga descuidos con más profundidad de búsqueda; profundidad 4. |
| `experto` | Búsqueda más profunda con profundización iterativa y mayor presupuesto; puede seguir siendo derrotado. |

Los valores concretos de cada perfil viven en `src/ia/niveles.ts` y se
acreditan en [`verificacion.md`](verificacion.md). Las mediciones
exploratorias no permiten afirmar superioridad estadística de un nivel sobre
otro.

## 3. Garantías G1–G5

| ID | Garantía | Cumplimiento implementado |
|---|---|---|
| G1 | La jugada devuelta es siempre legal según el motor. | La IA consulta `movimientosLegales` del motor y aplica las transiciones con `aplicarMovimiento`; nunca propone una jugada ilegal. |
| G2 | Elige una promoción autorizada por la variante y juega el jaque mate inmediato cuando corresponde. | La promoción se toma de las jugadas legales del motor; si existe un jaque mate inmediato, la decisión táctica previa lo devuelve salvo error explícito configurado en el nivel. |
| G3 | Respeta el presupuesto de nodos y de tiempo. | La búsqueda comprueba nodos y cancelación en cada nodo y el reloj cada 512 nodos; al agotarse antes de completar la primera iteración devuelve una jugada legal de respaldo, salvo cancelación o estado terminal. |
| G4 | Cancela pronto y descarta respuestas obsoletas. | La cancelación se comprueba en cada nodo; el gestor termina la fuente y descarta respuestas tardías por identificador y por identidad de fuente; la cancelación devuelve `movimiento: null` y motivo `cancelada`. |
| G5 | Es determinista con el azar inyectado. | La aleatoriedad entra por una fuente inyectable (`azar` o `azarConSemilla`, mulberry32); el worker inyecta siempre `azarConSemilla(semilla)` y, sin inyección, el núcleo usa un azar determinista (`azarConSemilla(0)` nuevo por búsqueda). Con semilla y presupuesto de nodos sin límite temporal la búsqueda es reproducible; el desempate entre jugadas de igual valor es determinista. |

Con límite temporal real, los nodos y la profundidad completada pueden variar
según la máquina y la carga.

## 4. Algoritmo implementado

La implementación de `src/ia/` sigue este diseño:

- **Negamax con poda alfa-beta** sobre el árbol de jugadas legales del motor.
  Se justifica frente a Minimax por usar la misma evaluación con signo desde el
  bando que mueve y menos ramas simétricas de código.
- **Profundización iterativa siempre desde profundidad 1** hasta la profundidad
  máxima del perfil, con ordenación de capturas y promociones (MVV-LVA) y de la
  mejor jugada previa, con desempate determinista por índice legal.
- **Valores de mate con distancia** (`PUNTUACION_MATE - ply`) para preferir
  mates rápidos y retrasar las derrotas.
- **Terminales** mediante `estado.terminacion` y las transiciones del motor:
  jaque mate, ahogado, posición muerta, triple repetición, cien medios
  movimientos y abandono.
- **Decisión táctica previa**: jaque mate inmediato, salvo el error configurado
  en el nivel.
- **Resultado instrumentado**: `movimiento`, `nodos`, `profundidad`, `tiempoMs`,
  `motivoFin` y `valor`. Si el presupuesto se agota antes de completar la
  primera iteración se devuelve una jugada legal de respaldo, salvo cancelación
  o estado terminal; la cancelación devuelve `movimiento: null` y motivo
  `cancelada`.
- **Presupuestos configurables**: perfiles de `niveles.ts` y sobrescrituras de
  nodos y tiempo en `OpcionesBusqueda`. El reloj y el azar son inyectables
  (`ahora`, `azar`); por defecto el azar es determinista (`azarConSemilla(0)` nuevo
  por búsqueda) y el reloj es constante a 0, de modo que `presupuestoMs` solo actúa
  con un reloj inyectado. El worker y el respaldo de la interfaz inyectan
  `azarConSemilla(semilla)` y `Date.now`.

### 4.1 Evaluación

La evaluación estática está centralizada en `src/ia/evaluacion.ts` y es
simétrica por construcción:

- valores de pieza `P=100`, `N=300`, `B=320`, `R=480`, `Q=880`, `K=0`;
- tablas posicionales 6×6 generadas por fórmulas (no copiadas de 8×8), con
  centro, avance y seguridad del rey;
- estructura de peones: dobles `-12`, aislados `-10`;
- peones pasados: `15 + 15` por avance;
- pareja de alfiles: `+20`;
- movilidad omitida por su coste.

La antisimetría y la simetría bajo intercambio de colores y espejo vertical
están probadas en `src/ia/ia.test.ts`.

### 4.2 Decisiones de esta fase

- **Sin búsqueda de quietud de serie**: se evaluó con un experimento táctico de
  4 posiciones; mostró utilidad solo a profundidad 1 (evitaba una captura
  envenenada) y un coste de 1,6× a 2,2× nodos sin cambiar jugadas a
  profundidad 2–3. Se decide no incluirla en esta fase.
- **Sin tabla de transposición**: se omite en esta fase. Si se incorporara,
  debería respetar la repetición y el contador de medios movimientos en la
  clave.

## 5. Ejecución en Web Worker y respuestas obsoletas

Implementación en `src/interfaz/ia.worker.ts` y `src/interfaz/ia-gestor.ts`:

- El cálculo se ejecuta en un worker aislado para no bloquear el hilo de la
  interfaz.
- El protocolo está tipado con `PeticionIa` (`tipo: "buscar"`, `id` creciente,
  estado clonado a objeto plano, `nivel`, `semilla` —por defecto el `id`— y
  presupuestos opcionales) y `RespuestaIa` (`resultado` o `error`).
- El gestor asigna un identificador creciente a cada petición. Al pedir de nuevo
  cancela terminando la fuente y crea una fuente limpia; no confía en un mensaje
  cooperativo a un worker ocupado. Resuelve `null` la petición anterior,
  descarta respuestas tardías por `id` y por identidad de fuente, gestiona
  errores de mensaje y de fuente (`onerror`), libera recursos con
  `cancelar`/`terminar` y permite recuperarse tras un error. `terminar()` cierra
  el gestor.
- El worker valida la frontera con `validarEstadoExterno`, `esNivelIa`, la
  semilla y los presupuestos; usa `azarConSemilla`; responde resultado o error
  sin tumbar el worker. Un estado de fixture no persistible se rechaza en la
  frontera.
- La ausencia de fuente disponible se trata como respuesta no disponible
  (`null`) sin romper la interfaz.

La prueba real de `jv-7` se hizo con `node:worker_threads`, no en navegador.
En `jv-9`, `App.vue` integra `crearGestorIa` con una fuente que crea
`new Worker(new URL("./ia.worker.ts", import.meta.url), { type: "module" })`
cuando existe `Worker`, y usa un respaldo asíncrono con la misma IA cuando no
existe (por ejemplo, en jsdom). El gestor atiende la jugada de la máquina y la
sugerencia; el aviso usa el dominio. La sesión real de Chromium headless
registrada en [`verificacion.md`](verificacion.md) verificó una jugada de la
máquina y una sugerencia mediante el `Worker` real (`b6-c4` y `Sugerencia:
d1-e2`); quedan pendientes otros flujos y navegadores.

## 6. Medición y evaluación

La evaluación experimental se rige por
[`variant-evaluation-plan.md`](variant-evaluation-plan.md). En `jv-7` se
ejecutaron dos scripts reproducibles y exploratorios, no las fases completas de
20, 100 y 1000 partidas:

- `node docs/evidence/ai-benchmark-6x6.mjs`: 90 mediciones (45 deterministas
  con presupuesto de nodos y reloj inyectado 0, y 45 temporales con
  `presupuestoMs` del perfil y reloj real) sobre 3 variantes × 3 fases
  (apertura, medio juego de 20 plies con semilla 1 y final
  `3rk1/6/2p3/6/3N2/4K1 w`) × 5 niveles. Resultados deterministas por nivel:
  `principiante` 8–17 nodos y profundidad 0 con `error_deliberado` salvo casos
  sin error; `facil` 39–81 nodos y profundidad 2; `normal` 184–317 y
  profundidad 3; `dificil` 549–2671 y profundidad 4; `experto` 2084–10805 y
  profundidad 5. Mediana de nodos/s: ~94–116 mil en modo determinista y
  ~97–147 mil en modo temporal. En las posiciones medidas no hubo cortes por
  tiempo en modo temporal; el agotamiento temporal se prueba con reloj
  inyectado.
- `node docs/evidence/ai-pilot-6x6.mjs`: 18 partidas emparejadas por color
  (3 variantes × 3 emparejamientos × 2 colores; sobrescritura común de 800
  nodos, `presupuestoMs` infinito, semilla base 2026 y límite de 120 plies).
  Se obtuvieron 16 partidas reglamentarias (todas `jaque_mate`) y 2
  interrumpidas por el límite experimental (`los-alamos`, `normal_vs_dificil`;
  no contadas como tablas), 7 victorias blancas, 9 negras, 0 tablas, 0
  ilegalidades, 0 excepciones y 0 jugadas nulas; duración mediana 186,7 ms,
  plies mediana 43,5, nodos/s mediana 86 718 y p95 por jugada 13,4 ms (los tiempos
  de pared y nodos/s varían con la máquina y la carga); 59
  errores deliberados (5,8 % de plies) y anomalías `partida_larga=3` y
  `bucle_repeticion=2`.

El piloto es exploratorio: 18 partidas dependientes, sobrescritura de 800
nodos, tres emparejamientos y sin `principiante` ni `experto`. No permite
afirmar equilibrio de variantes ni superioridad de niveles. Las fases 20/100/
1000 del plan no se han ejecutado.

## 7. Límites conocidos

- Ningún nivel es invencible; `experto` es una búsqueda acotada por
  profundidad y presupuesto, no un solucionador perfecto.
- El presupuesto de nodos y tiempo puede impedir ver secuencias más profundas;
  al agotarse se conserva la mejor jugada encontrada o una jugada legal de
  respaldo si no se completó la primera iteración.
- La evaluación es heurística y no sustituye al motor de reglas.
- No hay libro de aperturas ni tabla de finales.
- La búsqueda no incluye quietud ni tabla de transposición en esta fase.
- La integración en `App.vue` está implementada en `jv-9` y cubierta en jsdom
  con el respaldo asíncrono; la sesión real de Chromium headless verificó una
  jugada de la máquina y una sugerencia con el `Worker` real, pero no se ha
  verificado en otros navegadores ni en todos los flujos. Las pruebas de `jv-7`
  son en Node.

## 8. Pruebas implementadas y pendientes

Implementadas en `jv-7` y en verde (`npm test`: 22 ficheros y 332 pruebas):

- `src/ia/ia.test.ts` (24 pruebas): legalidad, promoción autorizada,
  jaque mate inmediato y retraso de derrota, determinismo con semilla,
  presupuestos y cancelación, evaluación simétrica, ausencia de mutación del
  estado y comportamiento por nivel.
- `src/interfaz/ia-gestor.test.ts` (10 pruebas): emparejamiento por
  identificador, cancelación por terminación de fuente, descarte de respuestas
  obsoletas o malformadas, recuperación tras error, clonado plano del estado
  reactivo, semilla y presupuestos.
- `src/interfaz/ia.worker.test.ts` (4 pruebas con `node:worker_threads`):
  búsqueda normal legal dentro de presupuesto, cancelación durante búsqueda
  intensiva (sin cancelar: 1183 ms y 42156 nodos; a los 50 ms seguía ocupada y
  sin respuesta; cancelar resolvió `null` en 0,244 ms, terminó el worker y
  100 ms después no hubo respuestas tardías), y estado y parámetros inválidos
  respondidos como error con recuperación.

Implementado en `jv-9`: `App.vue` integra el gestor y el worker (fuente
`Worker` real con respaldo asíncrono en entornos sin `Worker`) para la jugada de
la máquina y la sugerencia; las pruebas de interfaz en jsdom están en verde. La
sesión real de Chromium headless registrada en
[`verificacion.md`](verificacion.md) verificó el `Worker` real con una jugada de
la máquina y una sugerencia; quedan pendientes otros flujos y navegadores. Las
fases experimentales 20/100/1000 del plan no se han ejecutado.

## 9. Referencias

- Reglamento y catálogo: [`rules-and-variants.md`](rules-and-variants.md).
- Contrato del motor: [`motor.md`](motor.md).
- Plan experimental: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Verificación y evidencia: [`verificacion.md`](verificacion.md),
  [`evidence/ai-benchmark-6x6.mjs`](evidence/ai-benchmark-6x6.mjs) y
  [`evidence/ai-pilot-6x6.mjs`](evidence/ai-pilot-6x6.mjs).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md).

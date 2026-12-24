# Verificación de Jade VI

Estado de verificación honesto de Jade VI. Fecha de este estado: 2026-12-24.
Entorno: Linux x64, Node v26.13.1, 16 CPU, AMD Ryzen 7 5825U.

## 1. Estado general

- La documentación de producto y diseño está consolidada:
  [`rules-and-variants.md`](rules-and-variants.md),
  [`variant-evaluation-plan.md`](variant-evaluation-plan.md),
  [`dead-position-study.md`](dead-position-study.md), [`PRD.md`](PRD.md),
  [`DESIGN.md`](DESIGN.md), [`motor.md`](motor.md), [`ia.md`](ia.md),
  [`domain.md`](domain.md) y [`accesibilidad.md`](accesibilidad.md).
- El motor puro de ajedrez 6×6 está implementado y verificado en `jv-6` en
  `src/motor/`.
- La IA 6×6 está implementada en `jv-7`: núcleo en `src/ia/` y worker y gestor
  en `src/interfaz/ia.worker.ts` y `src/interfaz/ia-gestor.ts`.
- El dominio, la persistencia, la progresión y la Academia están implementados
  en `jv-8` en `src/dominio/`, `src/persistencia/`, `src/progresion/` y
  `src/academia/`, con su contrato en [`domain.md`](domain.md).
- La interfaz de Jade VI sigue pendiente (`jv-9`). Las capas heredadas de
  CONNECT IV se conservan aisladas en `src/motor/heredado/`,
  `src/ia/heredado/`, `src/interfaz/heredado/` y `src/*/heredado/` de dominio,
  persistencia, progresión y Academia; solo las consume la interfaz heredada
  hasta su sustitución en `jv-9`.
- Que la puerta esté en verde acredita el motor, la IA, el dominio, la
  persistencia, la progresión, la Academia y la guarda de arquitectura en Node,
  y la no regresión de las suites heredadas; no acredita la interfaz de Jade VI
  ni la verificación en navegador. La aceptación del PO de `jv-7` se registró;
  la de `jv-8` queda pendiente.

## 2. Línea base de la puerta en la base heredada

Ejecutada desde la raíz del proyecto el 2026-12-24 sobre el código heredado
antes de `jv-6`. Estos resultados describen la base heredada, no pruebas de Jade
VI:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 16 ficheros y 228 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos, salida 0 |
| `npm run build` | correcto, 74 módulos transformados, salida 0 |
| `node docs/evidence/dead-position-6x6.mjs` | en verde, salida 0; todas las comprobaciones coinciden con [`dead-position-study.md`](dead-position-study.md) |

El script de evidencia es material documental del estudio de posición muerta; no
es una prueba del motor de Jade VI ni forma parte del motor de producción.

## 3. Verificación del motor (`jv-6`)

Ejecutada desde la raíz del proyecto el 2026-12-24 sobre el motor implementado.
Resultados observados:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 19 ficheros y 291 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos y 2 avisos informativos preexistentes, salida 0; ninguno en el motor nuevo ni en la guarda |
| `npm run build` | correcto, 74 módulos transformados, salida 0 |
| `node docs/evidence/dead-position-6x6.mjs` | en verde, salida 0; todas las comprobaciones OK |
| `node docs/evidence/perft-6x6.mjs` | en verde, salida 0; script independiente sin importar `src/` |

Composición de las pruebas respecto a la línea base de 228:

- 60 pruebas nuevas del motor en `src/motor/jade.test.ts` (48),
  `src/motor/partidas.test.ts` (9) y `src/motor/perft.test.ts` (3);
- 3 comprobaciones nuevas de guarda de arquitectura en
  `src/arquitectura.test.ts` (ahora 6);
- las 18 pruebas del motor heredado en `src/motor/heredado/` y el resto de
  suites heredadas siguen pasando.

La prueba Vitest de perft compara con los literales del script independiente.
Con profundidad 4, los resultados observados de `node
docs/evidence/perft-6x6.mjs` son:

| Variante | d1 | d2 | d3 | d4 |
|---|---:|---:|---:|---:|
| `imperial` | 8 | 64 | 668 | 7022 |
| `caballeria` | 9 | 81 | 921 | 10557 |
| `los-alamos` | 10 | 100 | 1212 | 14332 |

Cobertura del motor:

- CA-01 a CA-18 en la parte que corresponde al motor: catálogo y posiciones
  iniciales, conteos de jugadas, movimiento y captura, ausencia de enroque,
  avance doble y captura al paso, promoción, legalidad y ataque FIDE 3.1.3,
  jaque mate y ahogado, triple repetición, 100 medios movimientos, posición
  muerta conservadora, precedencia y motivos, inmutabilidad terminal, abandono,
  inmutabilidad de variante, pureza y arquitectura.
- CA-16: catálogo y derivación en el motor; previsualizaciones en la interfaz
  pendientes de `jv-9`.
- CA-18: primer turno de las blancas en el motor; elección de color en dominio
  e interfaz, pendiente de `jv-8` y `jv-9`.
- CA-19: el motor aporta serialización, clave de posición, registro de
  apariciones y validación de estado; la persistencia efectiva corresponde a
  `jv-8`. CA-19 no se declara satisfecho.
- CA-20: el motor aporta el contrato de movimientos legales y promociones; la
  IA se implementa en `jv-7`.

Las pruebas de partidas completas recorren las tres variantes con las semillas
1, 42 y 2026, hasta 60 plies, comprobando invariantes: un rey por bando, reyes
no adyacentes, bando que movió sin jaque, alternancia de turnos, no captura del
rey, sin peones sin promocionar en la última fila, promociones del catálogo,
variante constante, terminal inmutable y estados anteriores intactos. La guarda
de arquitectura comprueba que el motor nuevo solo importa módulos relativos del
propio motor, no importa `heredado`, no usa APIs de navegador, reloj, red ni
azar global, y que las variantes solo aparecen como datos del catálogo.

Límites de esta verificación:

- la posición muerta es conservadora y solo declara las combinaciones sin peones
  demostradas en [`dead-position-study.md`](dead-position-study.md); no detecta
  posiciones muertas posicionales no probadas ni hace búsqueda general de
  alcanzabilidad;
- las pruebas nuevas no cubren consumidores futuros ni sustituyen la verificación
  de dominio, persistencia o interfaz;
- no se ha ejecutado verificación visual, de accesibilidad ni offline de la
  interfaz de Jade VI;
- queda pendiente la aceptación del PO de `jv-6`.

## 4. Verificación de la IA y de los cambios del motor (`jv-7`)

Ejecutada desde la raíz del proyecto el 2026-12-24. Resultados observados:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 22 ficheros y 332 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos y 2 informativos preexistentes, salida 0 |
| `npm run build` | correcto, 84 módulos transformados, salida 0 |
| `node docs/evidence/perft-6x6.mjs` | en verde, salida 0 |
| `node docs/evidence/motor-throughput-6x6.mjs` | en verde, salida 0 |
| `node docs/evidence/ai-benchmark-6x6.mjs` | ejecutado; 90 mediciones (45 deterministas y 45 temporales) en 3 variantes × 3 fases × 5 niveles |
| `node docs/evidence/ai-pilot-6x6.mjs` | ejecutado; 18 partidas emparejadas por colores: 16 reglamentarias (todas `jaque_mate`) y 2 interrumpidas por límite experimental |

Composición de las 332 pruebas respecto a las 291 del motor:

- 24 pruebas nuevas de la IA en `src/ia/ia.test.ts` (legalidad, promoción
  autorizada, mate inmediato y retraso de derrota, determinismo con semilla,
  presupuestos y cancelación, evaluación simétrica, ausencia de mutación y
  comportamiento por nivel);
- 10 pruebas del gestor en `src/interfaz/ia-gestor.test.ts` y 4 del worker real
  con `node:worker_threads` en `src/interfaz/ia.worker.test.ts`;
- 3 pruebas nuevas en `src/motor/jade.test.ts` (ahora 51);
- las 14 pruebas de la IA heredada en `src/ia/heredado/` y las 5 del gestor
  heredado en `src/interfaz/heredado/` siguen pasando como no regresión de la
  puerta.

Cambios del motor verificados en `jv-7`:

- `esTableroForma` exige las 36 posiciones propias (`Object.hasOwn`) y rechaza
  tableros dispersos; hay regresión con `crearEstadoDesdePosicion`,
  `validarEstadoExterno` y `esPosicionMuerta`.
- Las pruebas de equivalencia de `casillasAtacadas` y `estaCasillaAtacada`
  cubren 7 posiciones representativas y partidas deterministas (semillas 1 y 42,
  24 plies) de las tres variantes.
- Benchmark reproducible `docs/evidence/motor-throughput-6x6.mjs`: la
  comprobación interna de existencia de jugada legal con salida temprana, usada
  por `evaluarTerminacion`, `esJaqueMate` y `esAhogado`, no cambia API ni
  semántica. En medio juego, `aplicarMovimiento` pasó de 12–15 µs/op a
  ~4,6–5,1 µs/op y perft de profundidad 3 de ~2,1–2,5 ms a 1,3–1,9 ms. Perft se
  conserva exacto: `imperial` 8/64/668/7022, `caballeria` 9/81/921/10557,
  `los-alamos` 10/100/1212/14332.

Perfiles de la IA fijados y medidos en `jv-7` (detalle en [`ia.md`](ia.md)):

| Nivel | Profundidad | Nodos | Tiempo (ms) | `azar` | `omiteVictoria` |
|---|---:|---:|---:|---:|---:|
| `principiante` | 1 | 500 | 100 | 0,55 | 0,5 |
| `facil` | 2 | 2 000 | 300 | 0,2 | 0 |
| `normal` | 3 | 10 000 | 800 | 0 | 0 |
| `dificil` | 4 | 30 000 | 1 500 | 0 | 0 |
| `experto` | 5 | 80 000 | 2 500 | 0 | 0 |

Todos usan profundización iterativa desde profundidad 1, sin esperas
artificiales. El campo `omiteBloqueo` se retiró: duplicaba el error aleatorio sin
comprobar la amenaza; en la revisión de perfiles sobre 500 semillas el error
deliberado fue del 86,4 % en `principiante` y del 47,6 % en `facil` antes del
ajuste, y del 56,6 % y 19,4 % después, con 0 en `normal`, `dificil` y `experto`.

Evidencia de la IA:

- `ai-benchmark-6x6.mjs`: 90 mediciones (45 deterministas con presupuesto de
  nodos y reloj inyectado 0, y 45 temporales con `presupuestoMs` del perfil y
  reloj real) en 3 variantes × 3 fases (apertura, medio juego de 20 plies con
  semilla 1 y final `3rk1/6/2p3/6/3N2/4K1 w`) × 5 niveles. Resultados
  deterministas por nivel: `principiante` 8–17 nodos y profundidad 0 con
  `error_deliberado` salvo casos sin error; `facil` 39–81 nodos y profundidad 2;
  `normal` 184–317 y profundidad 3; `dificil` 549–2671 y profundidad 4;
  `experto` 2084–10805 y profundidad 5. Mediana de nodos/s: ~94–116 mil en modo
  determinista y ~97–147 mil en modo temporal. En las posiciones medidas del
  benchmark no hubo cortes por tiempo en modo temporal; el agotamiento temporal
  se prueba con reloj inyectado.
- `ai-pilot-6x6.mjs`: 18 partidas emparejadas por colores (3 variantes × 3
  emparejamientos × 2 colores; sobrescritura común de 800 nodos,
  `presupuestoMs` infinito, semilla base 2026 y límite de 120 plies): 16
  reglamentarias (todas `jaque_mate`) y 2 interrumpidas por el límite
  experimental (`los-alamos`, `normal_vs_dificil`; no contadas como tablas), 7
  victorias blancas, 9 negras, 0 tablas, 0 ilegalidades, 0 excepciones y 0
  jugadas nulas. Duración mediana 186,7 ms, plies mediana 43,5, nodos/s mediana
  86 718 y p95 por jugada 13,4 ms (tiempos variables según máquina y carga); anomalías `partida_larga=3` y
  `bucle_repeticion=2`; 59 errores deliberados (5,8 % de plies).
- Cancelación y worker real con `node:worker_threads` (no navegador): sin
  cancelar, la búsqueda intensiva tardó 1183 ms y visitó 42 156 nodos; a los
  50 ms seguía ocupada y sin respuesta; cancelar resolvió `null` en 0,244 ms,
  terminó el worker y 100 ms después no hubo respuestas tardías. Un estado de
  fixture no persistible se rechaza en la frontera; estado y parámetros
  inválidos se responden como error y el gestor se recupera.

Cobertura de CA en `jv-7`:

- CA-20 queda satisfecho para la IA: solo propone jugadas legales, elige
  promoción autorizada, es determinista con semilla y presupuesto de nodos, y no
  muta el estado recibido.
- CA-19 queda satisfecho por la persistencia implementada en `jv-8` (sección
  5); CA-16 (previsualizaciones derivadas del catálogo en la interfaz) y la
  parte visual de CA-18 siguen pendientes de `jv-9`. La parte de dominio de
  CA-18 (la elección de color no altera que las blancas comienzan) está
  satisfecha en `jv-8`.

Límites de esta verificación:

- el piloto es exploratorio: 18 partidas dependientes, sobrescritura de 800
  nodos, tres emparejamientos y sin `principiante` ni `experto`; no permite
  afirmar equilibrio de variantes ni superioridad de niveles;
- las fases 20/100/1000 del plan experimental no se han ejecutado;
- no se probó el adaptador `Worker` del navegador/DOM ni la integración en
  `App.vue`; corresponde a `jv-9`;
- la verificación independiente delegada quedó parcial: el subagente `verify`
  denegó el uso de shell y en la revisión se retiraron herramientas. El
  orquestador absorbió y corrigió los hallazgos (manejador `onerror` en el
  gestor, retirada de la bandera `iterativa` (siempre verdadera) y de `omiteBloqueo`, y pruebas
  nuevas de mate corto/retraso de derrota y de frontera de nivel/semilla). Todas
  las ejecuciones de la puerta las realizó el orquestador;
- queda pendiente la aceptación del PO de `jv-7`.

## 5. Verificación de dominio, persistencia, progresión y Academia (`jv-8`)

Ejecutada desde la raíz del proyecto el 2026-12-24. Resultados observados:

| Comando | Resultado observado |
|---|---|
| `npm run typecheck` | sin errores, salida 0 |
| `npm test` | 26 ficheros y 404 pruebas en verde, salida 0 |
| `npm run lint` | 0 errores, 45 avisos y 2 informativos preexistentes, salida 0; ninguno en los ficheros nuevos |
| `npm run build` | correcto, 84 módulos transformados, salida 0 |
| `npx vitest run src/arquitectura.test.ts` | 10 pruebas en verde, salida 0 |
| `node docs/evidence/perft-6x6.mjs` | en verde, salida 0; `imperial` 8/64/668/7022, `caballeria` 9/81/921/10557, `los-alamos` 10/100/1212/14332 (regresión del motor sin cambios) |

Composición de las 404 pruebas respecto a las 332 de `jv-7`:

- 23 pruebas nuevas de dominio en `src/dominio/dominio.test.ts`;
- 19 pruebas nuevas de persistencia en `src/persistencia/persistencia.test.ts`;
- 14 pruebas nuevas de progresión en `src/progresion/progresion.test.ts`;
- 12 pruebas nuevas de Academia en `src/academia/academia.test.ts`;
- 4 pruebas nuevas en la guarda de arquitectura (ahora 10);
- las suites del motor, la IA, la interfaz heredada y los heredados de dominio,
  persistencia, progresión y Academia siguen pasando como no regresión de la
  puerta.

Cobertura de los criterios de `jv-8`:

- **Dominio**: creación en las tres variantes y variante `imperial` por defecto;
  configuración de modo, nivel, color y personaje; color aleatorio con azar
  inyectado sin alterar que las blancas comienzan (CA-18 en dominio); turnos de
  humano y máquina; aplicación de movimientos y promociones exclusivamente con
  `aplicarMovimiento` del motor; rechazo sin mutar por turno, jugada ilegal o
  partida terminada; resultado y motivo en jaque mate, tablas y abandono;
  abandono de ambos bandos y rechazo tras terminar; inmutabilidad de la
  variante; serie al mejor de tres (dos victorias, dos derrotas y empate en tres
  rondas); deshacer de entrenamiento reconstruido desde el historial y
  contabilizado; sugerencia determinista y legal, aviso de jaque, captura y mate
  inmediatos y contadores de ayudas; coordinación con la IA: jugada legal
  aplicada mediante el motor y respuestas obsoletas, nulas, canceladas o
  inválidas que no modifican el estado ni consumen turno.
- **Persistencia y CA-19**: claves propias `jade-vi.` con envoltorio
  `{ version, datos }`; ida y vuelta en curso y terminada en las tres variantes
  comprobando variante, tablero, turno, historial, medios movimientos,
  apariciones, resultado, motivo, ayudas, guardadaEn, transcurridoMs y versión;
  forma compacta guardada sin tablero, turno, medios movimientos ni apariciones;
  reconstrucción determinista con el motor de una partida de 99 medios
  movimientos y de la repetición siguiente que termina en `triple_repeticion`;
  recuperación de partidas terminadas por jaque mate y por abandono; promociones
  legales en `los-alamos` y rechazo de las no autorizadas; rechazo y borrado de
  JSON roto, forma inválida, movimiento ilegal, jugada tras terminar, terminación
  incoherente o variante desconocida; conservación de versiones incompatibles;
  aislamiento de registros corruptos entre claves; ausencia de contaminación con
  claves `connect4.*` y sin migración; validación al escribir en preferencias,
  instantánea, historial y logros sin sobrescribir datos válidos.
- **Progresión**: registro derivado solo de partidas reales terminadas, incluidas
  las abandonadas; `unirHistorial` y `agregarRegistro` sin duplicar por
  `partidaId` incluso con fecha o duración distintas; prueba de partida
  recuperada que, tras guardar, recargar el historial y volver a registrarla, no
  duplica entradas, estadísticas ni logros; persistencia y recarga de logros;
  estadísticas globales y por variante/nivel/modo sin ceros inventados
  (`porcentajeVictorias` es `null` sin partidas y los grupos vacíos no
  aparecen); rachas, duración media, actividad de 14 días, paginación y filtros;
  `estadoLogros` devuelve los ocho logros con meta, valor y estado conseguido o
  no conseguido; catálogo de ocho logros sin ampliar y con desbloqueo único.
- **Academia**: cuatro lecciones con ids únicos que cubren las tres variantes;
  cada posición, paso de demostración y solución se valida con el motor real
  (sin terminar antes del último paso y con el resultado esperado en él);
  ejercicio de desarrollo con dos soluciones válidas, ejercicio de mate con
  criterio `jaque_mate` que acepta los dos mates legales y rechaza jugadas no
  letales, y ejercicio de promoción en `los-alamos` que acepta `Q` y `R`, rechaza
  `N` por llevar a posición muerta y comprueba que `B` no existe en la variante.
  No hay persistencia de progreso académico ni reglas de movimiento duplicadas.
- **Arquitectura**: las capas nuevas son puras, no importan Vue, interfaz ni
  heredados; la Academia solo importa el motor y módulos propios; el adaptador
  de la interfaz es el único que toca `localStorage` (también en `.vue`); las
  capas nuevas de dominio, persistencia, progresión y Academia no contienen
  conceptos de Connect IV y la persistencia usa solo claves `jade-vi.`.

Defectos encontrados en la revisión y corregidos antes del cierre:

- `esJugadaCorrecta` evaluaba cualquier paso contra la posición inicial: los
  ejercicios pasan a un único paso (`paso`) y la función lo valida contra la
  posición del ejercicio.
- `guardarInstantanea` y `guardarPreferencias` silenciaban el fallo de
  escritura: ahora devuelven booleano y validan antes de escribir, igual que
  `guardarHistorial` y `guardarLogros`, sin sobrescribir datos válidos.
- `instantanea.ts` duplicaba literales de promociones y motivos del motor: las
  promociones se derivan del catálogo y la forma ya no mantiene una lista de
  motivos; la reconstrucción con el motor valida el motivo exacto.
- La guarda de arquitectura no miraba los `.vue` de interfaz; ahora los incluye
  en la comprobación de `localStorage`.

Límites de esta verificación:

- La verificación independiente delegada (`verify`) quedó parcial: el entorno le
  denegó shell y parte de las lecturas. Su contraste fue estático y no alcanzó
  Academia ni la guarda de arquitectura. La ejecución de la puerta y el contraste
  dinámico los realizó el orquestador. La revisión independiente (`review`) leyó
  todo el código nuevo y las pruebas de dominio y persistencia, pero no
  `progresion.test.ts` ni `academia.test.ts`; sus tres defectos reales fueron
  corregidos y re-verificados por el orquestador.
- No se ha verificado en navegador la interfaz de Jade VI, el adaptador de
  Worker del navegador, la persistencia real en `localStorage`/PWA ni la
  presentación visual de la Academia; corresponde a `jv-9`.
- No se ha implementado migración de partidas de CONNECT IV a Jade VI.
- El catálogo de ocho logros no se amplió ni se añadieron condiciones
  específicas por variante; la variante queda en el historial y en las
  estadísticas por variante. La secuencia de cierre de ronda de la serie y el
  registro único de la partida terminal son responsabilidad de la interfaz de
  `jv-9` (documentado en [`domain.md`](domain.md)).
- `sugerirMovimiento` es síncrono y usa el presupuesto de nodos del nivel con
  reloj constante; en niveles altos puede bloquear el hilo si se llama desde la
  interfaz, que puede usar la ruta del worker si lo necesita.

## 6. Verificación documental de esta fase

Comprobaciones de documentación ejecutadas en esta fase de `jv-8`:

- creación de [`domain.md`](domain.md) con el contrato de dominio, persistencia,
  progresión y Academia y sus enlaces relativos;
- coherencia de enlaces entre `domain.md`, `motor.md`, `ia.md`, `PRD.md`,
  `DESIGN.md`, `verificacion.md`, `AGENTS.md` y `README.md`;
- actualización de `PRD.md`, `AGENTS.md`, `README.md`, `ia.md`, `motor.md` y
  `verificacion.md` para distinguir lo implementado en `jv-8` de lo pendiente en
  `jv-9` y de los heredados aislados;
- ausencia de referencias a código heredado como capa activa en las capas nuevas
  y en la documentación de producto.

Esta verificación documental no acredita comportamiento implementado.

## 7. Cobertura de la IA y fases experimentales pendientes

La verificación de `jv-7` cubre legalidad, promoción autorizada, terminales,
presupuestos, cancelación con worker real en Node, determinismo con semilla y no
mutación del estado.

Queda pendiente:

- adaptador de `Worker` del navegador/DOM e integración en `App.vue` (`jv-9`);
- verificación en navegador de la interfaz y de la IA integrada (`jv-9`);
- ejecución de las fases progresivas de 20, 100 y 1000 partidas de
  [`variant-evaluation-plan.md`](variant-evaluation-plan.md), con diversidad de
  aperturas, dependencia de partidas emparejadas e intervalos cuando proceda;
- cualquier afirmación de equilibrio de variantes o superioridad de niveles,
  prohibida sin muestra e intervalos conforme al plan.

## 8. Plan de verificación de interfaz

Cuando exista la interfaz de Jade VI (`jv-9` y rondas de verificación):

- comprobación en Chromium con Playwright;
- ambos temas aprobados (claro y oscuro);
- anchos de 1440, 1024, 768, 390 y 320 px;
- `prefers-reduced-motion` y sonido desactivado;
- navegación completa por teclado, foco visible, tablero de 36 casillas,
  promoción y diálogos;
- medición de contraste AA;
- PWA offline y funcionamiento sin red;
- accesibilidad según [`accesibilidad.md`](accesibilidad.md).

## 9. Lo que no está verificado

- El motor puro 6×6 está verificado en la parte de CA-01 a CA-18 indicada en la
  sección 3; CA-19 queda satisfecho por la persistencia de `jv-8` (sección 5).
  CA-16 (previsualizaciones derivadas en interfaz) y la parte visual de CA-18
  quedan pendientes de `jv-9`.
- La IA 6×6 está verificada en Node en `jv-7`; CA-20 está satisfecho para la
  IA. No se ha probado el adaptador `Worker` del navegador/DOM ni la integración
  en la interfaz de Jade VI (`jv-9`).
- El dominio, la persistencia, la progresión y la Academia de Jade VI están
  implementados y verificados en Node en `jv-8`; no se ha verificado su uso
  desde la interfaz real, el almacenamiento real del navegador ni la PWA.
- No se ha realizado verificación visual, de accesibilidad ni offline de la
  interfaz de Jade VI.
- La verificación independiente delegada de `jv-8` quedó parcial por denegación
  de herramientas del entorno; la ejecución de la puerta la realizó el
  orquestador y la limitación está declarada en la sección 5. Las fases
  experimentales 20/100/1000 del plan no se han ejecutado; el piloto de 18
  partidas es exploratorio y no permite afirmar equilibrio ni superioridad.
- La verificación documental no mide el contraste, el comportamiento ni el
  rendimiento del producto pendiente.
- Los resultados de la base heredada no se trasladan como evidencia de Jade VI,
  salvo que sus suites siguen pasando como no regresión de la puerta.
- La aceptación del PO de `jv-8` queda pendiente.

## 10. Fuentes y referencias

- Reglamento y catálogo: [`rules-and-variants.md`](rules-and-variants.md).
- Plan de evaluación: [`variant-evaluation-plan.md`](variant-evaluation-plan.md).
- Estudio de posición muerta: [`dead-position-study.md`](dead-position-study.md)
  y [`evidence/dead-position-6x6.mjs`](evidence/dead-position-6x6.mjs).
- Evidencia de perft: [`evidence/perft-6x6.mjs`](evidence/perft-6x6.mjs).
- Evidencia de rendimiento del motor:
  [`evidence/motor-throughput-6x6.mjs`](evidence/motor-throughput-6x6.mjs).
- Evidencia de la IA: [`evidence/ai-benchmark-6x6.mjs`](evidence/ai-benchmark-6x6.mjs)
  y [`evidence/ai-pilot-6x6.mjs`](evidence/ai-pilot-6x6.mjs).
- Motor: [`motor.md`](motor.md). IA: [`ia.md`](ia.md). Dominio, persistencia,
  progresión y Academia: [`domain.md`](domain.md).
- Accesibilidad: [`accesibilidad.md`](accesibilidad.md).
- Producto y diseño: [`PRD.md`](PRD.md) y [`DESIGN.md`](DESIGN.md).

# Dominio, persistencia, progresión y Academia de Jade VI

Contrato de referencia de las capas implementadas en `jv-8` sobre el motor puro
de ajedrez 6×6 y la IA de `jv-6` y `jv-7`. La fuente normativa de reglas y
variantes sigue siendo [`rules-and-variants.md`](rules-and-variants.md); el
motor está descrito en [`motor.md`](motor.md) y la IA en [`ia.md`](ia.md). Este
documento describe las capas consumidoras y no reproduce el reglamento ni
sustituye sus pruebas.

La interfaz de Jade VI implementada en `jv-9` en `src/interfaz/` consume estas
capas nuevas a través de `App.vue`, `PreparacionPartida.vue`, `VistaProgreso.vue`
y `Academia.vue`; el cierre idempotente de partida vive en
`src/interfaz/cierre.ts`. Los restos heredados de CONNECT IV se retiraron en
`jv-10`.

## 1. Frontera y pureza

- `src/dominio/`, `src/persistencia/`, `src/progresion/` y `src/academia/` son
  capas puras: no importan Vue, componentes, la interfaz ni APIs del navegador.
- El dominio consume el motor (`src/motor/`) y el contrato de búsqueda de la IA
  (`src/ia/`). La Academia consume solo el motor. La persistencia recibe un
  puerto de almacenamiento inyectado; solo `src/interfaz/almacen-local.ts` toca
  el almacenamiento del navegador. La interfaz nueva (`src/interfaz/`) orquesta
  estas capas y el cierre idempotente de partida está en `src/interfaz/cierre.ts`.
- Ninguna capa nueva duplica reglas de movimiento, promoción, detección de
  terminales ni búsqueda: la legalidad la decide el motor y la jugada de la IA
  la propone `src/ia/`.
- Las capas nuevas no usan datos ni conceptos de versiones anteriores de la
  aplicación ni migran sus claves.
- La guarda de arquitectura vive en `src/arquitectura.test.ts`.

## 2. Dominio (`src/dominio/`)

### 2.1 Partida y configuración

`partida.ts` expone:

- `MODOS_JUEGO` (`clasica`, `rapida`, `mejor_de_tres`, `entrenamiento`) y
  `ModoJuego`.
- `COLORES` (`blancas`, `negras`, `aleatorio`) y `ColorElegido`; `ColorHumano`
  es `Bando` (`blancas` o `negras`).
- `PERSONAJES_HUMANOS` (`estratega`, `ingeniera`, `profesor`, `aristocrata`,
  `capitan`), `PersonajeHumano` y `PERSONAJE_PREDETERMINADO` (`estratega`). La
  personalidad no altera reglas, dificultad ni variantes, pero cada personaje
  acumula sus propias condecoraciones (`jv-88`).
- `RESULTADOS` (`victoria`, `derrota`, `tablas`) y `Resultado`.
- `AyudasPartida` con contadores `sugerencias`, `avisos` y `deshaceres`.
- `Partida`: `id` (identidad única de la instancia, cadena no vacía, aportada
  por quien la crea), `estado` (`EstadoPartida` del motor, con variante,
  tablero, turno, contador de medios movimientos, apariciones, historial y
  terminación), `modo`, `nivel` (`NivelIa`), `colorHumano`, `personaje` y
  `ayudas`.
- `OpcionesPartida` y `crearPartida(opciones)`: valida campos y variante,
  construye el estado con `crearEstadoInicial` y resuelve `color: "aleatorio"`
  con un azar inyectable (`azar?: () => number`, umbral 0,5; por defecto
  `Math.random`). La elección de color no altera que las blancas comienzan:
  el turno inicial del motor es siempre `blancas` (CA-18 en dominio).
- Guardas `esModoJuego`, `esColorElegido`, `esColorHumano`,
  `esPersonajeHumano` y `esResultado`.

### 2.2 Consultas, transiciones y ayudas

- `partidaTerminada`, `esTurnoHumano`, `esTurnoMaquina`, `puedeJugarHumano`.
- `resultadoPartida(partida)` devuelve `victoria`, `derrota`, `tablas` o `null`
  desde la perspectiva del color humano; `motivoTerminacion(partida)`.
- `aplicarMovimiento(partida, movimiento)` aplica exclusivamente el
  `aplicarMovimiento` del motor; devuelve una partida nueva o `null` sin mutar
  ni consumir turno. `aplicarMovimientoHumano` y `aplicarMovimientoMaquina`
  exigen el turno correspondiente. Las promociones obligatorias y autorizadas
  por variante las valida el motor.
- `abandonarPartida(partida, bando)` delega en `abandonar` del motor (derrota
  del bando que abandona; rechazo tras terminar).
- Ayudas: `registrarSugerencia` y `registrarAviso` incrementan sus contadores;
  `sugerirMovimiento(partida)` es determinista para el bando humano cuando le
  toca jugar (IA con presupuesto de nodos del nivel, azar inyectado constante,
  reloj constante y sin límite temporal); es síncrono, así que en niveles altos
  puede bloquear el hilo si se llama desde la interfaz, que puede preferir la
  ruta del worker para mostrar sugerencias; `avisoPartida(partida)` devuelve
  `{ enJaque, capturaInmediata, mateInmediato }` calculando con el motor;
  `ayudasUsadas` y `usoAyudas`.
- Entrenamiento: `deshacerPermitido` exige modo `entrenamiento` y alguna jugada
  del color humano; `deshacerRonda` localiza la última jugada humana por
  paridad del historial, reconstruye el estado desde la posición inicial con el
  motor, devuelve el turno a la persona, contabiliza `deshaceres` y limpia una
  terminación previa. Fuera de entrenamiento o sin jugada humana devuelve
  `null`.

### 2.3 Coordinación con la IA

- `buscarJugadaMaquina(partida, opciones?)` llama a `buscarMovimiento` de
  `src/ia/` solo cuando es turno de máquina y devuelve `null` en otro caso.
- `aplicarRespuestaMaquina(partida, idPartida, resultado)` devuelve la misma
  partida sin cambios cuando la respuesta es obsoleta (`idPartida` distinto),
  no es turno de máquina, es `null` (cancelada o no disponible), tiene
  `motivoFin === "cancelada"`, no trae movimiento o el movimiento no pasa por
  `aplicarMovimiento` del motor (inválido). Una respuesta válida se incorpora
  solo a través del motor. La partida nunca queda bloqueada ni con el turno
  consumido tras un rechazo.

### 2.4 Serie al mejor de tres

`serie.ts` expone `RESULTADOS_SERIE` (`ganada`, `perdida`, `empate`),
`ResultadoSerie`, `Serie { variante, nivel, victorias, derrotas, tablas, ronda }`,
`crearSerie(variante, nivel)`, `registrarResultado(serie, resultado)`,
`serieTerminada` (dos victorias, dos derrotas o tres rondas) y
`resultadoSerie` (`ganada`, `perdida`, `empate` o `null`). Las tablas cuentan
como ronda jugada y no suman victoria.

## 3. Persistencia (`src/persistencia/`)

- Puerto `Almacen` (`obtener`, `poner`, `quitar`, `claves`) y
  `crearAlmacenMemoria` para pruebas.
- `registro.ts`: `VERSION_ESQUEMA = 1`, `CLAVES` con prefijo `jade-vi.`
  (`instantanea`, `preferencias`, `historial`, `logros`), envoltorio
  `{ version, datos }`, `guardarRegistro` y `cargarRegistro`. Un registro
  ausente se informa como `ausente`; uno con versión distinta como
  `incompatible` (se conserva); uno con JSON inválido o forma inválida como
  `corrupto` (se elimina solo esa clave). Los registros independientes están
  aislados y no se comparten claves con versiones anteriores; no existe
  migración.
- `preferencias.ts`: `Preferencias` con `apariencia`, `sonido`, `nivel`, `modo`,
  `variante`, `color` (`ColorElegido`), `ayudas` y `personaje`;
  `PREFERENCIAS_POR_DEFECTO` usa `imperial`, `blancas`, `normal`, `clasica`,
  ayudas activas y `PERSONAJE_PREDETERMINADO` (`estratega`); `esPreferencias`,
  `cargarPreferencias` y `guardarPreferencias`. La variante y el color
  desconocidos se rechazan; no se aceptan registros heredados incompletos.
  `guardarPreferencias` valida antes de escribir y devuelve `false` si el dato
  no tiene forma válida o el almacén no pudo escribir.
- `instantanea.ts`: `Instantanea { partida, serie, guardadaEn, transcurridoMs }`
  y `cargarInstantanea`, `guardarInstantanea`, `borrarInstantanea`.
  - La forma persistida es **compacta**: `partida` guarda `id`, `variante`,
    `modo`, `nivel`, `colorHumano`, `personaje`, `ayudas`, `historial` y
    `terminacion`; además `serie`, `guardadaEn` y `transcurridoMs`. No se
    guardan tablero, turno, contador de medios movimientos ni registro de
    apariciones porque son reconstruibles de forma determinista desde el
    historial (CA-19).
  - Al cargar se valida la forma y se reconstruye el estado con el motor:
    `crearEstadoInicial(variante)` y `aplicarMovimiento` para cada movimiento
    del historial. Se rechaza (y se borra la clave como corrupta) si un
    movimiento es ilegal, si se intenta jugar sobre una partida terminada, si
    una promoción no es autorizada por la variante, si la terminación
    reconstruida no coincide con la guardada o si la guardada no es `null` ni
    un abandono coherente (resultado no tablas, aplicado con `abandonar`).
    Una partida reconstruida no terminal con terminación guardada `null` se
    acepta. El resultado expuesto incluye la `Partida` completa con estado
    reconstruido: variante, tablero, turno, medios movimientos, apariciones,
    historial y terminación.
  - El modo `mejor_de_tres` exige `serie` coherente con variante y nivel de la
    partida; los demás modos exigen `serie: null`.
  - `guardarInstantanea` valida la forma compacta antes de escribir y devuelve
    `false` si no es válida o el almacén no pudo escribir; no sobrescribe datos
    con un registro inválido. Las escrituras equivalentes de historial y logros también validan antes
    de escribir.
  - La interfaz nueva cierra cada partida y cada ronda una sola vez mediante
    `cerrarPartidaEnAlmacen` en `src/interfaz/cierre.ts`: avanza la serie una
    sola vez por ronda reconocible en el id (`-rN`), registra el historial de
    forma idempotente por `partidaId`, desbloquea solo logros nuevos y conserva
    la instantánea mientras la serie siga abierta o el cierre esté incompleto; si
    historial y logros se guardaron y la serie terminó, borra la instantánea. Si
    el almacén falla, la instantánea terminal se conserva para reintentar el
    cierre al recargar. Repetir el cierre sobre la misma partida no duplica
    historial, logros ni avance de serie.
  - Desde `jv-88`, el cierre evalúa los logros sobre el historial filtrado por el
    personaje de la partida y desbloquea solo los nuevos de ese personaje,
    conservando la fusión con los logros guardados; `ResultadoCierre.logros` es
    el mapa `LogrosPorPersonaje`.
- Los datos de partidas terminadas, estadísticas y logros se guardan en
  `jade-vi.historial` y `jade-vi.logros` mediante los módulos de progresión.
  `jade-vi.logros` guarda un mapa `LogrosPorPersonaje` (una lista por
  personaje). `VERSION_ESQUEMA` y `CLAVES` no cambian con `jv-88`; el historial
  y los logros antiguos válidos se conservan y, al leerlos, los registros sin
  `personaje` se normalizan a `PERSONAJE_PREDETERMINADO` y la lista global
  antigua de logros se atribuye a `estratega`.

### 3.1 Sincronización entre pestañas

La interfaz escucha cambios `storage` de las claves propias mediante
`src/interfaz/sincronizacion-pestanas.ts`. Recarga historial y logros y aplica
preferencias sin volver a escribir el registro recibido. Las lecturas remotas
no eliminan registros corruptos. No cambian las claves ni el esquema persistido.

Un cambio externo de instantánea protege el guardado cuando hay jugadas o
una serie abierta, localmente o en el guardado externo, o una instantánea
incompatible. Fuera de esos casos no activa el bloqueo. Durante el conflicto,
jugar, cerrar la partida o desmontar la interfaz no sobrescribe ni elimina la
instantánea ajena. Confirmar una
partida nueva permite sustituirla y recuperar el guardado; cancelar conserva
la protección. Una instantánea de versión incompatible mantiene su protección.

Los eventos no constituyen una transacción: dos escrituras casi simultáneas
siguen sujetas a la última escritura de `localStorage`. La sincronización no
conecta distintos navegadores ni el perfil de escritorio.

## 4. Progresión (`src/progresion/`)

- `historial.ts`: `RegistroPartida` con `fecha`, `partidaId` (identidad de la
  partida), `variante`, `modo`, `nivel`, `personaje`, `resultado`, `duracionMs`,
  `movimientos`, `ayudas` y `serie`; `crearRegistro(datos)` devuelve `null` si
  la partida sigue en curso y si no deriva la entrada desde el estado real,
  incluidas las partidas abandonadas; toma `personaje` de `Partida.personaje`.
  `esRegistroPartida` y `esHistorial` validan forma estricta. `cargarHistorial`
  acepta registros antiguos sin `personaje` y los normaliza en lectura a
  `PERSONAJE_PREDETERMINADO` (`estratega`).
- Idempotencia: `unirHistorial(guardado, actual)` conserva el orden y no
  duplica entradas con el mismo `partidaId`; `agregarRegistro(historial,
  registro)` añade solo si no existe esa partida. Una partida recuperada que se
  registre de nuevo (con otra fecha o duración) no duplica entradas,
  estadísticas ni logros, también tras recargar el historial del almacén.
- `guardarHistorial` y `guardarLogros` validan antes de escribir y devuelven
  `false` si el dato no tiene forma válida o el almacén no pudo escribir.
- `estadisticas.ts`: `calcularEstadisticas(registros, hoy)` deriva totales,
  victorias, derrotas, tablas, porcentaje (o `null` sin partidas), rachas
  actual y mejor, duración media (ignora duraciones 0), partidas con ayudas,
  grupos `porVariante`, `porNivel` y `porModo` solo con partidas reales
  (sin grupos vacíos ni ceros inventados), y actividad de 14 días UTC;
  `paginarHistorial` filtra por `todas`, `victorias`, `derrotas` o `tablas`
  y pagina del más reciente al más antiguo.
- `logros.ts`: conserva el catálogo existente de ocho logros objetivos
  (`primera_victoria`, `racha_tres`, `victoria_facil`, `victoria_dificil`,
  `victoria_experto`, `victoria_sin_ayudas`, `diez_partidas`,
  `serie_ganada`), sin ampliarlo ni añadir reglas nuevas. Se evalúan solo
  desde el historial real; `nuevosLogros` desbloquea una vez y `estadoLogros`
  devuelve los ocho con `meta`, `valor` y `conseguido` para la interfaz.
  Desde `jv-88`, cada uno de los cinco personajes humanos tiene sus propios
  ocho logros: `LogrosPorPersonaje` es el mapa por personaje,
  `LOGROS_POR_PERSONAJE_VACIO` su valor vacío, `esLogrosPorPersonaje` valida el
  mapa y `historialDePersonaje(historial, personaje)` filtra el historial por
  personaje, de modo que la racha y las diez partidas cuentan solo las partidas
  de ese personaje. `cargarLogros` acepta el mapa o la lista global antigua
  (que atribuye a `estratega`), `guardarLogros` guarda el mapa en
  `jade-vi.logros` y valida la forma antes de escribir.

## 5. Academia (`src/academia/`)

- Tipos puros en `tipos.ts`: `Jugada` (casillas `a1`–`f6` y promoción),
  `PasoDemostracion`, `Demostracion` (`variante`, `posicion`, pasos y cierre),
  `CriterioSolucion` (`jugada`, `una_de`, `jaque_mate` o `promocion` con
  piezas opcionales), `PasoEjercicio`, `Ejercicio` (con un único `paso`) y
  `Leccion`.
- `ejercicios.ts` decide legalidad y soluciones con el motor: `aMovimiento`,
  `estadoDePosicion`, `estadoDemostracion`, `estadoEjercicio`,
  `solucionesValidas`, `esSolucionValida` y `esJugadaCorrecta(ejercicio,
  movimiento)`. Un criterio
  `una_de` acepta cualquiera de las jugadas listadas; `jaque_mate` acepta toda
  jugada legal que deje terminación `jaque_mate`; `promocion` exige promoción
  legal y, si se indican `piezas`, que pertenezca a esa lista. No existe
  progreso académico persistido: el estado de la lección y del ejercicio vive
  en memoria.
- `contenidos.ts` define `LECCIONES` con ocho lecciones:
  1. `tablero-y-piezas` (`imperial`): coordenadas, salto del caballo y avance
     del peón; demostración desde la posición inicial y ejercicio de captura
     con el caballo.
  2. `desarrollo-y-centro` (`caballeria`): desarrollo de caballos hacia el
     centro; ejercicio con dos soluciones válidas (`b1-c3` y `f1-e3`).
  3. `jaque-y-jaque-mate` (`imperial`): demostración jaque-respuesta-mate y
     ejercicio de mate en una con dos mates válidos.
  4. `promocion-y-finales` (`los-alamos`): demostración de promoción a dama y
     mate; ejercicio de promoción donde `Q` y `R` conservan material de mate,
     `N` es legal pero lleva a posición muerta y `B` no existe en la variante.
  5. `ataque-doble` (`caballeria`): demostración de horquilla de caballo sobre
     el rey y una torre; ejercicio de un único salto (`c3-e4`) que ataca dama y
     torre a la vez.
  6. `clavadas-y-enfiladas` (`imperial`): demostración de clavada absoluta del
     alfil sobre un caballo contra su rey; ejercicio de enfilada (`a3-a5`) sobre
     el rey y la torre que queda detrás.
  7. `estructura-de-peones` (`los-alamos`): demostración de una captura que crea
     un peón pasado y su avance; ejercicio con dos capturas válidas (`d4-c5` y
     `d4-e5`) que crean un peón pasado.
  8. `defensa-y-contraataque` (`imperial`): demostración que responde al jaque
     capturando con jaque y amenazando un caballo; ejercicio de una captura
     (`d3-c2`) que responde al jaque y da jaque.
- Todas las posiciones, pasos de demostración y soluciones están validadas
  contra el motor en `src/academia/academia.test.ts`, que también comprueba la
  terminología «columnas»/«filas», el centro `c3, d3, c4 y d4`, las tres
  respuestas al jaque y coherencias tácticas concretas de los textos (`jv-56`);
  la presentación visual está implementada en `src/interfaz/academia/Academia.vue`
  (`jv-9`, refinada en `jv-56` con capitulares ilustradas en
  `public/art/jade-vi/capitulares/`).

## 6. Integración en la interfaz (`jv-9`)

La interfaz de Jade VI implementada en `src/interfaz/` consume las APIs
anteriores: crear partidas con variante, color y personaje; aplicar movimientos
del humano y de la IA pasando siempre por el dominio; gestionar turnos, ayuda,
abandono y deshacer de entrenamiento; guardar y recuperar instantánea compacta;
cerrar partidas de forma idempotente en `src/interfaz/cierre.ts`; mostrar
estadísticas globales y por variante, estado de los ocho logros por personaje y
las ocho lecciones de Academia. Desde `jv-88`, Inicio y Duelo muestran la vitrina del
personaje activo (en Duelo, el de la partida) con subtítulo y contador con el
nombre del personaje; Progreso incluye un selector de los cinco personajes
(botones `.boton.filtro` en `fieldset.logros-personajes`) y su contador y texto
accesible con el personaje; el diálogo de nueva condecoración muestra
`Condecoración de {personaje}`. La persistencia del navegador se concentra en
`src/interfaz/almacen-local.ts`. La sesión real puntual en Chromium headless
registrada en [`verificacion.md`](verificacion.md) comprobó partida con Worker
real, sugerencia, recarga con recuperación de la partida y cierre en navegador;
las comprobaciones completas en navegador (integración visual, `localStorage`
real persistente, PWA en otros flujos y accesibilidad) quedan pendientes y no se
declaran verificadas.

## 7. Verificación

La batería de `jv-8` cubre dominio, persistencia, progresión, Academia y la
guarda de arquitectura; `jv-9` añade pruebas de interfaz, cierre idempotente,
formato, temas, textos, sonido y PWA. El detalle de comandos, resultados y
límites está en [`verificacion.md`](verificacion.md).

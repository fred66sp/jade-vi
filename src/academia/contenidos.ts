/**
 * Contenido didáctico de la Academia de Estrategia de Jade VI (docs/PRD.md).
 * Las posiciones y jugadas están validadas contra el motor real; los textos son
 * contenido de producto, no interfaz.
 */
import type { Leccion } from "./tipos.ts";

const TABLERO_Y_PIEZAS: Leccion = {
  id: "tablero-y-piezas",
  numero: "I",
  titulo: "El tablero y las piezas",
  resumen: "Coordenadas, salto del caballo y avance del peón en el tablero 6×6.",
  conceptos: ["Coordenadas", "Caballo", "Peón"],
  explicacion: [
    "El tablero tiene seis columnas (a–f) y seis filas (1–6). Cada casilla se nombra uniendo su columna y su fila: las cuatro casillas centrales son c3, d3, c4 y d4, y a1 es la esquina inferior izquierda.",
    "La torre se mueve por filas y columnas, el caballo salta en L —dos casillas en una dirección y una en la perpendicular— y el peón avanza una casilla hacia delante y captura en diagonal.",
    "Antes de jugar, identifica de qué casilla sale la pieza, a cuál llega y qué piezas hay en el camino o en la casilla de destino.",
  ],
  principio: "Nombrar con exactitud las casillas es el primer paso para calcular con claridad.",
  demostracion: {
    variante: "imperial",
    posicion: "rnbqkr/pppppp/6/6/PPPPPP/RNBQKR w",
    pasos: [
      {
        jugada: { desde: "b1", hasta: "c3", promocion: null },
        texto:
          "El caballo blanco salta de b1 a c3: una columna a la derecha y dos filas hacia delante. Su salto ignora las piezas intermedias.",
      },
      {
        jugada: { desde: "e5", hasta: "e4", promocion: null },
        texto: "El peón negro avanza de e5 a e4, una sola fila hacia delante, sin capturar.",
      },
      {
        jugada: { desde: "c3", hasta: "d5", promocion: null },
        texto:
          "El caballo blanco vuelve a saltar en L, de c3 a d5, y captura el peón negro que ocupaba esa casilla.",
      },
    ],
    cierre:
      "Has visto dos saltos de caballo (b1-c3 y c3-d5) y un avance de peón (e5-e4) descritos por sus casillas.",
  },
  ejercicio: {
    variante: "imperial",
    posicion: "5k/6/6/2p3/4N1/R2K2 w",
    paso: {
      enunciado: "El caballo blanco de e2 puede capturar al peón negro. Encuentra la captura en coordenadas.",
      pista:
        "Prueba los saltos en L desde e2 —dos columnas y una fila, o una columna y dos filas— y localiza cuál alcanza una casilla con peón negro.",
      criterio: { tipo: "jugada", jugada: { desde: "e2", hasta: "c3", promocion: null } },
      textoAcierto:
        "e2-c3: el caballo salta dos columnas a la izquierda y una fila hacia delante, y captura el peón negro de c3.",
    },
    conclusion: "Comprobar la forma del salto y la casilla de destino evita intentar capturas imposibles.",
  },
  conclusion:
    "Para revisar una jugada, nombra su casilla de origen y su destino y compara ese trayecto con el movimiento propio de la pieza.",
};

const DESARROLLO_Y_CENTRO: Leccion = {
  id: "desarrollo-y-centro",
  numero: "II",
  titulo: "Desarrollo y centro",
  resumen: "Saca tus caballos hacia el centro en lugar de dejarlos en la fila inicial.",
  conceptos: ["Desarrollo", "Centro", "Tiempo"],
  explicacion: [
    "En la variante Caballería los caballos empiezan en b1 y f1, y los de las negras en b6 y f6. Un caballo alcanza hasta ocho casillas desde c3, pero solo tres desde b1.",
    "Desarrollar es sacar las piezas de su casilla inicial para que participen en la partida. Mover un caballo a c3 o a e3 lo activa y amplía sus opciones de juego.",
    "El centro (c3, d3, c4 y d4) conecta todas las zonas del tablero. Conviene ocuparlo con piezas que tengan apoyo o salidas seguras.",
  ],
  principio: "Saca las piezas hacia el centro y coordínalas antes de lanzar un ataque.",
  demostracion: {
    variante: "caballeria",
    posicion: "rnbqkn/pppppp/6/6/PPPPPP/RNBQKN w",
    pasos: [
      {
        jugada: { desde: "b1", hasta: "c3", promocion: null },
        texto: "El caballo blanco sale de b1 a c3, una de las cuatro casillas centrales, y gana movilidad.",
      },
      {
        jugada: { desde: "b6", hasta: "c4", promocion: null },
        texto: "Las negras responden desarrollando su caballo de b6 a c4, también en el centro.",
      },
      {
        jugada: { desde: "d2", hasta: "d3", promocion: null },
        texto:
          "El peón blanco avanza de d2 a d3 y ataca al caballo negro de c4. El caballo tiene cinco saltos legales, pero solo volver a b6 cae en una casilla sin recaptura inmediata.",
      },
    ],
    cierre:
      "El peón de d3 controla el centro y ataca al caballo rival: desarrollar hacia el centro exige mirar también dónde quedan expuestas las piezas.",
  },
  ejercicio: {
    variante: "caballeria",
    posicion: "rnbqkn/pppppp/6/6/PPPPPP/RNBQKN w",
    paso: {
      enunciado: "Desarrolla un caballo blanco hacia una casilla central.",
      pista: "Tienes caballos en b1 y f1: localiza los saltos que aterrizan en c3 o en e3.",
      criterio: {
        tipo: "una_de",
        jugadas: [
          { desde: "b1", hasta: "c3", promocion: null },
          { desde: "f1", hasta: "e3", promocion: null },
        ],
      },
      textoAcierto:
        "Tanto b1-c3 como f1-e3 sacan un caballo de su casilla inicial y lo sitúan en una casilla desde la que controla más terreno.",
    },
    conclusion:
      "Desarrollar caballos a c3 o e3 los activa de verdad; mover solo peones al principio no saca a las piezas de salto.",
  },
  conclusion:
    "En los primeros movimientos vigila qué caballos siguen sin salir de su casilla inicial antes de repetir peones.",
};

const JAQUE_Y_JAQUE_MATE: Leccion = {
  id: "jaque-y-jaque-mate",
  numero: "III",
  titulo: "Jaque y jaque mate",
  resumen: "Diferencia entre amenazar al rey y darle el golpe definitivo sin salida.",
  conceptos: ["Jaque", "Jaque mate", "Respuesta forzada"],
  explicacion: [
    "Un jaque es un ataque directo al rey. No termina la partida: obliga a responder en el acto moviendo el rey a una casilla segura, capturando la pieza atacante o interponiendo otra pieza cuando sea posible.",
    "El jaque mate es un jaque sin ninguna respuesta legal: no queda casilla segura para el rey, ni se puede capturar a la atacante ni bloquear el ataque. En ese momento la partida termina con victoria para quien da mate.",
    "Para calcular mate, reduce las casillas libres del rey rival antes del golpe y revisa sus respuestas posibles. Si el ataque se puede bloquear o la pieza atacante se puede capturar, todavía no es mate.",
  ],
  principio:
    "Cuenta las respuestas legales antes de dar el golpe: mientras quede una sola, todavía no hay mate.",
  demostracion: {
    variante: "imperial",
    posicion: "6/6/3K1k/6/6/4Q1 w",
    pasos: [
      {
        jugada: { desde: "e1", hasta: "e3", promocion: null },
        texto: "La dama blanca sube de e1 a e3 y da jaque al rey negro de f4: la ataca por la diagonal.",
      },
      {
        jugada: { desde: "f4", hasta: "f5", promocion: null },
        texto:
          "La única respuesta legal del rey negro es f4-f5: la dama de e3 está protegida por el rey blanco de d4 y el resto de casillas de escape están atacadas o fuera del tablero.",
      },
      {
        jugada: { desde: "e3", hasta: "e5", promocion: null },
        texto:
          "La dama avanza de e3 a e5 y da jaque mate: ataca al rey de f5 y sus casillas de huida, y el rey blanco de d4 protege a la dama para que no pueda ser capturada.",
      },
    ],
    cierre:
      "Primero el rey negro tuvo una única casilla de escape y después ninguna: controlar las salidas y proteger a la pieza atacante convierte el jaque en mate.",
  },
  ejercicio: {
    variante: "imperial",
    posicion: "6/6/3K2/5k/6/2Q3 w",
    paso: {
      enunciado: "Da jaque mate en una sola jugada con las piezas blancas.",
      pista:
        "Encuentra todas las casillas desde las que tu dama ataque al rey de f3 sin que él tenga escapatoria.",
      criterio: { tipo: "jaque_mate" },
      textoAcierto:
        "El ataque deja al rey negro en jaque mate: no hay casilla segura, ni captura de la atacante ni interposición posible.",
    },
    conclusion: "Para confirmar un mate, descarta una a una las tres formas de responder al jaque.",
  },
  conclusion:
    "Al buscar jaque mate, combina tus piezas para protegerse entre sí y cerrar todas las salidas del rey rival.",
};

const PROMOCION_Y_FINALES: Leccion = {
  id: "promocion-y-finales",
  numero: "IV",
  titulo: "Promoción y finales",
  resumen: "Convertir un peón en la pieza adecuada para dar mate y no estancar la partida.",
  conceptos: ["Promoción", "Finales", "Posición muerta"],
  explicacion: [
    "Cuando un peón alcanza la última fila —la 6 para las blancas y la 1 para las negras— se convierte obligatoriamente en otra pieza dentro de la misma jugada. En Imperial y Caballería puede coronar en dama, torre, alfil o caballo.",
    "En Los Álamos no existen los alfiles, así que la promoción se limita a dama, torre o caballo. La dama suele ser la elección más potente, pero conviene mirar la posición que queda.",
    "Promocionar a caballo deja rey y caballo contra rey, una combinación sin posición de jaque mate: la partida acaba en tablas por posición muerta. La dama y la torre sí conservan fuerza de mate.",
  ],
  principio: "Elige la pieza de promoción pensando en el final que queda, no solo en su fuerza aislada.",
  demostracion: {
    variante: "los-alamos",
    posicion: "5k/P2K2/6/6/6/6 w",
    pasos: [
      {
        jugada: { desde: "a5", hasta: "a6", promocion: "Q" },
        texto:
          "El peón blanco avanza de a5 a a6 y se promociona en dama. Desde a6 ataca por la fila 6 al rey negro de f6 y le da jaque.",
      },
      {
        jugada: { desde: "f6", hasta: "f5", promocion: null },
        texto: "El rey negro tiene una única respuesta legal: bajar de f6 a f5.",
      },
      {
        jugada: { desde: "a6", hasta: "f1", promocion: null },
        texto:
          "La dama baja por la diagonal hasta f1 y da jaque mate por la columna f: el rey blanco de d5 cubre las casillas e4, e5 y e6, y la dama cierra la columna f.",
      },
    ],
    cierre:
      "La dama promocionada aportó alcance desde lejos y el rey blanco cerró las casillas interiores: juntos dieron mate.",
  },
  ejercicio: {
    variante: "los-alamos",
    posicion: "2k3/P5/6/6/6/K5 w",
    paso: {
      enunciado:
        "Promociona el peón blanco de a5 con una pieza que conserve material suficiente para dar mate. El rey negro está en c6 y el tuyo en a1.",
      pista: "En Los Álamos no existe el alfil. La dama y la torre conservan fuerza de mate; el caballo no.",
      criterio: { tipo: "promocion", piezas: ["Q", "R"] },
      textoAcierto:
        "a5-a6Q y a5-a6R son válidas y conservan fuerza de mate. Promocionar a caballo es legal, pero deja rey y caballo contra rey y produce tablas por posición muerta; el alfil no es legal en Los Álamos.",
    },
    conclusion: "Dama o torre mantienen abiertas las opciones de mate; el caballo deja una posición muerta.",
  },
  conclusion:
    "Al coronar, piensa en qué pieza necesita tu bando para rematar el final que queda en el tablero.",
};

const ATAQUE_DOBLE: Leccion = {
  id: "ataque-doble",
  numero: "V",
  titulo: "El ataque doble",
  resumen: "Amenazar dos objetivos a la vez con un caballo para ganar material.",
  conceptos: ["Ataque doble", "Horquilla", "Material"],
  explicacion: [
    "Atacar dos objetivos con una sola jugada obliga al adversario a elegir qué amenaza responder. Si los dos objetivos son piezas de valor y solo puede salvar uno, la jugada produce ganancia de material.",
    "La horquilla de caballo es el ataque doble más característico de la Caballería: el salto en L puede alcanzar dos casillas muy separadas y atacar a la vez al rey y a una pieza, o a dos piezas distintas. El rey obliga a responder en el acto y deja la otra amenaza sin defensa.",
    "Antes de lanzar el salto, comprueba que el caballo no pueda ser capturado en su casilla de destino y cuenta qué piezas enemigas quedan atacadas. Un ataque doble sobre dos piezas de valor gana al menos una de ellas si no hay contratiempo.",
  ],
  principio:
    "Antes de lanzar un salto, busca la casilla desde la que el caballo ataque dos piezas de valor a la vez.",
  demostracion: {
    variante: "caballeria",
    posicion: "3r2/4k1/6/6/1N2P1/K5 w",
    pasos: [
      {
        jugada: { desde: "b2", hasta: "c4", promocion: null },
        texto:
          "El caballo blanco salta de b2 a c4: da jaque al rey negro de e5 y ataca a la torre negra de d6. Es una horquilla sobre dos objetivos de valor.",
      },
      {
        jugada: { desde: "e5", hasta: "f5", promocion: null },
        texto:
          "El rey negro atiende el jaque y se retira de e5 a f5: es una de sus salidas legales, pero deja atacada la torre de d6.",
      },
      {
        jugada: { desde: "c4", hasta: "d6", promocion: null },
        texto:
          "El caballo blanco salta de c4 a d6, captura la torre negra y da jaque al rey de f5. Con una sola jugada había amenazado al rey y a la torre, y ahora gana material.",
      },
    ],
    cierre:
      "La horquilla de caballo amenazó a la vez al rey y a la torre; al tener que atender el jaque, las negras perdieron la torre.",
  },
  ejercicio: {
    variante: "caballeria",
    posicion: "k2q1r/6/6/2N3/6/K5 w",
    paso: {
      enunciado:
        "El caballo blanco de c3 puede crear una amenaza doble. Encuentra el salto que ataca a la vez dos piezas negras de valor.",
      pista:
        "Busca la casilla desde la que el caballo ataca la dama negra de d6 y la torre negra de f6 al mismo tiempo.",
      criterio: { tipo: "jugada", jugada: { desde: "c3", hasta: "e4", promocion: null } },
      textoAcierto:
        "c3-e4: el caballo ataca la dama negra de d6 y la torre negra de f6 en la misma jugada. Las negras solo pueden salvar una de las dos piezas.",
    },
    conclusion:
      "La horquilla funciona cuando el caballo queda seguro en su casilla y obliga a elegir entre dos pérdidas.",
  },
  conclusion:
    "Antes de mover un caballo, mira los saltos que atacan dos piezas a la vez y comprueba que el salto sea seguro.",
};

const CLAVADAS_Y_ENFILADAS: Leccion = {
  id: "clavadas-y-enfiladas",
  numero: "VI",
  titulo: "Clavadas y enfiladas",
  resumen: "Aprovechar las líneas de ataque para inmovilizar piezas o ganar material.",
  conceptos: ["Clavada", "Enfilada", "Línea de ataque"],
  explicacion: [
    "La clavada limita los movimientos de una pieza al exponer otra más valiosa detrás de ella. En una clavada absoluta la pieza de detrás es el rey, así que la pieza clavada no puede moverse en absoluto; en una clavada relativa la pieza de detrás es otra pieza de más valor, y mover la clavada cuesta material.",
    "La enfilada es la maniobra inversa: la pieza más valiosa está delante y la atacada detrás. La pieza valiosa se aparta para no ser capturada y deja al descubierto a la que estaba protegida en la misma línea; por eso conviene buscar alineaciones de dos piezas enemigas en una columna, fila o diagonal.",
    "Antes de capturar, comprueba qué pieza está clavada y si conviene atacarla de nuevo o presionar la línea; en una enfilada, el ataque empieza por la pieza que está delante, que suele verse obligada a moverse.",
  ],
  principio:
    "Cuando dos piezas enemigas comparten una línea, ataca a la de más valor para descubrir a la que está detrás.",
  demostracion: {
    variante: "imperial",
    posicion: "6/4k1/6/2n3/P5/2B2K w",
    pasos: [
      {
        jugada: { desde: "c1", hasta: "b2", promocion: null },
        texto:
          "El alfil blanco se coloca en b2 y clava al caballo negro de c3 contra el rey de e5: el caballo no puede moverse porque dejaría al rey en jaque. Es una clavada absoluta; en una enfilada, en cambio, la pieza valiosa estaría delante y la atacada detrás.",
      },
      {
        jugada: { desde: "e5", hasta: "e6", promocion: null },
        texto:
          "El rey negro se aparta de e5 a e6: al salir de la diagonal rompe la clavada, pero el caballo de c3 sigue atacado por el alfil y no ha podido escapar.",
      },
      {
        jugada: { desde: "b2", hasta: "c3", promocion: null },
        texto:
          "El alfil blanco captura el caballo negro de c3. La clavada mantuvo al caballo inmovilizado mientras el rey estuvo en la diagonal.",
      },
    ],
    cierre:
      "El caballo de c3 no tenía ninguna jugada legal mientras su rey estaba en e5: la clavada absoluta lo condenó antes de que el rey se apartara.",
  },
  ejercicio: {
    variante: "imperial",
    posicion: "6/4kr/6/R5/6/K5 w",
    paso: {
      enunciado:
        "Identifica la maniobra sobre la línea de la quinta fila: encuentra la jugada blanca que ataca al rey negro y deja expuesta la torre que está detrás.",
      pista:
        "Coloca la torre blanca en la quinta fila, frente al rey negro de e5 y con la torre negra de f5 detrás.",
      criterio: { tipo: "jugada", jugada: { desde: "a3", hasta: "a5", promocion: null } },
      textoAcierto:
        "a3-a5: la torre blanca da jaque al rey negro de e5 y, detrás, en la misma fila, queda la torre negra de f5. Es una enfilada: el rey vale más y debe apartarse.",
    },
    conclusion:
      "Cuando el rey y una pieza comparten fila, columna o diagonal, el ataque al rey por delante suele ganar la pieza de detrás.",
  },
  conclusion:
    "Busca alineaciones enemigas: si la pieza valiosa está detrás, hay clavada; si está delante, hay enfilada.",
};

const ESTRUCTURA_DE_PEONES: Leccion = {
  id: "estructura-de-peones",
  numero: "VII",
  titulo: "Estructura de peones",
  resumen: "Peones conectados, aislados y pasados: cómo se apoyan y abren camino.",
  conceptos: ["Peón pasado", "Peones conectados", "Control de casillas"],
  explicacion: [
    "Proteger y coordinar los peones es especialmente importante en un tablero de 6×6. Dos peones en columnas vecinas que se defienden entre sí forman una cadena conectada; un peón sin peones aliados en columnas vecinas queda aislado, y ningún peón enemigo en su columna o en las vecinas por delante lo convierte en peón pasado.",
    "El peón pasado tiene el camino libre hacia la última fila y obliga al adversario a gastar piezas o el rey para detenerlo. En 6×6 la distancia a la promoción es corta, así que crear uno o avanzarlo a tiempo suele decidir el final.",
    "Los peones también controlan casillas: cada peón ataca las dos casillas diagonales de delante. Coordinar qué casillas cubren y no dejarlos bloqueados ni atacados sin apoyo evita perder esa ventaja.",
  ],
  principio: "Antes de avanzar un peón, mira si queda apoyado, bloqueado o convertido en peón pasado.",
  demostracion: {
    variante: "los-alamos",
    posicion: "5k/6/1p1p2/2P3/6/K5 w",
    pasos: [
      {
        jugada: { desde: "c3", hasta: "d4", promocion: null },
        texto:
          "El peón blanco captura de c3 a d4 al peón negro y elimina uno de los peones que lo flanqueaban. Al quedar el único peón negro de b4 en otra columna, el peón de d4 es un peón pasado: tiene libre el camino hacia d5 y d6.",
      },
      {
        jugada: { desde: "b4", hasta: "b3", promocion: null },
        texto:
          "El peón negro de b4 avanza a b3, lejos de la columna del peón pasado, que sigue teniendo el camino libre.",
      },
      {
        jugada: { desde: "d4", hasta: "d5", promocion: null },
        texto:
          "El peón blanco avanza de d4 a d5 y aprovecha su peón pasado: gana espacio y se acerca a la última fila sin que ningún peón enemigo pueda detenerlo.",
      },
    ],
    cierre:
      "La captura c3-d4 creó un peón pasado; como las negras no podían atacarlo con peones, el avance a d5 lo aprovechó.",
  },
  ejercicio: {
    variante: "los-alamos",
    posicion: "5k/2pnp1/3P2/6/6/K5 w",
    paso: {
      enunciado:
        "El peón blanco de d4 está rodeado por los peones negros de c5 y e5. Encuentra la jugada que lo convierte en un peón pasado; hay dos capturas válidas.",
      pista:
        "Captura en diagonal uno de los dos peones que flanquean a tu peón: así eliminas el único obstáculo en las columnas vecinas.",
      criterio: {
        tipo: "una_de",
        jugadas: [
          { desde: "d4", hasta: "c5", promocion: null },
          { desde: "d4", hasta: "e5", promocion: null },
        ],
      },
      textoAcierto:
        "d4-c5 y d4-e5 capturan uno de los dos peones que flanqueaban al peón blanco: el peón restante queda en la otra columna y el peón blanco pasa a ser un peón pasado, con el camino libre hacia la sexta fila.",
    },
    conclusion:
      "Cambiar una captura por un peón pasado elimina un obstáculo y obliga al rival a vigilar el avance.",
  },
  conclusion:
    "La estructura de peones decide qué peón puede avanzar y cuál queda bloqueado; crear un peón pasado vale tanto como ganar una pieza en el final.",
};

const DEFENSA_Y_CONTRAATAQUE: Leccion = {
  id: "defensa-y-contraataque",
  numero: "VIII",
  titulo: "Defensa y contraataque",
  resumen: "Reconocer una amenaza y responder defendiéndose con una amenaza propia.",
  conceptos: ["Defensa activa", "Contraataque", "Iniciativa"],
  explicacion: [
    "Defender una posición empieza por identificar la amenaza del adversario. Antes de mover conviene preguntarse qué pieza ataca, a qué pieza o casilla se dirige y si el rey está en jaque; solo entonces se elige entre proteger, capturar al atacante o apartarse.",
    "La defensa activa no se limita a retirarse: protege lo amenazado y a la vez crea una amenaza propia, como un jaque o un ataque a una pieza de valor. Así el adversario debe responder y pierde la iniciativa que tenía.",
    "Cuando el ataque enemigo llega a tu rey, cuenta todas las respuestas legales: mover el rey, capturar la pieza atacante o interponer una pieza. Si una de ellas además da jaque o ataca una pieza, la defensa se convierte en contraataque.",
  ],
  principio:
    "No te limites a esquivar la amenaza: responde de forma que el adversario tenga que preocuparse por la tuya.",
  demostracion: {
    variante: "imperial",
    posicion: "5k/6/1n4/2b3/3Q2/K5 w",
    pasos: [
      {
        jugada: { desde: "d2", hasta: "c3", promocion: null },
        texto:
          "El alfil negro de c3 da jaque al rey blanco de a1. La dama blanca captura al alfil en c3 y, desde esa diagonal, da jaque al rey negro de f6 y ataca al caballo negro de b4: la defensa se convierte en contraataque.",
      },
      {
        jugada: { desde: "f6", hasta: "e6", promocion: null },
        texto:
          "El rey negro debe responder al jaque y se retira de f6 a e6; el caballo de b4 sigue atacado y no puede salvarse en la misma jugada.",
      },
      {
        jugada: { desde: "c3", hasta: "b4", promocion: null },
        texto:
          "La dama blanca captura el caballo negro de b4. Con una sola jugada había parado el jaque, dado jaque y ganado una pieza.",
      },
    ],
    cierre:
      "Capturar al alfil que daba jaque y dar jaque a la vez obligó al rey negro a responder y decidió el caballo de b4.",
  },
  ejercicio: {
    variante: "imperial",
    posicion: "2k3/6/6/3Q2/2n3/K5 w",
    paso: {
      enunciado:
        "Tu rey está en jaque por el caballo negro de c2. Encuentra la captura que responde al jaque y da jaque a la vez al rey negro de c6.",
      pista:
        "La dama blanca de d3 puede capturar al caballo de c2 y, desde la columna c, atacar al rey negro de c6.",
      criterio: { tipo: "jugada", jugada: { desde: "d3", hasta: "c2", promocion: null } },
      textoAcierto:
        "d3-c2: la dama captura al caballo que daba jaque y, al quedar en la columna c, da jaque al rey negro de c6. Has neutralizado la amenaza y recuperado la iniciativa con la misma jugada.",
    },
    conclusion:
      "Cuando puedas, responde al ataque con una amenaza propia: el rival pierde tiempo y tú recuperas la iniciativa.",
  },
  conclusion:
    "Identificar la amenaza es el primer paso; responder creando una amenaza propia es lo que cambia el rumbo de la partida.",
};

export const LECCIONES: readonly Leccion[] = [
  TABLERO_Y_PIEZAS,
  DESARROLLO_Y_CENTRO,
  JAQUE_Y_JAQUE_MATE,
  PROMOCION_Y_FINALES,
  ATAQUE_DOBLE,
  CLAVADAS_Y_ENFILADAS,
  ESTRUCTURA_DE_PEONES,
  DEFENSA_Y_CONTRAATAQUE,
];

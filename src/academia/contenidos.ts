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

export const LECCIONES: readonly Leccion[] = [
  TABLERO_Y_PIEZAS,
  DESARROLLO_Y_CENTRO,
  JAQUE_Y_JAQUE_MATE,
  PROMOCION_Y_FINALES,
];

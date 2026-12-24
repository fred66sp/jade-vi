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
    "El tablero tiene seis archivos (a–f) y seis rangos (1–6). Cada casilla se nombra juntando ambos: d4 es el centro y a1 la esquina de las blancas.",
    "Las piezas no se mueven igual: la torre recorre líneas rectas, el caballo salta en forma de L y el peón avanza una casilla hacia delante sin capturar, pero captura en diagonal.",
    "Antes de pensar en planes, aprende a leer una jugada en coordenadas: de qué casilla sale, a cuál llega y qué pieza encuentra en el camino.",
  ],
  principio:
    "Una jugada se entiende cuando sabes nombrar sus casillas y reconocer qué pieza puede alcanzarlas.",
  demostracion: {
    variante: "imperial",
    posicion: "rnbqkr/pppppp/6/6/PPPPPP/RNBQKR w",
    pasos: [
      {
        jugada: { desde: "b1", hasta: "c3", promocion: null },
        texto:
          "El caballo blanco de b1 salta a c3: dos archivos a la derecha y un rango al frente. Su salto ignora las piezas intermedias.",
      },
      {
        jugada: { desde: "e5", hasta: "e4", promocion: null },
        texto: "El peón negro de e5 avanza un solo rango, hacia e4, sin capturar.",
      },
      {
        jugada: { desde: "c3", hasta: "d5", promocion: null },
        texto:
          "El caballo de c3 vuelve a saltar en L hasta d5 y captura el peón negro que ocupaba esa casilla.",
      },
    ],
    cierre:
      "Las coordenadas convierten el tablero en un mapa: b1-c3 es el salto del caballo y e5-e4 el paso del peón. Leer las casillas es el primer paso para calcular.",
  },
  ejercicio: {
    variante: "imperial",
    posicion: "5k/6/6/2p3/4N1/R2K2 w",
    paso: {
      enunciado: "El caballo blanco de e2 puede capturar al peón negro. Encuentra la captura en coordenadas.",
      pista:
        "Un caballo se mueve dos archivos y un rango, o un archivo y dos rangos. ¿Qué casilla cumple esa forma desde e2?",
      criterio: { tipo: "jugada", jugada: { desde: "e2", hasta: "c3", promocion: null } },
      textoAcierto:
        "e2-c3: el caballo salta en L y captura el peón negro de c3. El rey blanco de d1 y la torre de a1 siguen defendiendo la posición.",
    },
    conclusion:
      "Reconocer la forma del salto y nombrar la casilla de destino es más importante que memorizar secuencias.",
  },
  conclusion:
    "Lee cada jugada por sus coordenadas y por la pieza que la ejecuta; el resto del curso se apoya en esa lectura.",
};

const DESARROLLO_Y_CENTRO: Leccion = {
  id: "desarrollo-y-centro",
  numero: "II",
  titulo: "Desarrollo y centro",
  resumen: "Saca tus caballos hacia el centro en lugar de dejarlos en la fila inicial.",
  conceptos: ["Desarrollo", "Centro", "Tiempo"],
  explicacion: [
    "En la variante Caballería ambos bandos empiezan con dos caballos en la fila principal. Son piezas de salto: desde el borde alcanzan pocas casillas y desde el centro dominan muchas más.",
    "Desarrollar es mover las piezas de su casilla inicial para que participen. Un caballo en c3 o en e3 ya controla casillas centrales y prepara el siguiente movimiento.",
    "El centro es valioso porque desde él una pieza llega antes a cualquier zona del tablero. Pero desarrollar no significa correr: cada jugada debe ayudar a coordinar las piezas.",
  ],
  principio: "Antes de lanzar ataques, saca las piezas hacia el centro y deja que trabajen juntas.",
  demostracion: {
    variante: "caballeria",
    posicion: "rnbqkn/pppppp/6/6/PPPPPP/RNBQKN w",
    pasos: [
      {
        jugada: { desde: "b1", hasta: "c3", promocion: null },
        texto: "El caballo blanco de b1 salta a c3, una casilla central que le abre nuevos saltos.",
      },
      {
        jugada: { desde: "b6", hasta: "c4", promocion: null },
        texto: "El rival imita el plan y coloca su caballo de b6 en c4, también hacia el centro.",
      },
      {
        jugada: { desde: "d2", hasta: "d3", promocion: null },
        texto:
          "El peón blanco de d2 avanza a d3 y repliega al caballo negro de c4, que se queda sin buenas casillas centrales.",
      },
    ],
    cierre:
      "Los dos caballos salieron hacia el centro y el peón de d3 marcó la diferencia de tiempo: un desarrollo activo obliga al rival a retroceder.",
  },
  ejercicio: {
    variante: "caballeria",
    posicion: "rnbqkn/pppppp/6/6/PPPPPP/RNBQKN w",
    paso: {
      enunciado: "Desarrolla un caballo blanco hacia una casilla central.",
      pista: "Tienes dos caballos en la fila principal: busca los saltos que aterrizan en c3 o en e3.",
      criterio: {
        tipo: "una_de",
        jugadas: [
          { desde: "b1", hasta: "c3", promocion: null },
          { desde: "f1", hasta: "e3", promocion: null },
        ],
      },
      textoAcierto:
        "Cualquiera de las dos jugadas desarrolla un caballo central. b1-c3 o f1-e3: las dos cumplen el objetivo pedagógico de activar un caballo.",
    },
    conclusion:
      "El desarrollo se mide por piezas activas y por control del centro, no por la cantidad de jugadas.",
  },
  conclusion:
    "En cada apertura pregúntate qué caballo está despierto y cuál sigue dormido en su casilla inicial.",
};

const JAQUE_Y_JAQUE_MATE: Leccion = {
  id: "jaque-y-jaque-mate",
  numero: "III",
  titulo: "Jaque y jaque mate",
  resumen: "Diferencia entre amenazar al rey y darle el golpe definitivo sin salida.",
  conceptos: ["Jaque", "Jaque mate", "Respuesta forzada"],
  explicacion: [
    "Un jaque es un ataque directo al rey. No termina la partida: obliga a responder en el acto, ya sea moviendo el rey o bloqueando la amenaza.",
    "El jaque mate es un jaque del que no existe respuesta legal. Cuando eso ocurre, la partida termina en ese mismo instante.",
    "Una buena forma de buscarlo es reducir las casillas del rey rival y comprobar todas sus salidas antes de dar el golpe: si ninguna es legal, es mate.",
  ],
  principio: "Todo jaque obliga a responder; el jaque mate es el jaque que no admite respuesta.",
  demostracion: {
    variante: "imperial",
    posicion: "6/6/3K1k/6/6/4Q1 w",
    pasos: [
      {
        jugada: { desde: "e1", hasta: "e3", promocion: null },
        texto: "La dama blanca sube de e1 a e3 y da jaque al rey negro de f4.",
      },
      {
        jugada: { desde: "f4", hasta: "f5", promocion: null },
        texto:
          "El rey negro solo tiene una respuesta legal: subir de f4 a f5. Cualquier otra casilla sigue atacada o queda fuera de las reglas.",
      },
      {
        jugada: { desde: "e3", hasta: "e5", promocion: null },
        texto:
          "La dama de e3 busca e5 y da jaque mate: el rey de f5 no tiene ninguna salida legal y el resultado es victoria de las blancas.",
      },
    ],
    cierre:
      "Primero un jaque, luego una respuesta forzada y por último el golpe sin salida. El mate se calcula comprobando las salidas del rey.",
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
        "Ese jaque no deja salidas legales: el rey negro queda atrapado y la partida acaba en victoria de las blancas.",
    },
    conclusion:
      "Antes de anunciar mate comprueba todas las respuestas legales del rival: si existe una, todavía es solo un jaque.",
  },
  conclusion:
    "Cuando la dama y el rey trabajan juntos, las casillas del rey rival se reducen hasta desaparecer.",
};

const PROMOCION_Y_FINALES: Leccion = {
  id: "promocion-y-finales",
  numero: "IV",
  titulo: "Promoción y finales",
  resumen: "Convertir un peón en la pieza adecuada para dar mate y no estancar la partida.",
  conceptos: ["Promoción", "Finales", "Posición muerta"],
  explicacion: [
    "Cuando un peón alcanza la última fila, se promociona: la jugada elige de qué pieza nueva se convierte. En Imperial y Caballería puedes elegir dama, torre, alfil o caballo.",
    "En Los Álamos no existen los alfiles, así que las promociones autorizadas son dama, torre y caballo. Elegir dama suele dar la pieza más fuerte, pero no siempre es la mejor decisión.",
    "En un final conviene mirar el resultado de cada promoción: una pieza insuficiente puede llevar a una posición muerta y a tablas, mientras que la pieza adecuada conserva el material necesario para dar mate.",
  ],
  principio:
    "Promociona pensando en el final que queda: la pieza más fuerte no sirve si no hay con qué rematar.",
  demostracion: {
    variante: "los-alamos",
    posicion: "5k/P2K2/6/6/6/6 w",
    pasos: [
      {
        jugada: { desde: "a5", hasta: "a6", promocion: "Q" },
        texto:
          "El peón blanco avanza de a5 a a6 y se promociona en dama. La dama ocupa a6 y da jaque al rey negro de f6.",
      },
      {
        jugada: { desde: "f6", hasta: "f5", promocion: null },
        texto: "El rey negro tiene una única respuesta legal: bajar de f6 a f5.",
      },
      {
        jugada: { desde: "a6", hasta: "f1", promocion: null },
        texto:
          "La dama de a6 recorre la diagonal hasta f1 y da jaque mate. La partida termina con victoria de las blancas.",
      },
    ],
    cierre:
      "La promoción creó una dama capaz de atacar desde lejos y el rey blanco de d5 le cerró las salidas al rey negro. Promocionar bien decide finales enteros.",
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
        "a5-a6Q y a5-a6R son válidas. El caballo es legal en Los Álamos, pero deja rey y caballo contra rey, una posición muerta que sería tablas. El alfil no es una promoción legal en esta variante.",
    },
    conclusion:
      "En Los Álamos promocionar a dama o torre mantiene las opciones de mate; el caballo solo puede salvar las tablas.",
  },
  conclusion:
    "Un peón que corona cambia el final: elige la pieza pensando en lo que queda en el tablero, no solo en lo que ganas ahora.",
};

export const LECCIONES: readonly Leccion[] = [
  TABLERO_Y_PIEZAS,
  DESARROLLO_Y_CENTRO,
  JAQUE_Y_JAQUE_MATE,
  PROMOCION_Y_FINALES,
];

/**
 * Evaluación estática centralizada de Jade VI (docs/ia.md). Positiva para el
 * bando indicado; simétrica por construcción: `evaluar(tablero, "blancas") ===
 * -evaluar(tablero, "negras")` y bajo intercambio de colores con espejo
 * vertical. Las tablas son 6×6 y se derivan de fórmulas, no de tablas 8×8.
 *
 * Factores: material, posición (centro, avance de peones, seguridad del rey),
 * estructura de peones (dobles, aislados), pareja de alfiles y peones pasados
 * con bonificación por avance/promoción. La movilidad se omite porque exige
 * generar jugadas en cada hoja y el coste no está justificado en esta fase.
 */
import type { Bando, Tablero, TipoPieza } from "../motor/index.ts";

export const VALOR_PIEZA: Readonly<Record<TipoPieza, number>> = Object.freeze({
  P: 100,
  N: 300,
  B: 320,
  R: 480,
  Q: 880,
  K: 0,
});

/** Bonificación de columna para peones: las columnas centrales valen más. */
const BONO_COLUMNA: readonly number[] = [0, 2, 4, 4, 2, 0];

const ESPEJO_VERTICAL: readonly number[] = (() => {
  const espejo: number[] = [];
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const fila = Math.floor(casilla / 6);
    const columna = casilla % 6;
    espejo.push((5 - fila) * 6 + columna);
  }
  return Object.freeze(espejo);
})();

function centralidad(fila: number, columna: number): number {
  const distancia = Math.abs(fila - 2.5) + Math.abs(columna - 2.5);
  return Math.max(0, Math.round(5 - distancia));
}

function crearTablaPosicion(tipo: TipoPieza): readonly number[] {
  const tabla: number[] = [];
  for (let fila = 0; fila < 6; fila += 1) {
    for (let columna = 0; columna < 6; columna += 1) {
      let valor = 0;
      switch (tipo) {
        case "P":
          valor = fila * 6 + (BONO_COLUMNA[columna] ?? 0);
          break;
        case "N":
          valor = centralidad(fila, columna) * 3;
          break;
        case "B":
          valor = centralidad(fila, columna) * 2;
          break;
        case "R":
          valor = centralidad(fila, columna);
          break;
        case "Q":
          valor = centralidad(fila, columna) * 2;
          break;
        case "K":
          // Sin enroque (RJ-09): el rey premia la retaguardia y castiga avanzar.
          valor = fila <= 1 ? (2 - fila) * 4 : -(fila - 1) * 8;
          break;
      }
      tabla.push(valor);
    }
  }
  return Object.freeze(tabla);
}

/** Tablas posicionales desde la perspectiva de las blancas (filas 0..5). */
export const TABLAS_POSICION: Readonly<Record<TipoPieza, readonly number[]>> = Object.freeze({
  P: crearTablaPosicion("P"),
  N: crearTablaPosicion("N"),
  B: crearTablaPosicion("B"),
  R: crearTablaPosicion("R"),
  Q: crearTablaPosicion("Q"),
  K: crearTablaPosicion("K"),
});

interface Peon {
  readonly fila: number;
  readonly columna: number;
  readonly avance: number;
}

function peonesDe(tablero: Tablero, bando: Bando): Peon[] {
  const peones: Peon[] = [];
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    if (pieza === null || pieza.tipo !== "P" || pieza.bando !== bando) continue;
    const fila = Math.floor(casilla / 6);
    peones.push({
      fila,
      columna: casilla % 6,
      avance: bando === "blancas" ? fila : 5 - fila,
    });
  }
  return peones;
}

function evaluarPeones(tablero: Tablero, bando: Bando): number {
  const propios = peonesDe(tablero, bando);
  if (propios.length === 0) return 0;
  const rivales = peonesDe(tablero, bando === "blancas" ? "negras" : "blancas");
  const porColumna = [0, 0, 0, 0, 0, 0];
  for (const peon of propios) porColumna[peon.columna] = (porColumna[peon.columna] ?? 0) + 1;

  let puntuacion = 0;
  for (const peon of propios) {
    const mismaColumna = porColumna[peon.columna] ?? 0;
    if (mismaColumna > 1) puntuacion -= 12;
    const vecinaIzquierda = peon.columna > 0 ? (porColumna[peon.columna - 1] ?? 0) : 0;
    const vecinaDerecha = peon.columna < 5 ? (porColumna[peon.columna + 1] ?? 0) : 0;
    if (vecinaIzquierda === 0 && vecinaDerecha === 0) puntuacion -= 10;

    let pasado = true;
    for (const rival of rivales) {
      if (Math.abs(rival.columna - peon.columna) > 1) continue;
      const delante = bando === "blancas" ? rival.fila > peon.fila : rival.fila < peon.fila;
      if (delante) {
        pasado = false;
        break;
      }
    }
    if (pasado) puntuacion += 15 + peon.avance * 15;
  }
  return puntuacion;
}

function contarTipo(tablero: Tablero, bando: Bando, tipo: TipoPieza): number {
  let total = 0;
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    if (pieza !== null && pieza.bando === bando && pieza.tipo === tipo) total += 1;
  }
  return total;
}

/** Puntuación estática del tablero desde el punto de vista de `bando`. */
export function evaluar(tablero: Tablero, bando: Bando): number {
  let blancas = 0;
  let negras = 0;
  for (let casilla = 0; casilla < 36; casilla += 1) {
    const pieza = tablero[casilla] ?? null;
    if (pieza === null) continue;
    const efectiva = pieza.bando === "blancas" ? casilla : (ESPEJO_VERTICAL[casilla] ?? casilla);
    const valor = (VALOR_PIEZA[pieza.tipo] ?? 0) + (TABLAS_POSICION[pieza.tipo][efectiva] ?? 0);
    if (pieza.bando === "blancas") blancas += valor;
    else negras += valor;
  }
  blancas += evaluarPeones(tablero, "blancas");
  negras += evaluarPeones(tablero, "negras");
  if (contarTipo(tablero, "blancas", "B") >= 2) blancas += 20;
  if (contarTipo(tablero, "negras", "B") >= 2) negras += 20;
  const total = blancas - negras;
  if (total === 0) return 0;
  return bando === "blancas" ? total : -total;
}

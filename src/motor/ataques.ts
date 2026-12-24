/**
 * Cálculo de ataques según FIDE 3.1.3: una pieza ataca las casillas que
 * podría capturar según su movimiento, aunque esté clavada o su rey quede en
 * jaque. Los peones atacan sus diagonales delanteras y los reyes sus casillas
 * adyacentes. No se genera ninguno de estos ataques por legalidad recursiva.
 */
import type { Bando, Tablero } from "./tipos.ts";

export type Direccion = readonly [number, number];

export const DIRECCIONES_REY: readonly Direccion[] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

export const DIRECCIONES_CABALLO: readonly Direccion[] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

export const DIRECCIONES_ALFIL: readonly Direccion[] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export const DIRECCIONES_TORRE: readonly Direccion[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function dentro(fila: number, columna: number): boolean {
  return fila >= 0 && fila < 6 && columna >= 0 && columna < 6;
}

export function indice(fila: number, columna: number): number {
  return fila * 6 + columna;
}

function caminoLibre(
  tablero: Tablero,
  fila0: number,
  columna0: number,
  fila1: number,
  columna1: number,
): boolean {
  const pasoFila = Math.sign(fila1 - fila0);
  const pasoColumna = Math.sign(columna1 - columna0);
  let fila = fila0 + pasoFila;
  let columna = columna0 + pasoColumna;
  while (fila !== fila1 || columna !== columna1) {
    if ((tablero[indice(fila, columna)] ?? null) !== null) return false;
    fila += pasoFila;
    columna += pasoColumna;
  }
  return true;
}

/** Casillas atacadas por `porBando`, en orden ascendente y sin repeticiones. */
export function casillasAtacadas(tablero: Tablero, porBando: Bando): readonly number[] {
  const atacadas = new Array<boolean>(36).fill(false);

  for (let origen = 0; origen < 36; origen += 1) {
    const pieza = tablero[origen] ?? null;
    if (pieza === null || pieza.bando !== porBando) continue;
    const fila = Math.floor(origen / 6);
    const columna = origen % 6;

    if (pieza.tipo === "P") {
      const avance = pieza.bando === "blancas" ? 1 : -1;
      for (const deltaColumna of [-1, 1]) {
        const nuevaFila = fila + avance;
        const nuevaColumna = columna + deltaColumna;
        if (dentro(nuevaFila, nuevaColumna)) atacadas[indice(nuevaFila, nuevaColumna)] = true;
      }
      continue;
    }

    if (pieza.tipo === "N") {
      for (const [df, dc] of DIRECCIONES_CABALLO) {
        const nuevaFila = fila + df;
        const nuevaColumna = columna + dc;
        if (dentro(nuevaFila, nuevaColumna)) atacadas[indice(nuevaFila, nuevaColumna)] = true;
      }
      continue;
    }

    if (pieza.tipo === "K") {
      for (const [df, dc] of DIRECCIONES_REY) {
        const nuevaFila = fila + df;
        const nuevaColumna = columna + dc;
        if (dentro(nuevaFila, nuevaColumna)) atacadas[indice(nuevaFila, nuevaColumna)] = true;
      }
      continue;
    }

    const direcciones: Direccion[] = [];
    if (pieza.tipo === "B" || pieza.tipo === "Q") {
      direcciones.push(...DIRECCIONES_ALFIL);
    }
    if (pieza.tipo === "R" || pieza.tipo === "Q") {
      direcciones.push(...DIRECCIONES_TORRE);
    }

    for (const [df, dc] of direcciones) {
      let nuevaFila = fila + df;
      let nuevaColumna = columna + dc;
      while (dentro(nuevaFila, nuevaColumna)) {
        const destino = indice(nuevaFila, nuevaColumna);
        atacadas[destino] = true;
        if ((tablero[destino] ?? null) !== null) break;
        nuevaFila += df;
        nuevaColumna += dc;
      }
    }
  }

  const resultado: number[] = [];
  for (let casilla = 0; casilla < 36; casilla += 1) {
    if (atacadas[casilla]) resultado.push(casilla);
  }
  return resultado;
}

/** Comprobación directa de ataque FIDE 3.1.3 sobre una casilla. */
export function estaCasillaAtacada(tablero: Tablero, casilla: number, porBando: Bando): boolean {
  if (!Number.isInteger(casilla) || casilla < 0 || casilla >= 36) return false;
  const filaObjetivo = Math.floor(casilla / 6);
  const columnaObjetivo = casilla % 6;

  for (let origen = 0; origen < 36; origen += 1) {
    if (origen === casilla) continue;
    const pieza = tablero[origen] ?? null;
    if (pieza === null || pieza.bando !== porBando) continue;
    const fila = Math.floor(origen / 6);
    const columna = origen % 6;
    const df = filaObjetivo - fila;
    const dc = columnaObjetivo - columna;
    const absFila = Math.abs(df);
    const absColumna = Math.abs(dc);

    if (pieza.tipo === "P") {
      const avance = pieza.bando === "blancas" ? 1 : -1;
      if (df === avance && absColumna === 1) return true;
      continue;
    }
    if (pieza.tipo === "N") {
      if ((absFila === 2 && absColumna === 1) || (absFila === 1 && absColumna === 2)) return true;
      continue;
    }
    if (pieza.tipo === "K") {
      if (absFila <= 1 && absColumna <= 1) return true;
      continue;
    }
    if (pieza.tipo === "B" || pieza.tipo === "Q") {
      if (
        absFila > 0 &&
        absFila === absColumna &&
        caminoLibre(tablero, fila, columna, filaObjetivo, columnaObjetivo)
      ) {
        return true;
      }
    }
    if (pieza.tipo === "R" || pieza.tipo === "Q") {
      const mismaFila = absFila === 0 && absColumna > 0;
      const mismaColumna = absColumna === 0 && absFila > 0;
      if ((mismaFila || mismaColumna) && caminoLibre(tablero, fila, columna, filaObjetivo, columnaObjetivo)) {
        return true;
      }
    }
  }
  return false;
}

import { describe, expect, it } from "vitest";
import {
  abandonar,
  aplicarMovimiento,
  casillasAtacadas,
  crearEstadoInicial,
  type EstadoPartida,
  type Movimiento,
  movimientosLegales,
  type Tablero,
  VARIANTES,
  type VarianteId,
} from "./index.ts";

function prng(seed: number): () => number {
  let estado = seed >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function reyDe(tablero: Tablero, bando: "blancas" | "negras"): number {
  for (let i = 0; i < tablero.length; i += 1) {
    const celda = tablero[i];
    if (celda?.tipo === "K" && celda.bando === bando) return i;
  }
  return -1;
}

function contarReyes(tablero: Tablero, bando: "blancas" | "negras"): number {
  return tablero.filter((celda) => celda?.tipo === "K" && celda.bando === bando).length;
}

function reyesAdyacentes(tablero: Tablero): boolean {
  const blanco = reyDe(tablero, "blancas");
  const negro = reyDe(tablero, "negras");
  if (blanco < 0 || negro < 0) return true;
  const df = Math.abs(Math.floor(blanco / 6) - Math.floor(negro / 6));
  const dc = Math.abs((blanco % 6) - (negro % 6));
  return Math.max(df, dc) <= 1;
}

function comprobarPartida(variante: VarianteId, semilla: number, maxPlies: number): void {
  const rng = prng(semilla);
  const secuencia: Movimiento[] = [];
  const estados: { estado: EstadoPartida; serializado: string }[] = [];

  try {
    let estado = crearEstadoInicial(variante);
    estados.push({ estado, serializado: JSON.stringify(estado) });

    for (let ply = 0; ply < maxPlies; ply += 1) {
      if (estado.terminacion !== null) {
        expect(movimientosLegales(estado), "terminal sin jugadas").toEqual([]);
        const rechazo = aplicarMovimiento(estado, { desde: 0, hasta: 1, promocion: null });
        expect(rechazo).toEqual({ ok: false, motivo: "partida_terminada" });
        const abandono = abandonar(estado, "blancas");
        expect(abandono).toEqual({ ok: false, motivo: "partida_terminada" });
        break;
      }

      const legales = movimientosLegales(estado);
      expect(legales.length, "partida en curso sin jugadas legales").toBeGreaterThan(0);
      const indiceElegido = Math.floor(rng() * legales.length);
      const elegido = legales[indiceElegido];
      if (elegido === undefined) throw new Error("selección de jugada fuera de rango");

      const piezaMovida = estado.tablero[elegido.desde];
      const piezaDestino = estado.tablero[elegido.hasta];
      expect(piezaMovida, "origen vacío").not.toBeNull();
      expect(piezaMovida?.bando).toBe(estado.turno);
      expect(piezaDestino?.tipo, "captura de rey").not.toBe("K");
      if (elegido.promocion !== null) {
        expect(VARIANTES[variante].promociones).toContain(elegido.promocion);
      }

      const antes = JSON.stringify(estado);
      const resultado = aplicarMovimiento(estado, elegido);
      expect(resultado.ok).toBe(true);
      if (!resultado.ok) continue;
      expect(JSON.stringify(estado), "estado anterior mutado").toBe(antes);
      secuencia.push(elegido);

      const nuevo = resultado.estado;
      expect(nuevo.variante, "variante constante").toBe(variante);
      expect(nuevo.turno, "turnos alternan").toBe(estado.turno === "blancas" ? "negras" : "blancas");
      expect(nuevo.historial).toHaveLength(estado.historial.length + 1);
      expect(nuevo.historial.at(-1)).toEqual(elegido);
      expect(contarReyes(nuevo.tablero, "blancas")).toBe(1);
      expect(contarReyes(nuevo.tablero, "negras")).toBe(1);
      expect(reyesAdyacentes(nuevo.tablero)).toBe(false);

      const reyQueMovio = reyDe(nuevo.tablero, estado.turno);
      expect(reyQueMovio).toBeGreaterThanOrEqual(0);
      expect(casillasAtacadas(nuevo.tablero, nuevo.turno)).not.toContain(reyQueMovio);

      for (let casilla = 0; casilla < 36; casilla += 1) {
        const celda = nuevo.tablero[casilla];
        if (celda?.tipo === "P") {
          const fila = Math.floor(casilla / 6);
          expect(fila === 0 || fila === 5, "peón sin promocionar en última fila").toBe(false);
        }
      }

      const filaDestino = Math.floor(elegido.hasta / 6);
      const promocionRequerida = piezaMovida?.tipo === "P" && (filaDestino === 5 || filaDestino === 0);
      if (promocionRequerida) {
        expect(elegido.promocion).not.toBeNull();
        expect(VARIANTES[variante].promociones).toContain(elegido.promocion);
        expect(nuevo.tablero[elegido.hasta]?.tipo).toBe(elegido.promocion);
      } else {
        expect(elegido.promocion).toBeNull();
        if (piezaMovida?.tipo === "P") {
          expect(nuevo.tablero[elegido.hasta]?.tipo).toBe("P");
        }
      }

      estado = nuevo;
      estados.push({ estado, serializado: JSON.stringify(estado) });

      if (estado.terminacion !== null) {
        expect(movimientosLegales(estado)).toEqual([]);
        const rechazo = aplicarMovimiento(estado, { desde: 0, hasta: 1, promocion: null });
        expect(rechazo).toEqual({ ok: false, motivo: "partida_terminada" });
        const antesTerminal = JSON.stringify(estado);
        expect(JSON.stringify(estado)).toBe(antesTerminal);
        break;
      }
    }

    for (const registro of estados) {
      expect(JSON.stringify(registro.estado), "estado anterior mutado al final").toBe(registro.serializado);
    }
  } catch (error) {
    throw new Error(
      `Partida fallida (semilla ${semilla}, variante ${variante}, secuencia ${JSON.stringify(secuencia)}): ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

describe("partidas automatizadas con semilla", () => {
  for (const variante of ["imperial", "caballeria", "los-alamos"] as const) {
    for (const semilla of [1, 42, 2026]) {
      it(`${variante}, semilla ${semilla}`, () => {
        comprobarPartida(variante, semilla, 60);
      });
    }
  }
});

/**
 * Guiones de demostración para los tableros de muestra de la portada y la
 * configuración: movimientos legales preprogramados por variante, sin azar ni
 * partida real. Las posiciones se calculan con el motor puro.
 */
import {
  aplicarMovimiento,
  crearEstadoInicial,
  type EstadoPartida,
  type Movimiento,
  type VarianteId,
} from "../motor/index.ts";

export interface RitmoDemo {
  readonly intervaloMs: number;
  readonly pausaMs: number;
  readonly desfaseMs: number;
}

export interface Demostracion {
  readonly estados: readonly EstadoPartida[];
  readonly movimientos: readonly (Movimiento | null)[];
}

// Cadencias claramente distintas por variante y desfases iniciales escalonados
// para que los tres tableros de la portada no muevan a la vez.
export const RITMOS_DEMO: Readonly<Record<VarianteId, RitmoDemo>> = Object.freeze({
  imperial: Object.freeze({ intervaloMs: 1900, pausaMs: 3200, desfaseMs: 0 }),
  caballeria: Object.freeze({ intervaloMs: 2700, pausaMs: 4000, desfaseMs: 700 }),
  "los-alamos": Object.freeze({ intervaloMs: 3600, pausaMs: 4800, desfaseMs: 1400 }),
});

// Ritmo único para la vista previa de Configuración (un solo tablero).
export const RITMO_CONFIGURACION: RitmoDemo = Object.freeze({
  intervaloMs: 1800,
  pausaMs: 3000,
  desfaseMs: 0,
});

function mov(desde: number, hasta: number): Movimiento {
  return Object.freeze({ desde, hasta, promocion: null });
}

// Índice = (rango - 1) * 6 + archivo; fila 0 = rango 1, columna 0 = a.
export const GUIONES_DEMO: Readonly<Record<VarianteId, readonly Movimiento[]>> = Object.freeze({
  imperial: Object.freeze([mov(10, 16), mov(27, 21), mov(3, 17), mov(31, 20), mov(1, 14), mov(32, 17)]),
  caballeria: Object.freeze([mov(5, 16), mov(35, 22), mov(9, 15), mov(27, 21), mov(3, 9), mov(22, 9)]),
  "los-alamos": Object.freeze([mov(4, 17), mov(27, 21), mov(8, 14), mov(34, 23), mov(2, 8), mov(32, 17)]),
});

export function crearDemostracion(variante: VarianteId): Demostracion {
  let estado = crearEstadoInicial(variante);
  const estados: EstadoPartida[] = [estado];
  const movimientos: (Movimiento | null)[] = [null];
  for (const movimiento of GUIONES_DEMO[variante]) {
    const resultado = aplicarMovimiento(estado, movimiento);
    if (!resultado.ok) {
      throw new Error(`Guion de demostración ilegal en ${variante}: ${resultado.motivo}`);
    }
    estado = resultado.estado;
    estados.push(estado);
    movimientos.push(movimiento);
  }
  return { estados, movimientos };
}

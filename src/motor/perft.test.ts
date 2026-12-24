import { describe, expect, it } from "vitest";
import {
  aplicarMovimiento,
  crearEstadoInicial,
  type EstadoPartida,
  movimientosLegales,
  type VarianteId,
} from "./index.ts";

function perft(estado: EstadoPartida, profundidad: number): number {
  if (profundidad === 0) return 1;
  const movimientos = movimientosLegales(estado);
  if (profundidad === 1) return movimientos.length;
  let total = 0;
  for (const movimiento of movimientos) {
    const resultado = aplicarMovimiento(estado, movimiento);
    if (!resultado.ok) throw new Error(`Movimiento legal rechazado: ${resultado.motivo}`);
    total += perft(resultado.estado, profundidad - 1);
  }
  return total;
}

// Literales obtenidos ejecutando `node docs/evidence/perft-6x6.mjs`
// (script independiente, profundidad 4).
const ESPERADOS: Record<VarianteId, readonly number[]> = {
  imperial: [8, 64, 668, 7022],
  caballeria: [9, 81, 921, 10557],
  "los-alamos": [10, 100, 1212, 14332],
};

describe("perft 6×6", () => {
  for (const variante of ["imperial", "caballeria", "los-alamos"] as const) {
    it(`${variante}: coincidencia con docs/evidence/perft-6x6.mjs`, () => {
      const estado = crearEstadoInicial(variante);
      const obtenidos = [1, 2, 3, 4].map((profundidad) => perft(estado, profundidad));
      expect(obtenidos).toEqual(ESPERADOS[variante]);
    });
  }
});

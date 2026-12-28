/** Formato de jugadas, piezas, duración y fecha de Jade VI. */
import { describe, expect, it } from "vitest";
import { indiceDeCasilla } from "../motor/index.ts";
import {
  fechaHoyIso,
  formatearDuracion,
  formatearFecha,
  nombreCasilla,
  nombrePieza,
  notacionMovimiento,
} from "./formato.ts";

function casilla(texto: string): number {
  const indice = indiceDeCasilla(texto);
  if (indice === null) throw new Error(`casilla inválida: ${texto}`);
  return indice;
}

describe("formato", () => {
  it("nombra casillas y piezas con el vocabulario castellano", () => {
    expect(nombreCasilla(casilla("b1"))).toBe("b1");
    expect(nombreCasilla(999)).toBe("?");
    expect(nombrePieza("K")).toBe("Rey");
    expect(nombrePieza("N")).toBe("Caballo");
    expect(nombrePieza("P")).toBe("Peón");
  });

  it("escribe la notación de una jugada y su promoción", () => {
    expect(notacionMovimiento({ desde: casilla("b1"), hasta: casilla("c3"), promocion: null })).toBe("b1-c3");
    expect(notacionMovimiento({ desde: casilla("a5"), hasta: casilla("a6"), promocion: "Q" })).toBe(
      "a5-a6=Dama",
    );
  });

  it("formatea duración y fecha", () => {
    expect(formatearDuracion(0)).toBe("0:00");
    expect(formatearDuracion(67_000)).toBe("1:07");
    expect(formatearDuracion(-5)).toBe("0:00");
    expect(formatearFecha("2026-12-24T10:05:00.000Z")).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);
    expect(formatearFecha("no-es-fecha")).toBe("no-es-fecha");
    expect(fechaHoyIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

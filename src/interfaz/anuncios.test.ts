/** Pruebas de los textos anunciados por la región en vivo de la interfaz. */
import { describe, expect, it } from "vitest";
import { abandonarPartida, aplicarMovimientoHumano, crearPartida, type Partida } from "../dominio/index.ts";
import { crearEstadoDesdePosicion, type Movimiento } from "../motor/index.ts";
import {
  anuncioAviso,
  anuncioErrorIa,
  anuncioJugadaHumana,
  anuncioJugadaMaquina,
  anuncioResultado,
  anuncioSugerencia,
  anuncioTurno,
} from "./anuncios.ts";

function partidaNueva(color: "blancas" | "negras" = "blancas"): Partida {
  return crearPartida({
    id: "anuncios-1",
    modo: "clasica",
    nivel: "principiante",
    color,
    personaje: "estratega",
  });
}

describe("anuncios", () => {
  it("anuncia el turno humano, el de la máquina y la partida terminada", () => {
    const humana = partidaNueva();
    expect(anuncioTurno(null)).toBe("");
    expect(anuncioTurno(humana)).toBe("Tu turno. Juegas con las blancas.");
    expect(anuncioTurno(partidaNueva("negras"))).toBe("La máquina está pensando.");

    const abandonada = abandonarPartida(humana, "blancas");
    expect(abandonada).not.toBeNull();
    if (!abandonada) return;
    expect(anuncioTurno(abandonada)).toBe("La máquina ha ganado la partida.");
    expect(anuncioResultado(abandonada)).toBe("La máquina ha ganado la partida.");
  });

  it("compone el anuncio de la jugada humana con captura y jaque", () => {
    const inicial = partidaNueva();
    const movimiento: Movimiento = { desde: 10, hasta: 16, promocion: null };
    const trasMovimiento = aplicarMovimientoHumano(inicial, movimiento);
    expect(trasMovimiento).not.toBeNull();
    if (!trasMovimiento) return;
    expect(anuncioJugadaHumana(trasMovimiento, movimiento, false)).toBe("Has jugado e2-e3.");
    expect(anuncioJugadaHumana(trasMovimiento, movimiento, true)).toBe("Has jugado e2-e3. Captura en e3.");

    const estadoEnJaque = crearEstadoDesdePosicion("imperial", "4k1/6/6/6/6/4QK b");
    expect(estadoEnJaque).not.toBeNull();
    if (!estadoEnJaque) return;
    const enJaque = { ...inicial, estado: estadoEnJaque };
    expect(anuncioJugadaHumana(enJaque, movimiento, false)).toBe(
      "Has jugado e2-e3. Jaque al rey de la máquina.",
    );
  });

  it("anuncia la jugada de la máquina, la sugerencia, el aviso y el error", () => {
    const movimiento: Movimiento = { desde: 10, hasta: 16, promocion: null };
    expect(anuncioJugadaMaquina(movimiento)).toBe("La máquina ha jugado e2-e3.");
    expect(anuncioSugerencia(movimiento)).toBe("Sugerencia: e2-e3.");
    expect(anuncioSugerencia(null)).toBe("No hay una jugada claramente mejor.");
    expect(anuncioAviso("Hay un mate en una")).toBe("Aviso: Hay un mate en una.");
    expect(anuncioErrorIa()).toBe("No se pudo calcular la jugada de la máquina.");
  });
});

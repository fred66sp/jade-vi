/**
 * Decisiones puras de guardado: preferencias, partida, bloqueo por instantánea
 * remota y almacén de cierre.
 */
import { describe, expect, it } from "vitest";
import {
  abandonarPartida,
  aplicarMovimiento,
  crearPartida,
  crearSerie,
  type ModoJuego,
  type Partida,
  registrarResultado,
  type Serie,
} from "../dominio/index.ts";
import { movimientosLegales } from "../motor/index.ts";
import {
  type Almacen,
  CLAVES,
  crearAlmacenMemoria,
  type Instantanea,
  PREFERENCIAS_POR_DEFECTO,
} from "../persistencia/index.ts";
import {
  almacenDeCierre,
  decidirBloqueoInstantaneaRemota,
  decidirGuardadoPartida,
  decidirGuardadoPreferencias,
} from "./guardado.ts";

let secuencia = 0;

function partidaNueva(modo: ModoJuego = "clasica"): Partida {
  secuencia += 1;
  return crearPartida({
    id: `jv-guardado-${secuencia}`,
    modo,
    nivel: "normal",
    variante: "imperial",
    color: "blancas",
    personaje: "estratega",
  });
}

function partidaConJugada(): Partida {
  const inicial = partidaNueva();
  const movimiento = movimientosLegales(inicial.estado)[0];
  if (!movimiento) throw new Error("fixture sin movimientos");
  const aplicada = aplicarMovimiento(inicial, movimiento);
  if (!aplicada) throw new Error("movimiento inválido");
  return aplicada;
}

function partidaAbandonada(modo: ModoJuego = "clasica"): Partida {
  const abandonada = abandonarPartida(partidaNueva(modo), "negras");
  if (!abandonada) throw new Error("abandono inválido");
  return abandonada;
}

function serieActiva(): Serie {
  return registrarResultado(crearSerie("imperial", "normal"), "victoria");
}

function serieCerrada(): Serie {
  return registrarResultado(serieActiva(), "victoria");
}

function instantanea(partida: Partida, serie: Serie | null = null): Instantanea {
  return {
    partida,
    serie,
    guardadaEn: "2026-01-01T00:00:00.000Z",
    transcurridoMs: 1_000,
  };
}

const entradaPartida = {
  ahoraMs: 1_500,
  inicioMs: 1_000,
  duracionFinalMs: 2_000,
};

describe("decisión de guardado de preferencias", () => {
  it("omite solo si las guardadas son válidas e iguales a las actuales", () => {
    expect(
      decidirGuardadoPreferencias(
        { ok: true, valor: { ...PREFERENCIAS_POR_DEFECTO } },
        PREFERENCIAS_POR_DEFECTO,
      ),
    ).toBe("omitir");
    expect(
      decidirGuardadoPreferencias(
        { ok: true, valor: { ...PREFERENCIAS_POR_DEFECTO, sonido: false } },
        PREFERENCIAS_POR_DEFECTO,
      ),
    ).toBe("guardar");
  });

  it("guarda cuando no hay registro válido", () => {
    for (const motivo of ["ausente", "corrupto", "incompatible"] as const) {
      expect(decidirGuardadoPreferencias({ ok: false, motivo }, PREFERENCIAS_POR_DEFECTO)).toBe("guardar");
    }
  });
});

describe("decisión de guardado de partida", () => {
  it("omite sin partida o con bloqueo activo", () => {
    expect(
      decidirGuardadoPartida({ ...entradaPartida, partida: null, serie: null, bloqueo: "ninguno" }),
    ).toEqual({ accion: "omitir" });
    for (const bloqueo of ["incompatible", "otra-pestana"] as const) {
      expect(
        decidirGuardadoPartida({
          ...entradaPartida,
          partida: partidaNueva(),
          serie: null,
          bloqueo,
        }),
      ).toEqual({ accion: "omitir" });
    }
  });

  it("borra la instantánea de una partida terminal sin serie activa", () => {
    expect(
      decidirGuardadoPartida({
        ...entradaPartida,
        partida: partidaAbandonada(),
        serie: null,
        bloqueo: "ninguno",
      }),
    ).toEqual({ accion: "borrar" });
    expect(
      decidirGuardadoPartida({
        ...entradaPartida,
        partida: partidaAbandonada("mejor_de_tres"),
        serie: serieCerrada(),
        bloqueo: "ninguno",
      }),
    ).toEqual({ accion: "borrar" });
  });

  it("guarda una partida terminal con serie activa usando la duración final", () => {
    expect(
      decidirGuardadoPartida({
        ...entradaPartida,
        ahoraMs: 99_999,
        partida: partidaAbandonada("mejor_de_tres"),
        serie: serieActiva(),
        bloqueo: "ninguno",
      }),
    ).toEqual({ accion: "guardar", transcurridoMs: 2_000 });
  });

  it("guarda una partida en curso con el tiempo transcurrido sin valores negativos", () => {
    expect(
      decidirGuardadoPartida({
        ...entradaPartida,
        partida: partidaNueva(),
        serie: serieActiva(),
        bloqueo: "ninguno",
      }),
    ).toEqual({ accion: "guardar", transcurridoMs: 500 });
    expect(
      decidirGuardadoPartida({
        ...entradaPartida,
        ahoraMs: 500,
        inicioMs: 1_000,
        partida: partidaNueva(),
        serie: null,
        bloqueo: "ninguno",
      }),
    ).toEqual({ accion: "guardar", transcurridoMs: 0 });
  });
});

describe("decisión de bloqueo por instantánea remota", () => {
  it("conserva incompatible si ya estaba activo o la guardada es incompatible", () => {
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "incompatible",
        guardada: { ok: true, valor: instantanea(partidaConJugada()) },
        partidaLocal: null,
        serieLocal: null,
      }),
    ).toBe("incompatible");
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "ninguno",
        guardada: { ok: false, motivo: "incompatible" },
        partidaLocal: partidaConJugada(),
        serieLocal: null,
      }),
    ).toBe("incompatible");
  });

  it("bloquea si hay jugadas locales o una serie local abierta", () => {
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "ninguno",
        guardada: { ok: false, motivo: "ausente" },
        partidaLocal: partidaConJugada(),
        serieLocal: null,
      }),
    ).toBe("otra-pestana");
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "ninguno",
        guardada: { ok: false, motivo: "ausente" },
        partidaLocal: partidaNueva(),
        serieLocal: serieActiva(),
      }),
    ).toBe("otra-pestana");
  });

  it("bloquea si la guardada tiene actividad por historial o por serie abierta", () => {
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "ninguno",
        guardada: { ok: true, valor: instantanea(partidaConJugada()) },
        partidaLocal: null,
        serieLocal: null,
      }),
    ).toBe("otra-pestana");
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "ninguno",
        guardada: { ok: true, valor: instantanea(partidaNueva(), serieActiva()) },
        partidaLocal: partidaNueva(),
        serieLocal: serieCerrada(),
      }),
    ).toBe("otra-pestana");
  });

  it("sin actividad conserva el bloqueo actual", () => {
    const guardada = { ok: true as const, valor: instantanea(partidaNueva(), serieCerrada()) };
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "ninguno",
        guardada,
        partidaLocal: partidaNueva(),
        serieLocal: serieCerrada(),
      }),
    ).toBe("ninguno");
    expect(
      decidirBloqueoInstantaneaRemota({
        bloqueoActual: "otra-pestana",
        guardada: { ok: false, motivo: "ausente" },
        partidaLocal: null,
        serieLocal: null,
      }),
    ).toBe("otra-pestana");
  });
});

describe("almacén de cierre", () => {
  it("devuelve el mismo almacén cuando no hay bloqueo", () => {
    const almacen = crearAlmacenMemoria();
    expect(almacenDeCierre(almacen, "ninguno")).toBe(almacen);
  });

  it("deja pasar historial y logros y protege la instantánea ante bloqueo", () => {
    const base = crearAlmacenMemoria();
    base.poner(CLAVES.historial, "historial-viejo");
    base.poner(CLAVES.logros, "logros-viejos");
    base.poner(CLAVES.instantanea, "instantanea-vieja");
    const almacen: Almacen = almacenDeCierre(base, "otra-pestana");

    expect(almacen.obtener(CLAVES.historial)).toBe("historial-viejo");
    expect(almacen.claves()).toEqual([CLAVES.historial, CLAVES.logros, CLAVES.instantanea]);

    expect(almacen.poner(CLAVES.instantanea, "instantanea-nueva")).toBe(true);
    expect(base.obtener(CLAVES.instantanea)).toBe("instantanea-vieja");
    almacen.quitar(CLAVES.instantanea);
    expect(base.obtener(CLAVES.instantanea)).toBe("instantanea-vieja");

    expect(almacen.poner(CLAVES.historial, "historial-nuevo")).toBe(true);
    expect(base.obtener(CLAVES.historial)).toBe("historial-nuevo");
    almacen.quitar(CLAVES.logros);
    expect(base.obtener(CLAVES.logros)).toBeNull();

    const otro = almacenDeCierre(base, "incompatible");
    expect(otro.poner(CLAVES.instantanea, "otra")).toBe(true);
    expect(base.obtener(CLAVES.instantanea)).toBe("instantanea-vieja");
  });
});

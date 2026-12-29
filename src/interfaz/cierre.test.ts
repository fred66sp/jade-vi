/**
 * Cierre idempotente de partidas: serie, historial, logros e instantánea,
 * incluida la recuperación tras recargas y fallos parciales de escritura.
 */
import { describe, expect, it } from "vitest";
import {
  abandonarPartida,
  crearPartida,
  crearSerie,
  type ModoJuego,
  type Partida,
  type PersonajeHumano,
  registrarResultado,
  type Serie,
} from "../dominio/index.ts";
import {
  type Almacen,
  CLAVES,
  cargarInstantanea,
  crearAlmacenMemoria,
  guardarInstantanea,
} from "../persistencia/index.ts";
import {
  cargarHistorial,
  cargarLogros,
  crearRegistro,
  guardarHistorial,
  guardarLogros,
  LOGROS_POR_PERSONAJE_VACIO,
  type LogrosPorPersonaje,
} from "../progresion/index.ts";
import { cerrarPartidaEnAlmacen, idPartidaConRonda, rondaDePartidaId } from "./cierre.ts";

let secuencia = 0;

function partidaTerminadaOpciones(
  modo: ModoJuego = "clasica",
  ronda: number | null = null,
  personaje: PersonajeHumano = "estratega",
): Partida {
  secuencia += 1;
  const id = idPartidaConRonda(`jv-test-${secuencia}`, ronda);
  const inicial = crearPartida({
    id,
    modo,
    nivel: "normal",
    variante: "imperial",
    color: "blancas",
    personaje,
  });
  const abandonada = abandonarPartida(inicial, "negras");
  if (!abandonada) throw new Error("fixture inválida");
  return abandonada;
}

function cerrar(almacen: Almacen, partida: Partida, serie: Serie | null = null, duracionMs = 90_000) {
  return cerrarPartidaEnAlmacen(almacen, {
    partida,
    serie,
    fecha: "2026-12-24T10:00:00.000Z",
    duracionMs,
  });
}

function conFallo(base: Almacen, fallar: (clave: string) => boolean): Almacen {
  return {
    obtener: (clave) => base.obtener(clave),
    poner: (clave, valor) => (fallar(clave) ? false : base.poner(clave, valor)),
    quitar: (clave) => base.quitar(clave),
    claves: () => base.claves(),
  };
}

describe("cierre de partida", () => {
  it("registra historial y logros una sola vez y borra la instantánea sin serie", () => {
    const almacen = crearAlmacenMemoria();
    const partida = partidaTerminadaOpciones("clasica");
    guardarInstantanea(almacen, {
      partida,
      serie: null,
      guardadaEn: "2026-12-24T09:59:00.000Z",
      transcurridoMs: 80_000,
    });

    const resultado = cerrar(almacen, partida);
    expect(resultado.terminada).toBe(true);
    expect(resultado.registro?.resultado).toBe("victoria");
    expect(resultado.registro?.partidaId).toBe(partida.id);
    expect(resultado.registro?.duracionMs).toBe(90_000);
    expect(resultado.historial).toHaveLength(1);
    expect(resultado.serie).toBeNull();
    expect(resultado.desbloqueados).toEqual(["primera_victoria", "victoria_sin_ayudas"]);
    expect(resultado.historialGuardado).toBe(true);
    expect(resultado.logrosGuardados).toBe(true);
    expect(resultado.instantaneaConservada).toBe(false);
    expect(cargarInstantanea(almacen).ok).toBe(false);
    const guardado = cargarHistorial(almacen);
    expect(guardado.ok && guardado.valor).toHaveLength(1);
    const logros = cargarLogros(almacen);
    expect(logros.ok && logros.valor).toEqual({
      ...LOGROS_POR_PERSONAJE_VACIO,
      estratega: ["primera_victoria", "victoria_sin_ayudas"],
    });

    const repetido = cerrar(almacen, partida);
    expect(repetido.registro?.partidaId).toBe(partida.id);
    expect(repetido.historial).toHaveLength(1);
    expect(repetido.logros.estratega).toHaveLength(2);
    expect(repetido.desbloqueados).toEqual([]);
    const guardado2 = cargarHistorial(almacen);
    expect(guardado2.ok && guardado2.valor).toHaveLength(1);
  });

  it("avanza la serie una sola vez y conserva la instantánea terminal mientras siga abierta", () => {
    const almacen = crearAlmacenMemoria();
    const partida = partidaTerminadaOpciones("mejor_de_tres", 1);
    const serie = crearSerie("imperial", "normal");
    const primero = cerrar(almacen, partida, serie);
    expect(primero.serie).toEqual({
      variante: "imperial",
      nivel: "normal",
      victorias: 1,
      derrotas: 0,
      tablas: 0,
      ronda: 1,
    });
    expect(primero.serieFinal).toBeNull();
    expect(primero.instantaneaConservada).toBe(true);
    expect(primero.instantaneaGuardada).toBe(true);
    const guardada = cargarInstantanea(almacen);
    expect(guardada.ok).toBe(true);
    if (!guardada.ok) return;
    expect(guardada.valor.partida.estado.terminacion?.motivo).toBe("abandono");
    expect(guardada.valor.serie?.ronda).toBe(1);

    // Recarga con la partida terminal y la serie ya avanzada: no repite nada.
    const segundo = cerrar(almacen, guardada.valor.partida, guardada.valor.serie);
    expect(segundo.serie?.ronda).toBe(1);
    expect(segundo.serie?.victorias).toBe(1);
    expect(segundo.historial).toHaveLength(1);
    expect(segundo.desbloqueados).toEqual([]);
  });

  it("si el historial se guardó pero la serie no avanzó, recupera una sola vez el avance", () => {
    const almacen = crearAlmacenMemoria();
    const partida = partidaTerminadaOpciones("mejor_de_tres", 1);
    const serie = crearSerie("imperial", "normal");
    const registro = crearRegistro({
      partida,
      fecha: "2026-12-24T10:00:00.000Z",
      duracionMs: 30_000,
      serie: null,
    });
    if (!registro) throw new Error("fixture sin registro");
    expect(guardarHistorial(almacen, [registro])).toBe(true);

    const resultado = cerrar(almacen, partida, serie, 30_000);
    expect(resultado.historial).toHaveLength(1);
    expect(resultado.serie).toEqual({
      variante: "imperial",
      nivel: "normal",
      victorias: 1,
      derrotas: 0,
      tablas: 0,
      ronda: 1,
    });
    expect(resultado.instantaneaConservada).toBe(true);
  });

  it("si la serie avanzó pero falta el historial, registra solo la entrada y no avanza otra vez", () => {
    const almacen = crearAlmacenMemoria();
    const partida = partidaTerminadaOpciones("mejor_de_tres", 1);
    const serieAvanzada = registrarResultado(crearSerie("imperial", "normal"), "victoria");
    expect(
      guardarInstantanea(almacen, {
        partida,
        serie: serieAvanzada,
        guardadaEn: "2026-12-24T10:00:00.000Z",
        transcurridoMs: 55_000,
      }),
    ).toBe(true);

    const resultado = cerrar(almacen, partida, serieAvanzada, 55_000);
    expect(resultado.serie).toEqual(serieAvanzada);
    expect(resultado.historial).toHaveLength(1);
    expect(resultado.registro?.partidaId).toBe(partida.id);
    const guardado = cargarHistorial(almacen);
    expect(guardado.ok && guardado.valor).toHaveLength(1);
  });

  it("ante un fallo al guardar el historial conserva la instantánea y lo repara al reintentar", () => {
    const base = crearAlmacenMemoria();
    const partida = partidaTerminadaOpciones("clasica");
    const fallido = conFallo(base, (clave) => clave === CLAVES.historial);
    const primero = cerrar(fallido, partida);
    expect(primero.historialGuardado).toBe(false);
    expect(primero.instantaneaConservada).toBe(true);
    expect(primero.instantaneaGuardada).toBe(true);
    expect(cargarInstantanea(base).ok).toBe(true);
    expect(cargarHistorial(base).ok).toBe(false);

    const segundo = cerrar(base, partida);
    expect(segundo.historialGuardado).toBe(true);
    expect(segundo.instantaneaConservada).toBe(false);
    expect(cargarInstantanea(base).ok).toBe(false);
    const historial = cargarHistorial(base);
    expect(historial.ok && historial.valor).toHaveLength(1);
  });

  it("ante un fallo al guardar logros conserva la instantánea y no duplica al reintentar", () => {
    const base = crearAlmacenMemoria();
    const partida = partidaTerminadaOpciones("clasica");
    const fallido = conFallo(base, (clave) => clave === CLAVES.logros);
    const primero = cerrar(fallido, partida);
    expect(primero.historialGuardado).toBe(true);
    expect(primero.logrosGuardados).toBe(false);
    expect(primero.instantaneaConservada).toBe(true);
    expect(primero.desbloqueados).toEqual(["primera_victoria", "victoria_sin_ayudas"]);

    const segundo = cerrar(base, partida);
    expect(segundo.logrosGuardados).toBe(true);
    expect(segundo.instantaneaConservada).toBe(false);
    const logros = cargarLogros(base);
    expect(logros.ok && logros.valor).toEqual({
      ...LOGROS_POR_PERSONAJE_VACIO,
      estratega: ["primera_victoria", "victoria_sin_ayudas"],
    });
    const historial = cargarHistorial(base);
    expect(historial.ok && historial.valor).toHaveLength(1);
  });

  it("tras guardar el historial de la primera ronda, la segunda ronda suma sin duplicar", () => {
    const almacen = crearAlmacenMemoria();
    const serie = crearSerie("imperial", "normal");
    const primera = partidaTerminadaOpciones("mejor_de_tres", 1);
    const r1 = cerrar(almacen, primera, serie);
    expect(r1.serie?.ronda).toBe(1);
    const segunda = partidaTerminadaOpciones("mejor_de_tres", 2);
    const r2 = cerrar(almacen, segunda, r1.serie);
    expect(r2.serie?.ronda).toBe(2);
    expect(r2.serie?.victorias).toBe(2);
    expect(r2.serieFinal).toBe("ganada");
    expect(r2.historial).toHaveLength(2);
    expect(r2.registro?.serie).toBe("ganada");
    expect(r2.instantaneaConservada).toBe(false);
    expect(cargarInstantanea(almacen).ok).toBe(false);
  });

  it("reconoce la ronda codificada en el id y tolera ids sin ronda", () => {
    expect(rondaDePartidaId("jv-abc-1-r2")).toBe(2);
    expect(rondaDePartidaId("jv-abc-1")).toBeNull();
    expect(rondaDePartidaId("jv-abc-1-r0")).toBeNull();
    expect(idPartidaConRonda("jv-abc", 3)).toBe("jv-abc-r3");
    expect(idPartidaConRonda("jv-abc", null)).toBe("jv-abc");
  });

  it("persiste solo los logros del personaje que juega y mantiene independientes los de otro", () => {
    const almacen = crearAlmacenMemoria();
    const deIngeniera = partidaTerminadaOpciones("clasica", null, "ingeniera");
    const primero = cerrar(almacen, deIngeniera);
    expect(primero.desbloqueados).toEqual(["primera_victoria", "victoria_sin_ayudas"]);
    expect(primero.logros.ingeniera).toEqual(["primera_victoria", "victoria_sin_ayudas"]);
    expect(primero.logros.estratega).toEqual([]);
    expect(cargarLogros(almacen)).toEqual({ ok: true, valor: primero.logros });

    const repetido = cerrar(almacen, deIngeniera);
    expect(repetido.desbloqueados).toEqual([]);
    expect(repetido.logros).toEqual(primero.logros);

    const deEstratega = partidaTerminadaOpciones("clasica", null, "estratega");
    const segundo = cerrar(almacen, deEstratega);
    expect(segundo.desbloqueados).toEqual(["primera_victoria", "victoria_sin_ayudas"]);
    expect(segundo.logros.estratega).toEqual(["primera_victoria", "victoria_sin_ayudas"]);
    expect(segundo.logros.ingeniera).toEqual(["primera_victoria", "victoria_sin_ayudas"]);
    expect(cargarLogros(almacen)).toEqual({ ok: true, valor: segundo.logros });

    const repetidoEstratega = cerrar(almacen, deEstratega);
    expect(repetidoEstratega.desbloqueados).toEqual([]);
    expect(repetidoEstratega.logros).toEqual(segundo.logros);
  });

  it("conserva logros previos del almacén y no los pisa con un mapa en memoria viejo", () => {
    const almacen = crearAlmacenMemoria();
    const previos: LogrosPorPersonaje = {
      ...LOGROS_POR_PERSONAJE_VACIO,
      estratega: ["racha_tres"],
      ingeniera: ["primera_victoria"],
    };
    expect(guardarLogros(almacen, previos)).toBe(true);
    const partida = partidaTerminadaOpciones("clasica");
    const resultado = cerrarPartidaEnAlmacen(almacen, {
      partida,
      serie: null,
      fecha: "2026-12-24T10:00:00.000Z",
      duracionMs: 1_000,
      logrosActuales: {
        ...LOGROS_POR_PERSONAJE_VACIO,
        profesor: ["victoria_experto"],
      },
    });
    expect(resultado.logros).toEqual({
      ...LOGROS_POR_PERSONAJE_VACIO,
      estratega: ["racha_tres", "primera_victoria", "victoria_sin_ayudas"],
      ingeniera: ["primera_victoria"],
      profesor: ["victoria_experto"],
    });
    const guardados = cargarLogros(almacen);
    expect(guardados.ok && guardados.valor).toEqual(resultado.logros);
  });
});

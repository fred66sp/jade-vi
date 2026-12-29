/**
 * Pruebas de progresión de Jade VI: historial derivado de partidas reales de
 * ajedrez 6×6, estadísticas (nunca inventadas), idempotencia por identidad de
 * partida y logros objetivos que se desbloquean una sola vez.
 */
import { describe, expect, it } from "vitest";
import {
  abandonarPartida,
  aplicarMovimiento,
  crearPartida,
  type ModoJuego,
  type Partida,
  PERSONAJE_PREDETERMINADO,
  type PersonajeHumano,
  type ResultadoSerie,
  registrarAviso,
  registrarSugerencia,
} from "../dominio/index.ts";
import type { NivelIa } from "../ia/index.ts";
import { indiceDeCasilla, type VarianteId } from "../motor/index.ts";
import { CLAVES, crearAlmacenMemoria, VERSION_ESQUEMA } from "../persistencia/index.ts";
import {
  actividad,
  agregarRegistro,
  calcularEstadisticas,
  cargarHistorial,
  cargarLogros,
  crearRegistro,
  cumpleLogro,
  duracionMedia,
  esHistorial,
  esLogrosPorPersonaje,
  esRegistroPartida,
  estadoLogros,
  guardarHistorial,
  guardarLogros,
  historialDePersonaje,
  IDS_LOGROS,
  LOGROS,
  LOGROS_POR_PERSONAJE_VACIO,
  type LogrosPorPersonaje,
  logrosCumplidos,
  nuevosLogros,
  paginarHistorial,
  porcentaje,
  porModo,
  porNivel,
  porVariante,
  type RegistroPartida,
  rachas,
  unirHistorial,
  valorLogro,
} from "./index.ts";

const HOY = "2026-12-19";
const FECHA = "2026-12-19T10:00:00.000Z";

interface OpcionesFixture {
  readonly id?: string;
  readonly modo?: ModoJuego;
  readonly nivel?: NivelIa;
  readonly variante?: VarianteId;
  readonly personaje?: PersonajeHumano;
}

function partidaNueva(opciones: OpcionesFixture = {}): Partida {
  return crearPartida({
    id: opciones.id ?? "partida-1",
    modo: opciones.modo ?? "clasica",
    nivel: opciones.nivel ?? "normal",
    variante: opciones.variante ?? "imperial",
    color: "blancas",
    personaje: opciones.personaje ?? PERSONAJE_PREDETERMINADO,
  });
}

/** Termina la partida abandonando las negras: las blancas ganan. */
function partidaGanada(opciones: OpcionesFixture = {}): Partida {
  const terminada = abandonarPartida(partidaNueva(opciones), "negras");
  if (terminada === null) throw new Error("fixture ilegal");
  return terminada;
}

let secuencia = 0;

function registro(
  parcial: Partial<RegistroPartida> & { readonly resultado: RegistroPartida["resultado"] },
): RegistroPartida {
  secuencia += 1;
  return {
    fecha: FECHA,
    partidaId: `partida-${secuencia}`,
    variante: "imperial",
    modo: "clasica",
    nivel: "normal",
    personaje: PERSONAJE_PREDETERMINADO,
    duracionMs: 60_000,
    movimientos: 12,
    ayudas: 0,
    serie: null as ResultadoSerie | null,
    ...parcial,
  };
}

describe("historial", () => {
  it("crearRegistro devuelve null en curso y deriva la terminada, incluida la abandonada", () => {
    const enCurso = partidaNueva({ id: "en-curso" });
    expect(crearRegistro({ partida: enCurso, fecha: FECHA, duracionMs: 1000, serie: null })).toBeNull();

    const ganada = partidaGanada({ id: "ganada", variante: "caballeria", nivel: "facil", modo: "rapida" });
    const entrada = crearRegistro({
      partida: ganada,
      fecha: FECHA,
      duracionMs: 45_000.4,
      serie: "ganada",
    });
    expect(entrada).toEqual({
      fecha: FECHA,
      partidaId: "ganada",
      variante: "caballeria",
      modo: "rapida",
      nivel: "facil",
      personaje: PERSONAJE_PREDETERMINADO,
      resultado: "victoria",
      duracionMs: 45_000,
      movimientos: 0,
      ayudas: 0,
      serie: "ganada",
    });

    let conJugada = partidaNueva({ id: "con-jugada" });
    conJugada = registrarSugerencia(registrarAviso(conJugada));
    const desde = indiceDeCasilla("b1");
    const hasta = indiceDeCasilla("c3");
    if (desde === null || hasta === null) throw new Error("casilla inválida");
    const trasJugada = aplicarMovimiento(conJugada, { desde, hasta, promocion: null });
    if (trasJugada === null) throw new Error("jugada ilegal en fixture");
    const abandonada = abandonarPartida(trasJugada, "blancas");
    if (abandonada === null) throw new Error("abandono ilegal en fixture");
    const porAbandono = crearRegistro({
      partida: abandonada,
      fecha: FECHA,
      duracionMs: -5,
      serie: null,
    });
    expect(porAbandono).not.toBeNull();
    expect(porAbandono).toMatchObject({
      partidaId: "con-jugada",
      resultado: "derrota",
      duracionMs: 0,
      movimientos: 1,
      ayudas: 2,
    });
  });

  it("hace roundtrip y descarta registros con forma inválida", () => {
    const almacen = crearAlmacenMemoria();
    const historial = [registro({ resultado: "victoria" }), registro({ resultado: "tablas" })];
    expect(guardarHistorial(almacen, historial)).toBe(true);
    expect(cargarHistorial(almacen)).toEqual({ ok: true, valor: historial });

    const sinFecha = [registro({ resultado: "victoria", fecha: "no-es-fecha" })];
    expect(guardarHistorial(almacen, sinFecha)).toBe(false);
    expect(cargarHistorial(almacen)).toEqual({ ok: true, valor: historial });

    expect(esHistorial([{ resultado: "victoria" }])).toBe(false);
    expect(esRegistroPartida(registro({ resultado: "victoria", duracionMs: -1 }))).toBe(false);
    expect(esRegistroPartida(registro({ resultado: "victoria", partidaId: "" }))).toBe(false);
    expect(esRegistroPartida(registro({ resultado: "victoria", variante: "otra" as VarianteId }))).toBe(
      false,
    );
    expect(esRegistroPartida(registro({ resultado: "empate" as RegistroPartida["resultado"] }))).toBe(false);
    expect(esRegistroPartida(registro({ resultado: "victoria", fecha: "no-es-fecha" }))).toBe(false);
    expect(
      esRegistroPartida(registro({ resultado: "victoria", personaje: "inventado" as PersonajeHumano })),
    ).toBe(false);
    expect(cargarHistorial(crearAlmacenMemoria())).toEqual({ ok: false, motivo: "ausente" });
  });

  it("normaliza los registros antiguos sin personaje a El Estratega y rechaza personajes inválidos", () => {
    const actual = registro({ resultado: "victoria", partidaId: "antigua", ayudas: 2 });
    const legado = Object.fromEntries(Object.entries(actual).filter(([clave]) => clave !== "personaje"));
    const almacen = crearAlmacenMemoria();
    almacen.poner(CLAVES.historial, JSON.stringify({ version: VERSION_ESQUEMA, datos: [legado] }));
    expect(esHistorial([legado])).toBe(false);
    expect(cargarHistorial(almacen)).toEqual({
      ok: true,
      valor: [{ ...legado, personaje: PERSONAJE_PREDETERMINADO }],
    });

    const invalido = crearAlmacenMemoria();
    invalido.poner(
      CLAVES.historial,
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: [{ ...actual, personaje: "inventado" }],
      }),
    );
    expect(cargarHistorial(invalido)).toEqual({ ok: false, motivo: "corrupto" });
    expect(invalido.obtener(CLAVES.historial)).toBeNull();
  });

  it("unirHistorial conserva orden guardado → actual y no duplica por partidaId", () => {
    const a = registro({ resultado: "victoria", partidaId: "a", fecha: "2026-12-19T10:00:00.000Z" });
    const b = registro({ resultado: "derrota", partidaId: "b", fecha: "2026-12-19T11:00:00.000Z" });
    const bOtraFecha = registro({
      resultado: "tablas",
      partidaId: "b",
      fecha: "2026-12-19T12:00:00.000Z",
    });
    const c = registro({ resultado: "tablas", partidaId: "c", fecha: "2026-12-19T13:00:00.000Z" });
    const cDuplicado = registro({
      resultado: "victoria",
      partidaId: "c",
      fecha: "2026-12-19T14:00:00.000Z",
    });
    expect(unirHistorial([a, b], [bOtraFecha, c, cDuplicado])).toEqual([a, b, c]);
    expect(agregarRegistro([a], b)).toEqual([a, b]);
    expect(agregarRegistro([a, b], bOtraFecha)).toEqual([a, b]);
  });

  it("una partida recuperada no duplica entradas, estadísticas ni logros tras recargar", () => {
    const almacen = crearAlmacenMemoria();
    const primera = partidaGanada({ id: "recuperada" });
    const entrada = crearRegistro({ partida: primera, fecha: FECHA, duracionMs: 30_000, serie: null });
    if (entrada === null) throw new Error("fixture ilegal");
    let historial = agregarRegistro([], entrada);
    expect(guardarHistorial(almacen, historial)).toBe(true);

    const cargado = cargarHistorial(almacen);
    if (!cargado.ok) throw new Error("historial ilegible");
    const recuperada = partidaGanada({ id: "recuperada" });
    const repetida = crearRegistro({
      partida: recuperada,
      fecha: "2026-12-20T09:00:00.000Z",
      duracionMs: 90_000,
      serie: null,
    });
    if (repetida === null) throw new Error("fixture ilegal");
    historial = agregarRegistro(cargado.valor, repetida);
    expect(historial).toHaveLength(1);
    expect(historial[0]).toEqual(entrada);
    expect(guardarHistorial(almacen, historial)).toBe(true);

    const recargado = cargarHistorial(almacen);
    if (!recargado.ok) throw new Error("historial ilegible");
    expect(recargado.valor).toHaveLength(1);
    const estadisticas = calcularEstadisticas(recargado.valor, HOY);
    expect(estadisticas.partidas).toBe(1);
    expect(estadisticas.victorias).toBe(1);

    const desbloqueados = nuevosLogros(recargado.valor, []);
    expect(desbloqueados).toHaveLength(2);
    expect(guardarLogros(almacen, { ...LOGROS_POR_PERSONAJE_VACIO, estratega: desbloqueados })).toBe(true);
    const logrosCargados = cargarLogros(almacen);
    if (!logrosCargados.ok) throw new Error("logros ilegibles");
    historial = agregarRegistro(recargado.valor, repetida);
    expect(nuevosLogros(historial, logrosCargados.valor.estratega)).toEqual([]);
  });
});

describe("estadísticas", () => {
  it("con historial vacío no inventa datos", () => {
    const estadisticas = calcularEstadisticas([], HOY);
    expect(estadisticas.partidas).toBe(0);
    expect(estadisticas.victorias).toBe(0);
    expect(estadisticas.derrotas).toBe(0);
    expect(estadisticas.tablas).toBe(0);
    expect(estadisticas.porcentajeVictorias).toBeNull();
    expect(estadisticas.rachaActual).toBe(0);
    expect(estadisticas.mejorRacha).toBe(0);
    expect(estadisticas.duracionMedia).toBeNull();
    expect(estadisticas.partidasConAyudas).toBe(0);
    expect(estadisticas.porVariante).toEqual([]);
    expect(estadisticas.porNivel).toEqual([]);
    expect(estadisticas.porModo).toEqual([]);
    expect(estadisticas.actividad).toHaveLength(14);
    expect(estadisticas.actividad.every((dia) => dia.partidas === 0)).toBe(true);
    expect(estadisticas.actividad.at(-1)?.dia).toBe(HOY);
    expect(porcentaje(0, 0)).toBeNull();
    expect(porcentaje(1, 3)).toBe(33);
  });

  it("cuenta resultados, porcentaje, rachas y duración media sin ceros engañosos", () => {
    const historial = [
      registro({ resultado: "victoria" }),
      registro({ resultado: "derrota" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "tablas" }),
    ];
    const estadisticas = calcularEstadisticas(historial, HOY);
    expect(estadisticas.partidas).toBe(4);
    expect(estadisticas.victorias).toBe(2);
    expect(estadisticas.derrotas).toBe(1);
    expect(estadisticas.tablas).toBe(1);
    expect(estadisticas.porcentajeVictorias).toBe(50);
    expect(estadisticas.rachaActual).toBe(0);
    expect(estadisticas.mejorRacha).toBe(1);

    const secuencia = [
      registro({ resultado: "victoria" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "derrota" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "victoria" }),
    ];
    expect(rachas(secuencia)).toEqual({ actual: 3, mejor: 3 });
    expect(rachas([registro({ resultado: "victoria" }), registro({ resultado: "tablas" })])).toEqual({
      actual: 0,
      mejor: 1,
    });
    expect(
      duracionMedia([
        registro({ resultado: "victoria", duracionMs: 10_000 }),
        registro({ resultado: "derrota", duracionMs: 20_000 }),
        registro({ resultado: "tablas", duracionMs: 0 }),
      ]),
    ).toEqual({ mediaMs: 15_000, n: 2 });

    const conAyudas = calcularEstadisticas(
      [registro({ resultado: "victoria", ayudas: 2 }), registro({ resultado: "derrota", ayudas: 0 })],
      HOY,
    );
    expect(conAyudas.partidasConAyudas).toBe(1);
  });

  it("agrupa por variante, nivel y modo solo con partidas reales y en orden de catálogo", () => {
    const historial = [
      registro({ resultado: "victoria", variante: "caballeria", nivel: "normal", modo: "rapida" }),
      registro({ resultado: "victoria", variante: "imperial", nivel: "normal", modo: "clasica" }),
      registro({ resultado: "tablas", variante: "imperial", nivel: "normal", modo: "clasica" }),
      registro({ resultado: "derrota", variante: "imperial", nivel: "experto", modo: "rapida" }),
    ];
    expect(porVariante(historial)).toEqual([
      {
        variante: "imperial",
        partidas: 3,
        victorias: 1,
        derrotas: 1,
        tablas: 1,
        porcentaje: 33,
      },
      {
        variante: "caballeria",
        partidas: 1,
        victorias: 1,
        derrotas: 0,
        tablas: 0,
        porcentaje: 100,
      },
    ]);
    expect(porNivel(historial).map((grupo) => grupo.nivel)).toEqual(["normal", "experto"]);
    expect(porNivel(historial)[0]).toEqual({
      nivel: "normal",
      partidas: 3,
      victorias: 2,
      derrotas: 0,
      tablas: 1,
      porcentaje: 67,
    });
    expect(porModo(historial)).toEqual([
      { modo: "clasica", partidas: 2, victorias: 1 },
      { modo: "rapida", partidas: 2, victorias: 1 },
    ]);
    const estadisticas = calcularEstadisticas(historial, HOY);
    expect(estadisticas.porVariante).toHaveLength(2);
    expect(estadisticas.porVariante.some((grupo) => grupo.variante === "los-alamos")).toBe(false);
    expect(estadisticas.porNivel.some((grupo) => grupo.nivel === "facil")).toBe(false);
    expect(estadisticas.porModo.some((grupo) => grupo.modo === "entrenamiento")).toBe(false);
  });

  it("la actividad cuenta partidas por día UTC en la ventana de 14 días", () => {
    const dias = actividad(
      [
        registro({ resultado: "victoria", fecha: "2026-12-19T09:00:00.000Z" }),
        registro({ resultado: "derrota", fecha: "2026-12-19T23:59:59.000Z" }),
        registro({ resultado: "tablas", fecha: "2026-12-16T11:00:00.000Z" }),
        registro({ resultado: "tablas", fecha: "2026-01-01T11:00:00.000Z" }),
      ],
      HOY,
    );
    expect(dias).toHaveLength(14);
    expect(dias.at(-1)).toEqual({ dia: HOY, partidas: 2 });
    expect(dias.find((dia) => dia.dia === "2026-12-16")?.partidas).toBe(1);
    expect(dias[0]?.dia).toBe("2026-12-06");
    expect(dias.reduce((suma, dia) => suma + dia.partidas, 0)).toBe(3);
  });

  it("pagina del más reciente al más antiguo, acota la página y filtra por resultado", () => {
    const historial = Array.from({ length: 10 }, (_, indice) =>
      registro({ resultado: "victoria", movimientos: indice + 1 }),
    );
    const primera = paginarHistorial(historial, "todas", 1);
    expect(primera.totalPaginas).toBe(2);
    expect(primera.pagina).toBe(1);
    expect(primera.registros.map((r) => r.movimientos)).toEqual([10, 9, 8, 7, 6, 5, 4, 3]);
    const segunda = paginarHistorial(historial, "todas", 2);
    expect(segunda.registros.map((r) => r.movimientos)).toEqual([2, 1]);
    expect(paginarHistorial(historial, "todas", 9).pagina).toBe(2);
    expect(paginarHistorial(historial, "todas", 1, 3).totalPaginas).toBe(4);

    const mixto = [
      registro({ resultado: "derrota", movimientos: 1 }),
      registro({ resultado: "victoria", movimientos: 2 }),
      registro({ resultado: "tablas", movimientos: 3 }),
      registro({ resultado: "victoria", movimientos: 4 }),
    ];
    const victorias = paginarHistorial(mixto, "victorias", 1);
    expect(victorias.registros.map((r) => r.movimientos)).toEqual([4, 2]);
    expect(victorias.totalPaginas).toBe(1);
    expect(paginarHistorial(mixto, "derrotas", 1).registros.map((r) => r.movimientos)).toEqual([1]);
    expect(paginarHistorial(mixto, "tablas", 1).registros.map((r) => r.movimientos)).toEqual([3]);
    expect(paginarHistorial([], "todas", 1)).toEqual({ registros: [], pagina: 1, totalPaginas: 1 });

    const infinita = paginarHistorial(historial, "todas", 1, Infinity);
    expect(infinita.pagina).toBe(1);
    expect(infinita.totalPaginas).toBe(1);
    expect(infinita.registros).toHaveLength(10);
    const noNumero = paginarHistorial(historial, "todas", 1, Number.NaN);
    expect(noNumero.totalPaginas).toBe(2);
    expect(noNumero.registros.map((r) => r.movimientos)).toEqual([10, 9, 8, 7, 6, 5, 4, 3]);
  });
});

describe("logros", () => {
  it("conserva exactamente el catálogo de ocho logros", () => {
    expect(LOGROS).toHaveLength(8);
    expect(IDS_LOGROS).toEqual([
      "primera_victoria",
      "racha_tres",
      "victoria_facil",
      "victoria_dificil",
      "victoria_experto",
      "victoria_sin_ayudas",
      "diez_partidas",
      "serie_ganada",
    ]);
    expect(LOGROS.map((logro) => logro.meta)).toEqual([1, 3, 1, 1, 1, 1, 10, 1]);
  });

  it("sin historial no hay ninguno y cada logro responde a su condición objetiva", () => {
    expect(logrosCumplidos([])).toEqual([]);
    for (const logro of IDS_LOGROS) expect(valorLogro(logro, [])).toBe(0);

    const primera = [registro({ resultado: "victoria", ayudas: 0 })];
    expect(cumpleLogro("primera_victoria", primera)).toBe(true);
    expect(cumpleLogro("victoria_sin_ayudas", primera)).toBe(true);
    expect(cumpleLogro("victoria_experto", primera)).toBe(false);
    expect(nuevosLogros(primera, [])).toEqual(
      expect.arrayContaining(["primera_victoria", "victoria_sin_ayudas"]),
    );

    expect(cumpleLogro("victoria_facil", [registro({ resultado: "victoria", nivel: "facil" })])).toBe(true);
    expect(cumpleLogro("victoria_dificil", [registro({ resultado: "victoria", nivel: "dificil" })])).toBe(
      true,
    );
    expect(cumpleLogro("victoria_experto", [registro({ resultado: "victoria", nivel: "experto" })])).toBe(
      true,
    );
    expect(cumpleLogro("serie_ganada", [registro({ resultado: "victoria", serie: "ganada" })])).toBe(true);
    expect(cumpleLogro("victoria_sin_ayudas", [registro({ resultado: "victoria", ayudas: 1 })])).toBe(false);

    const triunfos = [
      registro({ resultado: "victoria", nivel: "experto" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "victoria", serie: "ganada" }),
    ];
    expect(cumpleLogro("racha_tres", triunfos)).toBe(true);
    const conCorte = [
      registro({ resultado: "victoria" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "victoria" }),
      registro({ resultado: "derrota" }),
      registro({ resultado: "victoria" }),
    ];
    expect(cumpleLogro("racha_tres", conCorte)).toBe(true);
    expect(rachas(conCorte)).toEqual({ actual: 1, mejor: 3 });
    expect(valorLogro("racha_tres", triunfos)).toBe(3);
    expect(cumpleLogro("diez_partidas", triunfos)).toBe(false);
    const diez = Array.from({ length: 10 }, (_, indice) =>
      registro({ resultado: indice === 0 ? "victoria" : "derrota", partidaId: `diez-${indice}` }),
    );
    expect(cumpleLogro("diez_partidas", diez)).toBe(true);
    expect(valorLogro("diez_partidas", diez)).toBe(10);
  });

  it("limita el valor de cada logro a su meta del catálogo", () => {
    const historial = Array.from({ length: 12 }, (_, indice) =>
      registro({
        resultado: "victoria",
        nivel: indice === 0 ? "facil" : indice === 1 ? "dificil" : indice === 2 ? "experto" : "normal",
        ayudas: 0,
        serie: indice === 0 ? "ganada" : null,
      }),
    );
    for (const { id, meta } of LOGROS) {
      expect(valorLogro(id, historial)).toBe(meta);
      expect(cumpleLogro(id, historial)).toBe(true);
    }
  });

  it("los logros se desbloquean una vez aunque se registre la misma partida varias veces", () => {
    const historial = [registro({ resultado: "victoria", ayudas: 0, partidaId: "unica" })];
    const desbloqueados = nuevosLogros(historial, []);
    expect(nuevosLogros(historial, desbloqueados)).toEqual([]);
    const repetido = agregarRegistro(
      historial,
      registro({ resultado: "victoria", ayudas: 0, partidaId: "unica" }),
    );
    expect(repetido).toHaveLength(1);
    expect(nuevosLogros(repetido, desbloqueados)).toEqual([]);
  });

  it("estadoLogros devuelve los ocho logros con valor, meta y conseguido", () => {
    const historial = [registro({ resultado: "victoria", ayudas: 0 })];
    const estado = estadoLogros(historial, ["racha_tres"]);
    expect(estado).toHaveLength(8);
    expect(estado.map((logro) => logro.id)).toEqual(IDS_LOGROS);
    const porId = new Map(estado.map((logro) => [logro.id, logro]));
    expect(porId.get("primera_victoria")).toEqual({
      id: "primera_victoria",
      meta: 1,
      valor: 1,
      conseguido: true,
    });
    expect(porId.get("victoria_sin_ayudas")).toEqual({
      id: "victoria_sin_ayudas",
      meta: 1,
      valor: 1,
      conseguido: true,
    });
    expect(porId.get("victoria_facil")).toEqual({
      id: "victoria_facil",
      meta: 1,
      valor: 0,
      conseguido: false,
    });
    expect(porId.get("racha_tres")).toEqual({
      id: "racha_tres",
      meta: 3,
      valor: 1,
      conseguido: true,
    });
    expect(porId.get("diez_partidas")).toEqual({
      id: "diez_partidas",
      meta: 10,
      valor: 1,
      conseguido: false,
    });
    for (const logro of estadoLogros([], [])) expect(logro.conseguido).toBe(false);
  });

  it("persiste el mapa por personaje, migra la lista antigua a El Estratega y rechaza formas inválidas", () => {
    const almacen = crearAlmacenMemoria();
    const mapa: LogrosPorPersonaje = {
      ...LOGROS_POR_PERSONAJE_VACIO,
      estratega: ["primera_victoria", "racha_tres"],
    };
    expect(esLogrosPorPersonaje(mapa)).toBe(true);
    expect(guardarLogros(almacen, mapa)).toBe(true);
    expect(cargarLogros(almacen)).toEqual({ ok: true, valor: mapa });
    expect(
      guardarLogros(almacen, {
        ...LOGROS_POR_PERSONAJE_VACIO,
        estratega: ["primera_victoria", "primera_victoria"],
      }),
    ).toBe(false);
    expect(cargarLogros(almacen)).toEqual({ ok: true, valor: mapa });

    const antiguo = crearAlmacenMemoria();
    antiguo.poner(
      CLAVES.logros,
      JSON.stringify({ version: VERSION_ESQUEMA, datos: ["primera_victoria", "racha_tres"] }),
    );
    expect(cargarLogros(antiguo)).toEqual({
      ok: true,
      valor: { ...LOGROS_POR_PERSONAJE_VACIO, estratega: ["primera_victoria", "racha_tres"] },
    });

    const corrupto = crearAlmacenMemoria();
    corrupto.poner(
      CLAVES.logros,
      JSON.stringify({ version: VERSION_ESQUEMA, datos: ["primera_victoria", "primera_victoria"] }),
    );
    expect(cargarLogros(corrupto)).toEqual({ ok: false, motivo: "corrupto" });
    expect(corrupto.obtener(CLAVES.logros)).toBeNull();

    const desconocido = crearAlmacenMemoria();
    desconocido.poner(
      CLAVES.logros,
      JSON.stringify({ version: VERSION_ESQUEMA, datos: ["logro_inventado"] }),
    );
    expect(cargarLogros(desconocido).ok).toBe(false);

    const formasInvalidas: unknown[] = [
      { ...LOGROS_POR_PERSONAJE_VACIO, estratega: ["logro_inventado"] },
      { estratega: [] },
      { ...LOGROS_POR_PERSONAJE_VACIO, extra: [] },
      "primera_victoria",
      42,
    ];
    for (const forma of formasInvalidas) {
      expect(esLogrosPorPersonaje(forma)).toBe(false);
      const invalido = crearAlmacenMemoria();
      invalido.poner(CLAVES.logros, JSON.stringify({ version: VERSION_ESQUEMA, datos: forma }));
      expect(cargarLogros(invalido)).toEqual({ ok: false, motivo: "corrupto" });
      expect(invalido.obtener(CLAVES.logros)).toBeNull();
    }
  });

  it("aísla las condecoraciones por personaje y permite desbloquear la misma en ambos", () => {
    const victoriaIngeniera = registro({
      resultado: "victoria",
      ayudas: 0,
      personaje: "ingeniera",
    });
    const soloIngeniera = [victoriaIngeniera];
    expect(historialDePersonaje(soloIngeniera, "ingeniera")).toEqual(soloIngeniera);
    expect(historialDePersonaje(soloIngeniera, "estratega")).toEqual([]);

    const desbloqueadosIngeniera = nuevosLogros(
      historialDePersonaje(soloIngeniera, "ingeniera"),
      LOGROS_POR_PERSONAJE_VACIO.ingeniera,
    );
    expect(desbloqueadosIngeniera).toEqual(
      expect.arrayContaining(["primera_victoria", "victoria_sin_ayudas"]),
    );
    expect(
      nuevosLogros(historialDePersonaje(soloIngeniera, "estratega"), LOGROS_POR_PERSONAJE_VACIO.estratega),
    ).toEqual([]);

    const almacen = crearAlmacenMemoria();
    const trasIngeniera: LogrosPorPersonaje = {
      ...LOGROS_POR_PERSONAJE_VACIO,
      ingeniera: desbloqueadosIngeniera,
    };
    expect(guardarLogros(almacen, trasIngeniera)).toBe(true);
    const cargado = cargarLogros(almacen);
    if (!cargado.ok) throw new Error("logros ilegibles");
    expect(cargado.valor.estratega).toEqual([]);

    const victoriaEstratega = registro({
      resultado: "victoria",
      ayudas: 0,
      personaje: "estratega",
    });
    const ambos = [victoriaIngeniera, victoriaEstratega];
    const desbloqueadosEstratega = nuevosLogros(
      historialDePersonaje(ambos, "estratega"),
      cargado.valor.estratega,
    );
    expect(desbloqueadosEstratega).toEqual(
      expect.arrayContaining(["primera_victoria", "victoria_sin_ayudas"]),
    );
    const mapaFinal: LogrosPorPersonaje = {
      ...cargado.valor,
      estratega: desbloqueadosEstratega,
    };
    expect(mapaFinal.ingeniera).toContain("primera_victoria");
    expect(mapaFinal.estratega).toContain("primera_victoria");
    expect(guardarLogros(almacen, mapaFinal)).toBe(true);
    expect(cargarLogros(almacen)).toEqual({ ok: true, valor: mapaFinal });
  });
});

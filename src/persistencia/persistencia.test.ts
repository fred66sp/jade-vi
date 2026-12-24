/**
 * Pruebas de persistencia de Jade VI: envoltorio versionado, claves propias,
 * preferencias validadas e instantánea compacta reconstruida por el motor.
 */
import { describe, expect, it } from "vitest";
import {
  abandonarPartida,
  aplicarMovimiento,
  ayudasUsadas,
  crearPartida,
  crearSerie,
  type ModoJuego,
  motivoTerminacion,
  type Partida,
  partidaTerminada,
  registrarResultado,
  resultadoPartida,
  type Serie,
} from "../dominio/index.ts";
import type { NivelIa } from "../ia/index.ts";
import { type Movimiento, movimientosLegales, type VarianteId } from "../motor/index.ts";
import {
  type Almacen,
  borrarInstantanea,
  CLAVES,
  cargarInstantanea,
  cargarPreferencias,
  cargarRegistro,
  crearAlmacenMemoria,
  esCadenaDeLista,
  esEnteroNoNegativo,
  esFechaValida,
  esObjeto,
  esPreferencias,
  guardarInstantanea,
  guardarPreferencias,
  guardarRegistro,
  type Instantanea,
  PREFERENCIAS_POR_DEFECTO,
  type Preferencias,
  VERSION_ESQUEMA,
} from "./index.ts";

const FECHA = "2026-12-24T12:00:00.000Z";
const VARIANTES_IDS: readonly VarianteId[] = ["imperial", "caballeria", "los-alamos"];

const EN_CURSO = "1-12,31-18,0-1";
const TRIPLE_REPETICION = "1-12,31-18,12-1,18-31,1-12,31-18,12-1,18-31";
const MATE = `
  7-13,25-19,11-17,29-23,8-14,19-14,9-14,24-18,
  3-27,32-27,13-18,27-17,10-17,33-9,2-9,31-18,
  9-23,28-23,14-20,30-32,6-12,34-29,0-6,35-34,
  4-9,34-10,9-10,32-34,10-3,18-7,6-7,34-4,
  3-4,29-34,7-31,34-28,31-34,28-34,12-18,34-33,
  18-24,33-32,24-30Q
`;
const PROMO_ALAMOS = `
  8-14,26-20,10-16,24-18,7-13,18-13,6-13,20-13,
  14-20,25-20,11-17,28-22,17-22,29-22,9-15,20-15,
  2-32,33-32,5-35,27-21,16-21,13-7,21-27,31-27,
  35-34,32-26,4-15,22-15,34-30,7-0Q
`;
const LARGA = `
  1-12,31-18,0-1,18-14,12-20,30-31,20-16,31-30,
  1-0,14-1,16-20,1-12,0-1,30-31,1-0,31-30,
  0-1,30-31,1-0,12-1,20-12,31-30,12-20,30-31,
  20-12,1-14,0-1,31-30,12-20,30-31,1-0,31-30,
  20-12,30-31,12-1,14-18,1-12,31-30,0-1,30-31,
  12-20,31-30,20-31,18-14,1-0,14-18,31-20,18-31,
  20-16,31-18,16-20,18-31,20-12,31-20,12-1,20-31,
  1-14,31-20,14-18,20-12,18-31,12-20,0-1,20-12,
  1-0,12-20,31-18,20-16,0-1,16-20,18-14,20-16,
  1-0,30-31,14-22,16-20,22-14,31-30,0-1,20-31,
  1-0,31-18,0-1,18-31,14-18,31-20,18-31,20-16,
  31-20,30-31,20-12,31-30,1-0,30-31,12-20,31-30,
  20-12,16-20,12-1
`;

function movimientos(texto: string): Movimiento[] {
  return texto
    .split(",")
    .map((bruto) => bruto.trim())
    .filter((token) => token.length > 0)
    .map((token) => {
      const coincidencia = /^(\d+)-(\d+)([QRBN]?)$/.exec(token);
      if (coincidencia === null) throw new Error(`movimiento inválido: ${token}`);
      const promocion = coincidencia[3] === "" ? null : (coincidencia[3] as Movimiento["promocion"]);
      return { desde: Number(coincidencia[1]), hasta: Number(coincidencia[2]), promocion };
    });
}

interface OpcionesPrueba {
  readonly id?: string;
  readonly modo?: ModoJuego;
  readonly nivel?: NivelIa;
  readonly variante?: VarianteId;
}

function nuevaPartida(opciones: OpcionesPrueba = {}): Partida {
  return crearPartida({
    id: opciones.id ?? "partida-1",
    modo: opciones.modo ?? "clasica",
    nivel: opciones.nivel ?? "normal",
    variante: opciones.variante ?? "imperial",
    color: "blancas",
    personaje: "estratega",
  });
}

function aplicarSecuencia(partida: Partida, lista: readonly Movimiento[]): Partida {
  let actual = partida;
  for (const movimiento of lista) {
    const siguiente = aplicarMovimiento(actual, movimiento);
    if (siguiente === null) throw new Error(`movimiento ilegal: ${JSON.stringify(movimiento)}`);
    actual = siguiente;
  }
  return actual;
}

function instantaneaDe(partida: Partida, serie: Serie | null = null, transcurridoMs = 1234): Instantanea {
  return { partida, serie, guardadaEn: FECHA, transcurridoMs };
}

function clonarJson<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}

function datosGuardados(partida: Partida, serie: Serie | null = null): Record<string, unknown> {
  const almacen = crearAlmacenMemoria();
  guardarInstantanea(almacen, instantaneaDe(partida, serie));
  const crudo = almacen.obtener(CLAVES.instantanea);
  if (crudo === null) throw new Error("instantánea no guardada");
  return (JSON.parse(crudo) as { datos: Record<string, unknown> }).datos;
}

function guardarDatos(almacen: Almacen, datos: unknown): void {
  almacen.poner(CLAVES.instantanea, JSON.stringify({ version: VERSION_ESQUEMA, datos }));
}

function parteDe(datos: Record<string, unknown>): Record<string, unknown> {
  return clonarJson(datos).partida as Record<string, unknown>;
}

function comprobarRecuperacion(recuperada: Instantanea, original: Instantanea): void {
  expect(recuperada.guardadaEn).toBe(original.guardadaEn);
  expect(recuperada.transcurridoMs).toBe(original.transcurridoMs);
  expect(recuperada.serie).toEqual(original.serie);
  expect(recuperada.partida.id).toBe(original.partida.id);
  expect(recuperada.partida.modo).toBe(original.partida.modo);
  expect(recuperada.partida.nivel).toBe(original.partida.nivel);
  expect(recuperada.partida.colorHumano).toBe(original.partida.colorHumano);
  expect(recuperada.partida.personaje).toBe(original.partida.personaje);
  expect(recuperada.partida.ayudas).toEqual(original.partida.ayudas);
  expect(recuperada.partida.estado.variante).toBe(original.partida.estado.variante);
  expect(recuperada.partida.estado.tablero).toEqual(original.partida.estado.tablero);
  expect(recuperada.partida.estado.turno).toBe(original.partida.estado.turno);
  expect(recuperada.partida.estado.historial).toEqual(original.partida.estado.historial);
  expect(recuperada.partida.estado.mediosMovimientos).toBe(original.partida.estado.mediosMovimientos);
  expect(recuperada.partida.estado.apariciones).toEqual(original.partida.estado.apariciones);
  expect(recuperada.partida.estado.terminacion).toEqual(original.partida.estado.terminacion);
  expect(resultadoPartida(recuperada.partida)).toBe(resultadoPartida(original.partida));
  expect(motivoTerminacion(recuperada.partida)).toBe(motivoTerminacion(original.partida));
}

describe("almacén y registro versionado", () => {
  it("el almacén en memoria guarda, lista, quita y devuelve ausencia", () => {
    const almacen = crearAlmacenMemoria();
    expect(almacen.obtener("a")).toBeNull();
    expect(almacen.poner("a", "1")).toBe(true);
    expect(almacen.poner("b", "2")).toBe(true);
    expect(almacen.obtener("a")).toBe("1");
    expect(almacen.claves()).toEqual(["a", "b"]);
    almacen.quitar("a");
    expect(almacen.obtener("a")).toBeNull();
    expect(almacen.claves()).toEqual(["b"]);
  });

  it("declara claves propias de Jade VI y envoltorio de versión", () => {
    expect(VERSION_ESQUEMA).toBe(1);
    expect(CLAVES).toEqual({
      instantanea: "jade-vi.instantanea",
      preferencias: "jade-vi.preferencias",
      historial: "jade-vi.historial",
      logros: "jade-vi.logros",
    });
    for (const clave of Object.values(CLAVES)) {
      expect(clave.startsWith("jade-vi.")).toBe(true);
    }
    expect(new Set(Object.values(CLAVES)).size).toBe(Object.values(CLAVES).length);

    const almacen = crearAlmacenMemoria();
    expect(guardarRegistro(almacen, CLAVES.historial, { total: 3 })).toBe(true);
    const crudo = almacen.obtener(CLAVES.historial);
    expect(crudo).not.toBeNull();
    expect(JSON.parse(crudo ?? "{}")).toEqual({ version: VERSION_ESQUEMA, datos: { total: 3 } });
    expect(
      cargarRegistro<{ total: number }>(
        almacen,
        CLAVES.historial,
        (valor): valor is { total: number } =>
          typeof valor === "object" && valor !== null && "total" in valor && typeof valor.total === "number",
      ),
    ).toEqual({ ok: true, valor: { total: 3 } });
  });

  it("descarta registros corruptos, conserva los incompatibles e informa ausencias", () => {
    const almacen = crearAlmacenMemoria();
    almacen.poner(CLAVES.historial, "{sin json");
    expect(cargarRegistro(almacen, CLAVES.historial, esObjeto)).toEqual({
      ok: false,
      motivo: "corrupto",
    });
    expect(almacen.obtener(CLAVES.historial)).toBeNull();

    almacen.poner(CLAVES.historial, JSON.stringify({ version: VERSION_ESQUEMA, datos: [1, 2] }));
    expect(cargarRegistro(almacen, CLAVES.historial, esObjeto)).toEqual({
      ok: false,
      motivo: "corrupto",
    });
    expect(almacen.obtener(CLAVES.historial)).toBeNull();

    const incompatible = JSON.stringify({ version: 99, datos: {} });
    almacen.poner(CLAVES.historial, incompatible);
    expect(cargarRegistro(almacen, CLAVES.historial, esObjeto)).toEqual({
      ok: false,
      motivo: "incompatible",
    });
    expect(almacen.obtener(CLAVES.historial)).toBe(incompatible);

    expect(cargarRegistro(almacen, "jade-vi.ausente", esObjeto)).toEqual({
      ok: false,
      motivo: "ausente",
    });
  });

  it("mantiene las guardas de validación", () => {
    expect(esObjeto({ a: 1 })).toBe(true);
    expect(esObjeto(null)).toBe(false);
    expect(esObjeto([])).toBe(false);
    expect(esEnteroNoNegativo(0)).toBe(true);
    expect(esEnteroNoNegativo(-1)).toBe(false);
    expect(esEnteroNoNegativo(1.5)).toBe(false);
    expect(esCadenaDeLista("b", ["a", "b"])).toBe(true);
    expect(esCadenaDeLista("c", ["a", "b"])).toBe(false);
    expect(esFechaValida(FECHA)).toBe(true);
    expect(esFechaValida("2026-12-24")).toBe(false);
  });
});

describe("preferencias", () => {
  it("declara valores por defecto y ausencia inicial", () => {
    const almacen = crearAlmacenMemoria();
    expect(cargarPreferencias(almacen)).toEqual({ ok: false, motivo: "ausente" });
    expect(PREFERENCIAS_POR_DEFECTO).toEqual({
      apariencia: "",
      sonido: true,
      nivel: "normal",
      modo: "clasica",
      variante: "imperial",
      color: "blancas",
      ayudas: true,
      personaje: "estratega",
    });
  });

  it("hace ida y vuelta con variante, color y personaje", () => {
    const almacen = crearAlmacenMemoria();
    const preferencias: Preferencias = {
      apariencia: "dark",
      sonido: false,
      nivel: "experto",
      modo: "entrenamiento",
      variante: "los-alamos",
      color: "aleatorio",
      ayudas: false,
      personaje: "capitan",
    };
    expect(esPreferencias(preferencias)).toBe(true);
    expect(guardarPreferencias(almacen, preferencias)).toBe(true);
    expect(cargarPreferencias(almacen)).toEqual({ ok: true, valor: preferencias });
    const crudo = almacen.obtener(CLAVES.preferencias);
    expect(JSON.parse(crudo ?? "{}")).toEqual({ version: VERSION_ESQUEMA, datos: preferencias });

    const invalida = { ...preferencias, variante: "desconocida" } as unknown as Preferencias;
    expect(guardarPreferencias(almacen, invalida)).toBe(false);
    expect(cargarPreferencias(almacen)).toEqual({ ok: true, valor: preferencias });
  });

  it("descarta variante o color desconocidos y registros heredados incompletos", () => {
    const casos: unknown[] = [
      { ...PREFERENCIAS_POR_DEFECTO, variante: "desconocida" },
      { ...PREFERENCIAS_POR_DEFECTO, color: "verde" },
      {
        apariencia: "",
        sonido: true,
        nivel: "normal",
        modo: "clasica",
        comienzo: "humano",
        ayudas: true,
        personaje: "estratega",
      },
    ];
    for (const caso of casos) {
      const almacen = crearAlmacenMemoria();
      almacen.poner(CLAVES.preferencias, JSON.stringify({ version: VERSION_ESQUEMA, datos: caso }));
      expect(cargarPreferencias(almacen)).toEqual({ ok: false, motivo: "corrupto" });
      expect(almacen.obtener(CLAVES.preferencias)).toBeNull();
    }
  });

  it("conserva una versión incompatible sin borrarla", () => {
    const almacen = crearAlmacenMemoria();
    const crudo = JSON.stringify({ version: 2, datos: PREFERENCIAS_POR_DEFECTO });
    almacen.poner(CLAVES.preferencias, crudo);
    expect(cargarPreferencias(almacen)).toEqual({ ok: false, motivo: "incompatible" });
    expect(almacen.obtener(CLAVES.preferencias)).toBe(crudo);
  });
});

describe("instantánea compacta", () => {
  it("hace ida y vuelta en curso y terminada en las tres variantes", () => {
    for (const variante of VARIANTES_IDS) {
      const almacen = crearAlmacenMemoria();
      const enCurso = aplicarSecuencia(
        nuevaPartida({ id: `curso-${variante}`, variante }),
        movimientos(EN_CURSO),
      );
      const instantaneaCurso = instantaneaDe(enCurso, null, 900);
      guardarInstantanea(almacen, instantaneaCurso);
      const recuperadaCurso = cargarInstantanea(almacen);
      expect(recuperadaCurso.ok).toBe(true);
      if (!recuperadaCurso.ok) continue;
      comprobarRecuperacion(recuperadaCurso.valor, instantaneaCurso);
      expect(partidaTerminada(recuperadaCurso.valor.partida)).toBe(false);
      expect(recuperadaCurso.valor.partida.estado.mediosMovimientos).toBeGreaterThan(0);

      const terminada = aplicarSecuencia(
        nuevaPartida({ id: `fin-${variante}`, variante }),
        movimientos(TRIPLE_REPETICION),
      );
      const instantaneaFin = instantaneaDe(terminada, null, 1800);
      guardarInstantanea(almacen, instantaneaFin);
      const recuperadaFin = cargarInstantanea(almacen);
      expect(recuperadaFin.ok).toBe(true);
      if (!recuperadaFin.ok) continue;
      comprobarRecuperacion(recuperadaFin.valor, instantaneaFin);
      expect(partidaTerminada(recuperadaFin.valor.partida)).toBe(true);
      expect(resultadoPartida(recuperadaFin.valor.partida)).toBe("tablas");
      expect(motivoTerminacion(recuperadaFin.valor.partida)).toBe("triple_repeticion");
      const crudo = almacen.obtener(CLAVES.instantanea);
      expect(JSON.parse(crudo ?? "{}")).toMatchObject({ version: VERSION_ESQUEMA });
    }
  });

  it("rechaza guardar una instantánea con fecha inválida sin sobrescribir la válida", () => {
    const almacen = crearAlmacenMemoria();
    const partida = aplicarSecuencia(nuevaPartida({ id: "valida" }), movimientos(EN_CURSO));
    const valida = instantaneaDe(partida, null, 900);
    expect(guardarInstantanea(almacen, valida)).toBe(true);
    const invalida: Instantanea = { ...valida, guardadaEn: "no-es-fecha" };
    expect(guardarInstantanea(almacen, invalida)).toBe(false);
    const recuperada = cargarInstantanea(almacen);
    expect(recuperada.ok).toBe(true);
    if (recuperada.ok) expect(recuperada.valor.guardadaEn).toBe(FECHA);
  });

  it("guarda solo la forma compacta sin tablero, turno, medios movimientos ni apariciones", () => {
    const almacen = crearAlmacenMemoria();
    const partida = aplicarSecuencia(nuevaPartida(), movimientos(EN_CURSO));
    guardarInstantanea(almacen, instantaneaDe(partida));
    const crudo = almacen.obtener(CLAVES.instantanea);
    expect(crudo).not.toBeNull();
    const parseado = JSON.parse(crudo ?? "{}") as { version: number; datos: Record<string, unknown> };
    expect(parseado.version).toBe(VERSION_ESQUEMA);
    expect(Object.keys(parseado.datos).sort()).toEqual(["guardadaEn", "partida", "serie", "transcurridoMs"]);
    const guardada = parseado.datos.partida as Record<string, unknown>;
    expect(Object.keys(guardada).sort()).toEqual([
      "ayudas",
      "colorHumano",
      "historial",
      "id",
      "modo",
      "nivel",
      "personaje",
      "terminacion",
      "variante",
    ]);
    for (const campo of ["tablero", "turno", "mediosMovimientos", "apariciones"]) {
      expect(guardada).not.toHaveProperty(campo);
      expect(crudo ?? "").not.toContain(campo);
    }
  });

  it("recupera una partida terminada por jaque mate y por abandono", () => {
    const almacen = crearAlmacenMemoria();
    const mate = aplicarSecuencia(nuevaPartida({ id: "mate" }), movimientos(MATE));
    const instantaneaMate = instantaneaDe(mate);
    guardarInstantanea(almacen, instantaneaMate);
    const recuperadaMate = cargarInstantanea(almacen);
    expect(recuperadaMate.ok).toBe(true);
    if (recuperadaMate.ok) {
      comprobarRecuperacion(recuperadaMate.valor, instantaneaMate);
      expect(resultadoPartida(recuperadaMate.valor.partida)).toBe("victoria");
      expect(motivoTerminacion(recuperadaMate.valor.partida)).toBe("jaque_mate");
    }

    for (const bando of ["blancas", "negras"] as const) {
      const enCurso = aplicarSecuencia(nuevaPartida({ id: `abandono-${bando}` }), movimientos(EN_CURSO));
      const abandonada = abandonarPartida(enCurso, bando);
      expect(abandonada).not.toBeNull();
      if (abandonada === null) continue;
      const instantaneaAbandono = instantaneaDe(abandonada);
      guardarInstantanea(almacen, instantaneaAbandono);
      const recuperadaAbandono = cargarInstantanea(almacen);
      expect(recuperadaAbandono.ok).toBe(true);
      if (!recuperadaAbandono.ok) continue;
      comprobarRecuperacion(recuperadaAbandono.valor, instantaneaAbandono);
      expect(motivoTerminacion(recuperadaAbandono.valor.partida)).toBe("abandono");
      expect(resultadoPartida(recuperadaAbandono.valor.partida)).toBe(
        bando === "blancas" ? "derrota" : "victoria",
      );
    }
  });

  it("guarda y recupera la serie al mejor de tres coherente con variante y nivel", () => {
    const almacen = crearAlmacenMemoria();
    const partida = aplicarSecuencia(
      nuevaPartida({ id: "serie", modo: "mejor_de_tres", variante: "caballeria", nivel: "dificil" }),
      movimientos(EN_CURSO),
    );
    let serie = crearSerie("caballeria", "dificil");
    serie = registrarResultado(serie, "victoria");
    serie = registrarResultado(serie, "tablas");
    const instantanea = instantaneaDe(partida, serie);
    guardarInstantanea(almacen, instantanea);
    const recuperada = cargarInstantanea(almacen);
    expect(recuperada.ok).toBe(true);
    if (recuperada.ok) comprobarRecuperacion(recuperada.valor, instantanea);

    const sinSerie = instantaneaDe(partida, null);
    expect(guardarInstantanea(almacen, sinSerie)).toBe(false);
    expect(cargarInstantanea(almacen).ok).toBe(true);

    const crudoSinSerie = datosGuardados(partida, serie);
    guardarDatos(almacen, { ...crudoSinSerie, serie: null });
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });
    expect(almacen.obtener(CLAVES.instantanea)).toBeNull();

    const clasica = aplicarSecuencia(nuevaPartida({ id: "clasica" }), movimientos(EN_CURSO));
    expect(guardarInstantanea(almacen, instantaneaDe(clasica, crearSerie("imperial", "normal")))).toBe(false);
    const crudoClasica = datosGuardados(partida, serie);
    const parteClasica = parteDe(crudoClasica);
    guardarDatos(almacen, {
      ...crudoClasica,
      partida: { ...parteClasica, modo: "clasica" },
    });
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });

    const incoherente = datosGuardados(partida, serie);
    const serieCruda = incoherente.serie as Record<string, unknown>;
    guardarDatos(almacen, {
      ...incoherente,
      serie: { ...serieCruda, variante: "imperial" },
    });
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });
    expect(almacen.obtener(CLAVES.instantanea)).toBeNull();

    const nivelIncoherente = datosGuardados(partida, serie);
    const serieNivel = nivelIncoherente.serie as Record<string, unknown>;
    guardarDatos(almacen, {
      ...nivelIncoherente,
      serie: { ...serieNivel, nivel: "normal" },
    });
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });
  });

  it("reconstruye deterministamente 99 medios movimientos y la siguiente repetición da tablas", () => {
    const almacen = crearAlmacenMemoria();
    const original = aplicarSecuencia(nuevaPartida({ id: "larga" }), movimientos(LARGA));
    expect(partidaTerminada(original)).toBe(false);
    expect(original.estado.mediosMovimientos).toBe(99);
    expect(original.estado.historial).toHaveLength(99);
    expect(Math.max(...Object.values(original.estado.apariciones))).toBeLessThanOrEqual(2);

    const instantanea = instantaneaDe(original);
    guardarInstantanea(almacen, instantanea);
    const primera = cargarInstantanea(almacen);
    expect(primera.ok).toBe(true);
    if (!primera.ok) return;
    comprobarRecuperacion(primera.valor, instantanea);
    expect(primera.valor.partida.estado.mediosMovimientos).toBe(99);
    expect(primera.valor.partida.estado.historial).toHaveLength(99);

    const segunda = cargarInstantanea(almacen);
    expect(segunda.ok).toBe(true);
    if (!segunda.ok) return;
    expect(segunda.valor).toEqual(primera.valor);

    const repeticion: Movimiento = { desde: 20, hasta: 31, promocion: null };
    expect(movimientosLegales(primera.valor.partida.estado)).toContainEqual(repeticion);
    const trasRepeticion = aplicarMovimiento(primera.valor.partida, repeticion);
    expect(trasRepeticion).not.toBeNull();
    if (trasRepeticion === null) return;
    expect(partidaTerminada(trasRepeticion)).toBe(true);
    expect(trasRepeticion.estado.mediosMovimientos).toBe(100);
    expect(trasRepeticion.estado.terminacion).toEqual({
      resultado: "tablas",
      motivo: "triple_repeticion",
    });
    expect(resultadoPartida(trasRepeticion)).toBe("tablas");
  });

  it("rechaza y borra instantáneas corruptas o incoherentes", () => {
    const variante = nuevaPartida();
    const enCurso = aplicarSecuencia(variante, movimientos(EN_CURSO));
    const terminal = aplicarSecuencia(nuevaPartida(), movimientos(TRIPLE_REPETICION));

    const casos: Array<[string, unknown]> = [];
    casos.push(["json roto", "{sin json"]);
    casos.push([
      "forma inválida",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: { partida: {}, serie: null, guardadaEn: FECHA, transcurridoMs: 0 },
      }),
    ]);

    const datosIlegal = datosGuardados(enCurso);
    casos.push([
      "movimiento ilegal",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosIlegal,
          partida: {
            ...parteDe(datosIlegal),
            historial: [{ desde: 0, hasta: 1, promocion: null }],
          },
        },
      }),
    ]);

    const promo = aplicarSecuencia(
      nuevaPartida({ id: "promo", variante: "los-alamos" }),
      movimientos(PROMO_ALAMOS),
    );
    const datosPromo = datosGuardados(promo);
    const historialPromo = clonarJson((datosPromo.partida as Record<string, unknown>).historial) as Array<
      Record<string, unknown>
    >;
    const ultimaPromo = historialPromo.at(-1);
    if (ultimaPromo === undefined) throw new Error("historial de promoción vacío");
    ultimaPromo.promocion = "B";
    casos.push([
      "promoción no autorizada en los-alamos",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosPromo,
          partida: { ...parteDe(datosPromo), historial: historialPromo },
        },
      }),
    ]);

    const datosEnCurso = datosGuardados(enCurso);
    casos.push([
      "terminación incoherente no terminal",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosEnCurso,
          partida: {
            ...parteDe(datosEnCurso),
            terminacion: { resultado: "blancas", motivo: "jaque_mate" },
          },
        },
      }),
    ]);
    casos.push([
      "terminación incoherente abandono en tablas",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosEnCurso,
          partida: {
            ...parteDe(datosEnCurso),
            terminacion: { resultado: "tablas", motivo: "abandono" },
          },
        },
      }),
    ]);

    const datosTerminal = datosGuardados(terminal);
    casos.push([
      "terminación reconstruida sin guardar",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosTerminal,
          partida: { ...parteDe(datosTerminal), terminacion: null },
        },
      }),
    ]);

    const datosTrasTerminar = datosGuardados(terminal);
    const historialTrasTerminar = clonarJson(
      (datosTrasTerminar.partida as Record<string, unknown>).historial,
    ) as Array<Record<string, unknown>>;
    historialTrasTerminar.push({ desde: 1, hasta: 12, promocion: null });
    casos.push([
      "jugada tras terminar",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosTrasTerminar,
          partida: { ...parteDe(datosTrasTerminar), historial: historialTrasTerminar },
        },
      }),
    ]);

    const datosVariante = datosGuardados(enCurso);
    casos.push([
      "variante desconocida",
      JSON.stringify({
        version: VERSION_ESQUEMA,
        datos: {
          ...datosVariante,
          partida: { ...parteDe(datosVariante), variante: "desconocida" },
        },
      }),
    ]);

    for (const [nombre, crudo] of casos) {
      const almacen = crearAlmacenMemoria();
      almacen.poner(CLAVES.instantanea, crudo as string);
      expect(cargarInstantanea(almacen), nombre).toEqual({ ok: false, motivo: "corrupto" });
      expect(almacen.obtener(CLAVES.instantanea), nombre).toBeNull();
    }
  });

  it("conserva una instantánea incompatible sin borrarla", () => {
    const almacen = crearAlmacenMemoria();
    const crudo = JSON.stringify({ version: VERSION_ESQUEMA + 1, datos: {} });
    almacen.poner(CLAVES.instantanea, crudo);
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "incompatible" });
    expect(almacen.obtener(CLAVES.instantanea)).toBe(crudo);
  });

  it("recupera promociones legales en los-alamos y borra las no autorizadas", () => {
    const almacen = crearAlmacenMemoria();
    const promo = aplicarSecuencia(
      nuevaPartida({ id: "promo-legal", variante: "los-alamos" }),
      movimientos(PROMO_ALAMOS),
    );
    const instantanea = instantaneaDe(promo);
    guardarInstantanea(almacen, instantanea);
    const recuperada = cargarInstantanea(almacen);
    expect(recuperada.ok).toBe(true);
    if (recuperada.ok) {
      comprobarRecuperacion(recuperada.valor, instantanea);
      const ultimo = recuperada.valor.partida.estado.historial.at(-1);
      expect(ultimo?.promocion).toBe("Q");
      if (ultimo !== undefined) {
        expect(recuperada.valor.partida.estado.tablero[ultimo.hasta]?.tipo).toBe("Q");
      }
    }

    const corrupta = datosGuardados(promo);
    const historial = clonarJson((corrupta.partida as Record<string, unknown>).historial) as Array<
      Record<string, unknown>
    >;
    const ultima = historial.at(-1);
    if (ultima === undefined) throw new Error("historial de promoción vacío");
    ultima.promocion = "B";
    guardarDatos(almacen, {
      ...corrupta,
      partida: { ...parteDe(corrupta), historial },
    });
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });
    expect(almacen.obtener(CLAVES.instantanea)).toBeNull();
  });

  it("reanuda una partida recuperada sin duplicar estado al recargar", () => {
    const almacen = crearAlmacenMemoria();
    const esperadaInicial = aplicarSecuencia(nuevaPartida({ id: "reanudar" }), movimientos(EN_CURSO));
    guardarInstantanea(almacen, instantaneaDe(esperadaInicial));
    const primera = cargarInstantanea(almacen);
    expect(primera.ok).toBe(true);
    if (!primera.ok) return;
    comprobarRecuperacion(primera.valor, instantaneaDe(esperadaInicial));
    expect(primera.valor.partida.estado.historial).toHaveLength(3);

    const siguiente: Movimiento = { desde: 18, hasta: 31, promocion: null };
    const esperadaSiguiente = aplicarMovimiento(esperadaInicial, siguiente);
    expect(esperadaSiguiente).not.toBeNull();
    if (esperadaSiguiente === null) return;
    const continuada = aplicarMovimiento(primera.valor.partida, siguiente);
    expect(continuada).not.toBeNull();
    if (continuada === null) return;
    expect(continuada.estado.historial).toHaveLength(4);
    expect(continuada.estado).toEqual(esperadaSiguiente.estado);

    guardarInstantanea(almacen, instantaneaDe(continuada, null, 2000));
    const segunda = cargarInstantanea(almacen);
    expect(segunda.ok).toBe(true);
    if (!segunda.ok) return;
    expect(segunda.valor.partida.estado.historial).toHaveLength(4);
    expect(segunda.valor.partida.estado).toEqual(esperadaSiguiente.estado);
    expect(segunda.valor.partida.estado.tablero).toEqual(esperadaSiguiente.estado.tablero);
    expect(segunda.valor.partida.estado.apariciones).toEqual(esperadaSiguiente.estado.apariciones);
    const crudo = almacen.obtener(CLAVES.instantanea);
    const datos = (JSON.parse(crudo ?? "{}") as { datos: Record<string, unknown> }).datos;
    expect((parteDe(datos).historial as unknown[]).length).toBe(4);
  });

  it("aísla registros corruptos y no contamina claves connect4.*", () => {
    const almacen = crearAlmacenMemoria();
    const partida = aplicarSecuencia(nuevaPartida(), movimientos(EN_CURSO));
    const preferencias: Preferencias = { ...PREFERENCIAS_POR_DEFECTO, variante: "caballeria" };
    guardarInstantanea(almacen, instantaneaDe(partida));
    guardarPreferencias(almacen, preferencias);
    almacen.poner("connect4.instantanea", "ajena");
    almacen.poner("connect4.preferencias", "ajena");

    almacen.poner(CLAVES.preferencias, "{roto");
    expect(cargarPreferencias(almacen)).toEqual({ ok: false, motivo: "corrupto" });
    expect(almacen.obtener(CLAVES.preferencias)).toBeNull();
    const instantanea = cargarInstantanea(almacen);
    expect(instantanea.ok).toBe(true);
    if (instantanea.ok) expect(instantanea.valor.partida.id).toBe("partida-1");
    expect(almacen.obtener("connect4.instantanea")).toBe("ajena");
    expect(almacen.obtener("connect4.preferencias")).toBe("ajena");

    guardarPreferencias(almacen, preferencias);
    almacen.poner(CLAVES.instantanea, "{roto");
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });
    expect(cargarPreferencias(almacen)).toEqual({ ok: true, valor: preferencias });
    expect(almacen.obtener("connect4.instantanea")).toBe("ajena");
    expect(almacen.obtener(CLAVES.historial)).toBeNull();

    guardarInstantanea(almacen, instantaneaDe(partida));
    borrarInstantanea(almacen);
    expect(almacen.obtener(CLAVES.instantanea)).toBeNull();
    expect(almacen.obtener("connect4.instantanea")).toBe("ajena");
    expect(ayudasUsadas(partida)).toBe(0);
  });
});

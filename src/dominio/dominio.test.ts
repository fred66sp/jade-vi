/**
 * Pruebas del dominio de partida de Jade VI: configuración y color, turnos,
 * terminales, promoción, modos, serie al mejor de tres, deshacer de
 * entrenamiento, ayudas y coordinación con la IA.
 */
import { describe, expect, it } from "vitest";
import type { NivelIa } from "../ia/index.ts";
import {
  type Bando,
  crearEstadoInicial,
  estaEnJaque,
  type Movimiento,
  movimientosLegales,
  type VarianteId,
} from "../motor/index.ts";
import {
  abandonarPartida,
  aplicarMovimiento,
  aplicarMovimientoHumano,
  aplicarMovimientoMaquina,
  aplicarRespuestaMaquina,
  avisoPartida,
  ayudasUsadas,
  buscarJugadaMaquina,
  COLORES,
  type ColorElegido,
  crearPartida,
  crearSerie,
  deshacerPermitido,
  deshacerRonda,
  esColorElegido,
  esModoJuego,
  esPersonajeHumano,
  esTurnoHumano,
  esTurnoMaquina,
  MODOS_JUEGO,
  type ModoJuego,
  motivoTerminacion,
  type OpcionesPartida,
  type Partida,
  PERSONAJES_HUMANOS,
  type PersonajeHumano,
  partidaTerminada,
  puedeJugarHumano,
  RESULTADOS,
  RESULTADOS_SERIE,
  registrarAviso,
  registrarResultado,
  registrarSugerencia,
  resultadoPartida,
  resultadoSerie,
  serieTerminada,
  sugerirMovimiento,
  usoAyudas,
} from "./index.ts";

const VARIANTES_IDS: readonly VarianteId[] = ["imperial", "caballeria", "los-alamos"];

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

const TRIPLE_REPETICION = "1-12,31-18,12-1,18-31,1-12,31-18,12-1,18-31";

const CAPTURA = "9-15,31-18,8-14";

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
  readonly color?: ColorElegido;
  readonly personaje?: PersonajeHumano;
  readonly azar?: () => number;
}

function nuevaPartida(opciones: OpcionesPrueba = {}): Partida {
  const base: OpcionesPartida = {
    id: opciones.id ?? "partida-1",
    modo: opciones.modo ?? "clasica",
    nivel: opciones.nivel ?? "normal",
    variante: opciones.variante ?? "imperial",
    color: opciones.color ?? "blancas",
    personaje: opciones.personaje ?? "estratega",
  };
  return crearPartida(opciones.azar === undefined ? base : { ...base, azar: opciones.azar });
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

describe("creación y configuración", () => {
  it("expone las listas admitidas y las guardas", () => {
    expect(MODOS_JUEGO).toEqual(["clasica", "rapida", "mejor_de_tres", "entrenamiento"]);
    expect(COLORES).toEqual(["blancas", "negras", "aleatorio"]);
    expect(PERSONAJES_HUMANOS).toEqual(["estratega", "ingeniera", "profesor", "aristocrata", "capitan"]);
    expect(RESULTADOS).toEqual(["victoria", "derrota", "tablas"]);
    expect(MODOS_JUEGO.every((modo) => esModoJuego(modo))).toBe(true);
    expect(esModoJuego("otro")).toBe(false);
    expect(COLORES.every((color) => esColorElegido(color))).toBe(true);
    expect(esColorElegido("verde")).toBe(false);
    expect(PERSONAJES_HUMANOS.every((personaje) => esPersonajeHumano(personaje))).toBe(true);
    expect(esPersonajeHumano("otro")).toBe(false);
  });

  it("crea partidas en las tres variantes y usa imperial por defecto", () => {
    const porDefecto = crearPartida({
      id: "defecto",
      modo: "clasica",
      nivel: "normal",
      color: "blancas",
      personaje: "estratega",
    });
    expect(porDefecto.estado.variante).toBe("imperial");

    for (const variante of VARIANTES_IDS) {
      const partida = nuevaPartida({ id: `id-${variante}`, variante });
      expect(partida.id).toBe(`id-${variante}`);
      expect(partida.estado).toEqual(crearEstadoInicial(variante));
      expect(partida.estado.variante).toBe(variante);
      expect(partida.estado.turno).toBe("blancas");
      expect(partida.modo).toBe("clasica");
      expect(partida.nivel).toBe("normal");
      expect(partida.colorHumano).toBe("blancas");
      expect(partida.personaje).toBe("estratega");
      expect(partida.ayudas).toEqual({ sugerencias: 0, avisos: 0, deshaceres: 0 });
    }
  });

  it("conserva modo, nivel, color y personaje", () => {
    for (const modo of MODOS_JUEGO) {
      const partida = nuevaPartida({
        modo,
        nivel: "dificil",
        color: "negras",
        personaje: "capitan",
      });
      expect(partida.modo).toBe(modo);
      expect(partida.nivel).toBe("dificil");
      expect(partida.colorHumano).toBe("negras");
      expect(partida.personaje).toBe("capitan");
    }
  });

  it("rechaza campos y variante inválidos al crear", () => {
    const base: OpcionesPartida = {
      id: "valida",
      modo: "clasica",
      nivel: "normal",
      color: "blancas",
      personaje: "estratega",
    };
    expect(() => crearPartida({ ...base, id: "" })).toThrow();
    expect(() => crearPartida({ ...base, modo: "otro" as ModoJuego })).toThrow();
    expect(() => crearPartida({ ...base, nivel: "imposible" as NivelIa })).toThrow();
    expect(() => crearPartida({ ...base, variante: "desconocida" as VarianteId })).toThrow();
    expect(() => crearPartida({ ...base, color: "verde" as ColorElegido })).toThrow();
    expect(() => crearPartida({ ...base, personaje: "otro" as PersonajeHumano })).toThrow();
    expect(() => crearPartida({ ...base, azar: "no-es-funcion" as unknown as () => number })).toThrow();
  });

  it("resuelve color aleatorio con azar inyectado y umbral 0,5 sin alterar el turno inicial", () => {
    const blancas = nuevaPartida({ color: "aleatorio", azar: () => 0.49 });
    expect(blancas.colorHumano).toBe("blancas");
    expect(blancas.estado.turno).toBe("blancas");

    const negras = nuevaPartida({ color: "aleatorio", azar: () => 0.5 });
    expect(negras.colorHumano).toBe("negras");
    expect(negras.estado.turno).toBe("blancas");

    const casiUno = nuevaPartida({ color: "aleatorio", azar: () => 0.99 });
    expect(casiUno.colorHumano).toBe("negras");
    expect(casiUno.estado.turno).toBe("blancas");

    expect(nuevaPartida({ color: "blancas" }).colorHumano).toBe("blancas");
    const negrasExplicitas = nuevaPartida({ color: "negras" });
    expect(negrasExplicitas.colorHumano).toBe("negras");
    expect(negrasExplicitas.estado.turno).toBe("blancas");
  });
});

describe("turnos y transiciones", () => {
  it("aplica jugadas humanas y de máquina sin mutar y rechaza turno o jugada ilegal", () => {
    const inicial = nuevaPartida({ color: "blancas" });
    expect(esTurnoHumano(inicial)).toBe(true);
    expect(esTurnoMaquina(inicial)).toBe(false);
    expect(puedeJugarHumano(inicial)).toBe(true);

    const jugadaHumana: Movimiento = { desde: 1, hasta: 12, promocion: null };
    expect(aplicarMovimientoMaquina(inicial, jugadaHumana)).toBeNull();
    expect(aplicarMovimiento(inicial, { desde: 0, hasta: 1, promocion: null })).toBeNull();

    const trasHumano = aplicarMovimientoHumano(inicial, jugadaHumana);
    expect(trasHumano).not.toBeNull();
    if (trasHumano === null) return;
    expect(inicial.estado.historial).toHaveLength(0);
    expect(trasHumano.estado.historial).toHaveLength(1);
    expect(trasHumano.estado.turno).toBe("negras");
    expect(esTurnoHumano(trasHumano)).toBe(false);
    expect(esTurnoMaquina(trasHumano)).toBe(true);
    expect(puedeJugarHumano(trasHumano)).toBe(false);
    expect(aplicarMovimientoHumano(trasHumano, { desde: 31, hasta: 18, promocion: null })).toBeNull();

    const jugadaMaquina: Movimiento = { desde: 31, hasta: 18, promocion: null };
    expect(aplicarMovimientoMaquina(trasHumano, { desde: 0, hasta: 1, promocion: null })).toBeNull();
    const trasMaquina = aplicarMovimientoMaquina(trasHumano, jugadaMaquina);
    expect(trasMaquina).not.toBeNull();
    if (trasMaquina === null) return;
    expect(trasHumano.estado.historial).toHaveLength(1);
    expect(trasMaquina.estado.historial).toHaveLength(2);
    expect(trasMaquina.estado.turno).toBe("blancas");
    expect(esTurnoHumano(trasMaquina)).toBe(true);
  });

  it("con color humano negras, la máquina abre y el humano juega después", () => {
    const inicial = nuevaPartida({ color: "negras" });
    expect(esTurnoHumano(inicial)).toBe(false);
    expect(esTurnoMaquina(inicial)).toBe(true);
    expect(aplicarMovimientoHumano(inicial, { desde: 1, hasta: 12, promocion: null })).toBeNull();
    const trasMaquina = aplicarMovimientoMaquina(inicial, { desde: 1, hasta: 12, promocion: null });
    expect(trasMaquina).not.toBeNull();
    if (trasMaquina === null) return;
    expect(trasMaquina.estado.turno).toBe("negras");
    expect(esTurnoHumano(trasMaquina)).toBe(true);
    expect(esTurnoMaquina(trasMaquina)).toBe(false);
  });

  it("rechaza jugadas tras terminar", () => {
    const terminada = aplicarSecuencia(nuevaPartida({ color: "blancas" }), movimientos(TRIPLE_REPETICION));
    expect(partidaTerminada(terminada)).toBe(true);
    expect(esTurnoHumano(terminada)).toBe(false);
    expect(esTurnoMaquina(terminada)).toBe(false);
    expect(puedeJugarHumano(terminada)).toBe(false);
    const jugada: Movimiento = { desde: 1, hasta: 12, promocion: null };
    expect(aplicarMovimiento(terminada, jugada)).toBeNull();
    expect(aplicarMovimientoHumano(terminada, jugada)).toBeNull();
    expect(aplicarMovimientoMaquina(terminada, jugada)).toBeNull();
  });

  it("exige la promoción del motor y respeta las piezas autorizadas por variante", () => {
    const base = nuevaPartida({ variante: "los-alamos", color: "blancas" });
    const lista = movimientos(PROMO_ALAMOS);
    const previa = aplicarSecuencia(base, lista.slice(0, -1));
    const ultima = lista.at(-1);
    expect(ultima).toBeDefined();
    if (ultima === undefined) return;
    expect(ultima.promocion).toBe("Q");

    expect(aplicarMovimiento(previa, { ...ultima, promocion: null })).toBeNull();
    expect(aplicarMovimiento(previa, { ...ultima, promocion: "B" })).toBeNull();
    const conDama = aplicarMovimiento(previa, ultima);
    expect(conDama).not.toBeNull();
    if (conDama === null) return;
    expect(conDama.estado.tablero[ultima.hasta]?.tipo).toBe("Q");
    expect(conDama.estado.turno).toBe("blancas");
  });
});

describe("resultado, motivo y abandono", () => {
  it("da victoria o derrota por jaque mate según el color humano", () => {
    const lista = movimientos(MATE);
    const blanca = aplicarSecuencia(nuevaPartida({ color: "blancas" }), lista);
    expect(partidaTerminada(blanca)).toBe(true);
    expect(blanca.estado.terminacion).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
    expect(resultadoPartida(blanca)).toBe("victoria");
    expect(motivoTerminacion(blanca)).toBe("jaque_mate");

    const negra = aplicarSecuencia(nuevaPartida({ color: "negras" }), lista);
    expect(resultadoPartida(negra)).toBe("derrota");
    expect(motivoTerminacion(negra)).toBe("jaque_mate");
  });

  it("da tablas por triple repetición", () => {
    const partida = aplicarSecuencia(nuevaPartida({ color: "blancas" }), movimientos(TRIPLE_REPETICION));
    expect(partida.estado.terminacion).toEqual({ resultado: "tablas", motivo: "triple_repeticion" });
    expect(resultadoPartida(partida)).toBe("tablas");
    expect(motivoTerminacion(partida)).toBe("triple_repeticion");
  });

  it("abandona cualquiera de los dos bandos y rechaza tras terminar o con bando inválido", () => {
    const enCurso = aplicarSecuencia(nuevaPartida({ color: "blancas" }), movimientos("1-12,31-18,0-1"));
    expect(resultadoPartida(enCurso)).toBeNull();
    expect(motivoTerminacion(enCurso)).toBeNull();

    const abandonaBlancas = abandonarPartida(enCurso, "blancas");
    expect(abandonaBlancas).not.toBeNull();
    if (abandonaBlancas !== null) {
      expect(resultadoPartida(abandonaBlancas)).toBe("derrota");
      expect(motivoTerminacion(abandonaBlancas)).toBe("abandono");
      expect(enCurso.estado.terminacion).toBeNull();
    }

    const abandonaNegras = abandonarPartida(enCurso, "negras");
    expect(abandonaNegras).not.toBeNull();
    if (abandonaNegras !== null) {
      expect(resultadoPartida(abandonaNegras)).toBe("victoria");
      expect(motivoTerminacion(abandonaNegras)).toBe("abandono");
    }

    const humanasNegras = aplicarSecuencia(nuevaPartida({ color: "negras" }), movimientos("1-12,31-18,0-1"));
    const negrasAbandonan = abandonarPartida(humanasNegras, "negras");
    expect(negrasAbandonan).not.toBeNull();
    if (negrasAbandonan !== null) expect(resultadoPartida(negrasAbandonan)).toBe("derrota");
    const blancasAbandonan = abandonarPartida(humanasNegras, "blancas");
    expect(blancasAbandonan).not.toBeNull();
    if (blancasAbandonan !== null) expect(resultadoPartida(blancasAbandonan)).toBe("victoria");

    const terminada = aplicarSecuencia(nuevaPartida({ color: "blancas" }), movimientos(TRIPLE_REPETICION));
    expect(abandonarPartida(terminada, "blancas")).toBeNull();
    expect(abandonarPartida(enCurso, "verde" as Bando)).toBeNull();
  });
});

describe("variante inmutable, modos y serie al mejor de tres", () => {
  it("la variante permanece inmutable durante la partida", () => {
    for (const variante of VARIANTES_IDS) {
      const inicial = nuevaPartida({ variante });
      const legal = movimientosLegales(inicial.estado)[0];
      expect(legal).toBeDefined();
      if (legal === undefined) continue;
      const siguiente = aplicarMovimiento(inicial, legal);
      expect(siguiente).not.toBeNull();
      if (siguiente === null) continue;
      expect(siguiente.estado.variante).toBe(variante);
      expect(inicial.estado.variante).toBe(variante);
    }
  });

  it("serie al mejor de tres: dos victorias, dos derrotas y empate en tres rondas", () => {
    expect(RESULTADOS_SERIE).toEqual(["ganada", "perdida", "empate"]);

    const vacia = crearSerie("imperial", "normal");
    expect(vacia).toEqual({
      variante: "imperial",
      nivel: "normal",
      victorias: 0,
      derrotas: 0,
      tablas: 0,
      ronda: 0,
    });
    expect(serieTerminada(vacia)).toBe(false);
    expect(resultadoSerie(vacia)).toBeNull();

    let ganada = registrarResultado(vacia, "victoria");
    expect(resultadoSerie(ganada)).toBeNull();
    expect(serieTerminada(ganada)).toBe(false);
    ganada = registrarResultado(ganada, "victoria");
    expect(ganada).toMatchObject({ victorias: 2, derrotas: 0, tablas: 0, ronda: 2 });
    expect(serieTerminada(ganada)).toBe(true);
    expect(resultadoSerie(ganada)).toBe("ganada");

    let perdida = crearSerie("los-alamos", "experto");
    perdida = registrarResultado(perdida, "derrota");
    expect(resultadoSerie(perdida)).toBeNull();
    perdida = registrarResultado(perdida, "derrota");
    expect(perdida).toMatchObject({ victorias: 0, derrotas: 2, tablas: 0, ronda: 2 });
    expect(resultadoSerie(perdida)).toBe("perdida");

    let empate = crearSerie("caballeria", "facil");
    empate = registrarResultado(empate, "victoria");
    empate = registrarResultado(empate, "derrota");
    empate = registrarResultado(empate, "tablas");
    expect(empate).toMatchObject({ victorias: 1, derrotas: 1, tablas: 1, ronda: 3 });
    expect(serieTerminada(empate)).toBe(true);
    expect(resultadoSerie(empate)).toBe("empate");

    let soloTablas = crearSerie("imperial", "normal");
    soloTablas = registrarResultado(soloTablas, "tablas");
    soloTablas = registrarResultado(soloTablas, "tablas");
    soloTablas = registrarResultado(soloTablas, "tablas");
    expect(soloTablas).toMatchObject({ victorias: 0, derrotas: 0, tablas: 3, ronda: 3 });
    expect(serieTerminada(soloTablas)).toBe(true);
    expect(resultadoSerie(soloTablas)).toBe("empate");
  });
});

describe("deshacer de entrenamiento", () => {
  it("reconstruye desde el historial, limpia la terminación y contabiliza el deshacer", () => {
    const lista = movimientos(MATE);
    const previa = aplicarSecuencia(
      nuevaPartida({ modo: "entrenamiento", color: "blancas" }),
      lista.slice(0, -1),
    );
    const terminada = aplicarSecuencia(previa, lista.slice(-1));
    expect(partidaTerminada(terminada)).toBe(true);
    expect(deshacerPermitido(terminada)).toBe(true);

    const deshecha = deshacerRonda(terminada);
    expect(deshecha).not.toBeNull();
    if (deshecha === null) return;
    expect(terminada.estado.historial).toHaveLength(43);
    expect(deshecha.estado.historial).toHaveLength(42);
    expect(partidaTerminada(deshecha)).toBe(false);
    expect(deshecha.estado.terminacion).toBeNull();
    expect(deshecha.estado.turno).toBe("blancas");
    expect(deshecha.colorHumano).toBe("blancas");
    expect(deshecha.estado.tablero).toEqual(previa.estado.tablero);
    expect(deshecha.estado.mediosMovimientos).toBe(previa.estado.mediosMovimientos);
    expect(deshecha.estado.apariciones).toEqual(previa.estado.apariciones);
    expect(deshecha.ayudas).toEqual({ sugerencias: 0, avisos: 0, deshaceres: 1 });
    expect(usoAyudas(deshecha)).toBe(true);
    expect(ayudasUsadas(deshecha)).toBe(1);
  });

  it("con el humano en negras usa la paridad del historial y devuelve su turno", () => {
    const partida = aplicarSecuencia(
      nuevaPartida({ modo: "entrenamiento", color: "negras" }),
      movimientos("1-12,31-18,12-1"),
    );
    expect(deshacerPermitido(partida)).toBe(true);
    const deshecha = deshacerRonda(partida);
    expect(deshecha).not.toBeNull();
    if (deshecha === null) return;
    expect(deshecha.estado.historial).toHaveLength(1);
    expect(deshecha.estado.turno).toBe("negras");
    expect(deshecha.estado.tablero).toEqual(
      aplicarSecuencia(nuevaPartida({ color: "negras" }), movimientos("1-12")).estado.tablero,
    );
    expect(deshecha.ayudas.deshaceres).toBe(1);
  });

  it("solo procede en entrenamiento con jugadas humanas y falla si la reconstrucción falla", () => {
    const sinJugadas = nuevaPartida({ modo: "entrenamiento", color: "blancas" });
    expect(deshacerPermitido(sinJugadas)).toBe(false);
    expect(deshacerRonda(sinJugadas)).toBeNull();

    const clasica = aplicarSecuencia(
      nuevaPartida({ modo: "clasica", color: "blancas" }),
      movimientos("1-12,31-18"),
    );
    expect(deshacerPermitido(clasica)).toBe(false);
    expect(deshacerRonda(clasica)).toBeNull();

    const soloMachine = aplicarSecuencia(
      nuevaPartida({ modo: "entrenamiento", color: "negras" }),
      movimientos("1-12"),
    );
    expect(deshacerPermitido(soloMachine)).toBe(false);
    expect(deshacerRonda(soloMachine)).toBeNull();

    const base = nuevaPartida({ modo: "entrenamiento", color: "blancas" });
    const rota: Partida = {
      ...base,
      estado: {
        ...base.estado,
        historial: [
          { desde: 0, hasta: 1, promocion: null },
          { desde: 1, hasta: 12, promocion: null },
          { desde: 1, hasta: 12, promocion: null },
        ],
      },
    };
    expect(deshacerPermitido(rota)).toBe(true);
    expect(deshacerRonda(rota)).toBeNull();
  });
});

describe("ayudas de dominio", () => {
  it("registra sugerencias y avisos sin tocar el estado ni mutar la partida", () => {
    const partida = nuevaPartida({ color: "blancas" });
    expect(usoAyudas(partida)).toBe(false);
    expect(ayudasUsadas(partida)).toBe(0);

    const conSugerencia = registrarSugerencia(partida);
    expect(conSugerencia).not.toBe(partida);
    expect(conSugerencia.estado).toBe(partida.estado);
    expect(conSugerencia.ayudas).toEqual({ sugerencias: 1, avisos: 0, deshaceres: 0 });
    expect(usoAyudas(conSugerencia)).toBe(true);
    expect(ayudasUsadas(conSugerencia)).toBe(1);

    const conAviso = registrarAviso(conSugerencia);
    expect(conAviso.estado).toBe(partida.estado);
    expect(conAviso.ayudas).toEqual({ sugerencias: 1, avisos: 1, deshaceres: 0 });
    expect(ayudasUsadas(conAviso)).toBe(2);
    expect(partida.ayudas).toEqual({ sugerencias: 0, avisos: 0, deshaceres: 0 });
  });

  it("sugiere un movimiento legal y determinista solo cuando juega la persona", () => {
    const partida = nuevaPartida({ color: "blancas", nivel: "principiante" });
    const sugerido = sugerirMovimiento(partida);
    expect(sugerido).not.toBeNull();
    if (sugerido === null) return;
    expect(movimientosLegales(partida.estado)).toContainEqual(sugerido);
    expect(sugerirMovimiento(partida)).toEqual(sugerido);
    expect(aplicarMovimientoHumano(partida, sugerido)).not.toBeNull();

    const turnoMaquina = aplicarSecuencia(partida, [sugerido]);
    expect(sugerirMovimiento(turnoMaquina)).toBeNull();

    const terminada = aplicarSecuencia(nuevaPartida({ color: "blancas" }), movimientos(TRIPLE_REPETICION));
    expect(sugerirMovimiento(terminada)).toBeNull();
  });

  it("avisa de captura inmediata y de jaque en posiciones legales", () => {
    const partidaCaptura = aplicarSecuencia(nuevaPartida({ color: "negras" }), movimientos(CAPTURA));
    const avisoCaptura = avisoPartida(partidaCaptura);
    const legales = movimientosLegales(partidaCaptura.estado);
    const esperadaCaptura = legales.find(
      (movimiento) => (partidaCaptura.estado.tablero[movimiento.hasta] ?? null) !== null,
    );
    expect(avisoCaptura.enJaque).toBe(false);
    expect(avisoCaptura.enJaque).toBe(estaEnJaque(partidaCaptura.estado));
    expect(esperadaCaptura).toBeDefined();
    expect(avisoCaptura.capturaInmediata).toEqual(esperadaCaptura ?? null);
    expect(avisoCaptura.mateInmediato).toBeNull();

    const enJaque = aplicarSecuencia(nuevaPartida({ color: "negras" }), movimientos(MATE).slice(0, 9));
    expect(estaEnJaque(enJaque.estado)).toBe(true);
    const avisoJaque = avisoPartida(enJaque);
    expect(avisoJaque.enJaque).toBe(true);
  });

  it("avisa de mate inmediato y queda vacío en partida terminada", () => {
    const lista = movimientos(MATE);
    const previa = aplicarSecuencia(nuevaPartida({ color: "blancas" }), lista.slice(0, -1));
    const aviso = avisoPartida(previa);
    expect(aviso.enJaque).toBe(estaEnJaque(previa.estado));
    expect(aviso.mateInmediato).not.toBeNull();
    if (aviso.mateInmediato === null) return;
    expect(movimientosLegales(previa.estado)).toContainEqual(aviso.mateInmediato);
    const terminada = aplicarMovimiento(previa, aviso.mateInmediato);
    expect(terminada).not.toBeNull();
    if (terminada !== null) {
      expect(partidaTerminada(terminada)).toBe(true);
      expect(motivoTerminacion(terminada)).toBe("jaque_mate");
    }

    const final = aplicarSecuencia(nuevaPartida({ color: "blancas" }), lista);
    expect(avisoPartida(final)).toEqual({
      enJaque: false,
      capturaInmediata: null,
      mateInmediato: null,
    });
  });
});

describe("coordinación con la IA", () => {
  it("busca solo en turno de máquina y aplica respuestas válidas", () => {
    const inicial = nuevaPartida({ color: "blancas", nivel: "principiante" });
    expect(buscarJugadaMaquina(inicial)).toBeNull();

    const trasHumano = aplicarMovimientoHumano(inicial, { desde: 1, hasta: 12, promocion: null });
    expect(trasHumano).not.toBeNull();
    if (trasHumano === null) return;
    expect(esTurnoMaquina(trasHumano)).toBe(true);

    const resultado = buscarJugadaMaquina(trasHumano, {
      azar: () => 0,
      ahora: () => 0,
      presupuestoMs: Number.POSITIVE_INFINITY,
    });
    expect(resultado).not.toBeNull();
    if (resultado === null) return;
    expect(resultado.movimiento).not.toBeNull();
    if (resultado.movimiento === null) return;
    expect(movimientosLegales(trasHumano.estado)).toContainEqual(resultado.movimiento);

    const aplicada = aplicarRespuestaMaquina(trasHumano, trasHumano.id, resultado);
    expect(aplicada).not.toBe(trasHumano);
    expect(trasHumano.estado.historial).toHaveLength(1);
    expect(aplicada.estado.historial).toHaveLength(2);
    expect(aplicada.estado.turno).toBe("blancas");
    expect(esTurnoHumano(aplicada)).toBe(true);
  });

  it("ignora respuestas obsoletas, nulas, canceladas o inválidas sin consumir turno", () => {
    const inicial = nuevaPartida({ color: "blancas", nivel: "principiante" });
    const trasHumano = aplicarMovimientoHumano(inicial, { desde: 1, hasta: 12, promocion: null });
    expect(trasHumano).not.toBeNull();
    if (trasHumano === null) return;
    const opciones = { azar: () => 0, ahora: () => 0, presupuestoMs: Number.POSITIVE_INFINITY };
    const valida = buscarJugadaMaquina(trasHumano, opciones);
    expect(valida).not.toBeNull();
    if (valida === null) return;

    expect(aplicarRespuestaMaquina(trasHumano, "otra-partida", valida)).toBe(trasHumano);
    expect(aplicarRespuestaMaquina(trasHumano, trasHumano.id, null)).toBe(trasHumano);
    const cancelada = buscarJugadaMaquina(trasHumano, { ...opciones, senal: { cancelado: true } });
    expect(cancelada?.motivoFin).toBe("cancelada");
    expect(aplicarRespuestaMaquina(trasHumano, trasHumano.id, cancelada)).toBe(trasHumano);
    const sinMovimiento = { ...valida, movimiento: null, motivoFin: "sin_jugadas" as const };
    expect(aplicarRespuestaMaquina(trasHumano, trasHumano.id, sinMovimiento)).toBe(trasHumano);
    const invalida = {
      ...valida,
      movimiento: { desde: 0, hasta: 1, promocion: null },
      motivoFin: "completada" as const,
    };
    expect(aplicarRespuestaMaquina(trasHumano, trasHumano.id, invalida)).toBe(trasHumano);
    expect(aplicarRespuestaMaquina(inicial, inicial.id, valida)).toBe(inicial);

    expect(trasHumano.estado.historial).toHaveLength(1);
    expect(trasHumano.estado.turno).toBe("negras");
    expect(buscarJugadaMaquina(trasHumano, opciones)).not.toBeNull();
    const reintento = aplicarRespuestaMaquina(trasHumano, trasHumano.id, valida);
    expect(reintento).not.toBe(trasHumano);
    expect(reintento.estado.historial).toHaveLength(2);
  });
});

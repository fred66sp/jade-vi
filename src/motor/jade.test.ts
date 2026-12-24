import { describe, expect, it } from "vitest";
import { estaCasillaAtacada } from "./ataques.ts";
import {
  ALCANCE_POSICION_MUERTA,
  abandonar,
  aplicarMovimiento,
  type Celda,
  casillaDeIndice,
  casillasAtacadas,
  clavePosicion,
  crearEstadoDesdePosicion,
  crearEstadoInicial,
  type EstadoPartida,
  esAhogado,
  esJaqueMate,
  esPosicionMuerta,
  estaEnJaque,
  esVarianteId,
  evaluarTerminacion,
  indiceDeCasilla,
  type Movimiento,
  movimientosLegales,
  type PiezaPromocion,
  parsearPosicion,
  serializarPosicion,
  serializarTablero,
  type Tablero,
  type Terminacion,
  VARIANTE_PREDETERMINADA,
  VARIANTES,
  type VarianteId,
  validarEstadoExterno,
  varianteDe,
} from "./index.ts";

const VARIANTES_IDS: readonly VarianteId[] = ["imperial", "caballeria", "los-alamos"];
const MOTIVOS = [
  "jaque_mate",
  "ahogado",
  "triple_repeticion",
  "cien_medios_movimientos",
  "posicion_muerta",
  "abandono",
] as const;

function indice(casilla: string): number {
  const valor = indiceDeCasilla(casilla);
  if (valor === null) throw new Error(`casilla inválida: ${casilla}`);
  return valor;
}

function movimiento(desde: string, hasta: string, promocion: PiezaPromocion | null = null): Movimiento {
  return { desde: indice(desde), hasta: indice(hasta), promocion };
}

function estadoDesde(
  variante: VarianteId,
  posicion: string,
  opciones?: {
    readonly mediosMovimientos?: number;
    readonly apariciones?: Readonly<Record<string, number>>;
  },
): EstadoPartida {
  const estado = crearEstadoDesdePosicion(variante, posicion, opciones);
  if (estado === null) throw new Error(`posición inválida para ${variante}: ${posicion}`);
  return estado;
}

function destinos(movs: readonly Movimiento[], desde: string): string[] {
  const origen = indice(desde);
  return movs
    .filter((m) => m.desde === origen)
    .map((m) => casillaDeIndice(m.hasta) ?? "?")
    .sort();
}

function contarPiezas(tablero: Tablero, tipo: string, bando?: "blancas" | "negras"): number {
  return tablero.filter((c) => c !== null && c.tipo === tipo && (bando === undefined || c.bando === bando))
    .length;
}

function prng(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function comprobarEquivalenciaAtaques(tablero: Tablero, contexto = ""): void {
  for (const bando of ["blancas", "negras"] as const) {
    const esperadas: number[] = [];
    for (let casilla = 0; casilla < 36; casilla += 1) {
      if (estaCasillaAtacada(tablero, casilla, bando)) esperadas.push(casilla);
    }
    expect(casillasAtacadas(tablero, bando), `${contexto} ${bando}`).toEqual(esperadas);
  }
}

function tableroConHueco(tablero: Tablero, hueco: number): Celda[] {
  const resultado: Celda[] = new Array<Celda>(36);
  for (let casilla = 0; casilla < 36; casilla += 1) {
    if (casilla !== hueco) resultado[casilla] = tablero[casilla] ?? null;
  }
  return resultado;
}

describe("CA-01 y CA-16: catálogo y posiciones iniciales", () => {
  it("catálogo congelado con identificadores, nombres, filas y promociones", () => {
    expect(VARIANTE_PREDETERMINADA).toBe("imperial");
    expect(Object.keys(VARIANTES).sort()).toEqual(["caballeria", "imperial", "los-alamos"]);
    expect(Object.isFrozen(VARIANTES)).toBe(true);
    expect(VARIANTES.imperial).toMatchObject({
      id: "imperial",
      nombre: "Imperial",
      filaPrincipal: "RNBQKR",
      promociones: ["Q", "R", "B", "N"],
    });
    expect(VARIANTES.caballeria).toMatchObject({
      id: "caballeria",
      nombre: "Caballería",
      filaPrincipal: "RNBQKN",
      promociones: ["Q", "R", "B", "N"],
    });
    expect(VARIANTES["los-alamos"]).toMatchObject({
      id: "los-alamos",
      nombre: "Los Álamos",
      filaPrincipal: "RNQKNR",
      promociones: ["Q", "R", "N"],
    });
    for (const id of VARIANTES_IDS) {
      expect(Object.isFrozen(VARIANTES[id])).toBe(true);
      expect(Object.isFrozen(VARIANTES[id].promociones)).toBe(true);
      expect(varianteDe(id)).toBe(VARIANTES[id]);
      expect(esVarianteId(id)).toBe(true);
    }
    expect(esVarianteId("desconocida")).toBe(false);
    expect(esVarianteId("")).toBe(false);
    expect(esVarianteId(null)).toBe(false);
  });

  it("posiciones iniciales exactas derivadas de filaPrincipal", () => {
    const esperadas: Record<VarianteId, string> = {
      imperial: "rnbqkr/pppppp/6/6/PPPPPP/RNBQKR",
      caballeria: "rnbqkn/pppppp/6/6/PPPPPP/RNBQKN",
      "los-alamos": "rnqknr/pppppp/6/6/PPPPPP/RNQKNR",
    };
    expect(crearEstadoInicial().variante).toBe("imperial");
    for (const id of VARIANTES_IDS) {
      const estado = crearEstadoInicial(id);
      expect(serializarTablero(estado.tablero)).toBe(esperadas[id]);
      expect(estado.variante).toBe(id);
      expect(estado.turno).toBe("blancas");
      expect(estado.mediosMovimientos).toBe(0);
      expect(estado.historial).toEqual([]);
      expect(estado.terminacion).toBeNull();
      expect(Object.keys(estado).sort()).toEqual([
        "apariciones",
        "historial",
        "mediosMovimientos",
        "tablero",
        "terminacion",
        "turno",
        "variante",
      ]);
      expect(estado.apariciones[clavePosicion(estado.tablero, "blancas")]).toBe(1);
      const filaPrincipal = VARIANTES[id].filaPrincipal;
      const filaBlanca = Array.from({ length: 6 }, (_, c) => estado.tablero[c]?.tipo ?? "").join("");
      const filaNegra = Array.from({ length: 6 }, (_, c) =>
        (estado.tablero[30 + c]?.tipo ?? "").toLowerCase(),
      ).join("");
      expect(filaBlanca).toBe(filaPrincipal);
      expect(filaNegra).toBe(filaPrincipal.toLowerCase());
      expect(contarPiezas(estado.tablero, "P", "blancas")).toBe(6);
      expect(contarPiezas(estado.tablero, "P", "negras")).toBe(6);
    }
  });

  it("CA-18: blancas mueven primero y la fila negra no se refleja", () => {
    for (const id of VARIANTES_IDS) {
      const estado = crearEstadoInicial(id);
      expect(estado.turno).toBe("blancas");
      expect(serializarPosicion(estado.tablero, estado.turno)).toBe(`${serializarTablero(estado.tablero)} w`);
      const fila = VARIANTES[id].filaPrincipal;
      for (let c = 0; c < 6; c += 1) {
        expect(estado.tablero[c]?.tipo).toBe(fila[c]);
        expect(estado.tablero[30 + c]?.tipo).toBe(fila[c]);
        expect(estado.tablero[30 + c]?.bando).toBe("negras");
      }
    }
  });
});

describe("CA-02: conteos iniciales", () => {
  it("8, 9 y 10 movimientos legales para ambos bandos", () => {
    const esperados: Record<VarianteId, number> = { imperial: 8, caballeria: 9, "los-alamos": 10 };
    for (const id of VARIANTES_IDS) {
      const inicial = crearEstadoInicial(id);
      expect(movimientosLegales(inicial)).toHaveLength(esperados[id]);
      const negras = crearEstadoDesdePosicion(id, `${serializarTablero(inicial.tablero)} b`);
      expect(negras).not.toBeNull();
      if (negras === null) continue;
      expect(movimientosLegales(negras)).toHaveLength(esperados[id]);
      const dePeones = movimientosLegales(inicial).filter((m) => inicial.tablero[m.desde]?.tipo === "P");
      expect(dePeones).toHaveLength(6);
      expect(dePeones.every((m) => m.promocion === null)).toBe(true);
    }
  });
});

describe("CA-03 a CA-05: movimiento de piezas", () => {
  it("peón avanza una casilla, captura en diagonal y no avanza dos", () => {
    const base = estadoDesde("imperial", "k5/6/3P2/6/6/4K1 w");
    expect(destinos(movimientosLegales(base), "d4")).toEqual(["d5"]);
    expect(aplicarMovimiento(base, movimiento("d4", "d6"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });

    const captura = estadoDesde("imperial", "k5/2r3/3P2/6/6/4K1 w");
    expect(destinos(movimientosLegales(captura), "d4")).toEqual(["c5", "d5"]);
    const aplicada = aplicarMovimiento(captura, movimiento("d4", "c5"));
    expect(aplicada.ok).toBe(true);
    if (aplicada.ok) {
      expect(aplicada.estado.tablero[indice("c5")]?.tipo).toBe("P");
      expect(contarPiezas(aplicada.estado.tablero, "R", "negras")).toBe(0);
    }

    const bloqueado = estadoDesde("imperial", "k5/3N2/3P2/6/6/4K1 w");
    expect(destinos(movimientosLegales(bloqueado), "d4")).toEqual([]);
  });

  it("no existe captura al paso", () => {
    const estado = estadoDesde("imperial", "k5/3pP1/6/6/6/4K1 w");
    const legales = movimientosLegales(estado);
    expect(legales).not.toContainEqual(movimiento("e5", "d6"));
    expect(aplicarMovimiento(estado, movimiento("e5", "d6"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
  });

  it("CA-04: no existe el enroque ni derechos en el estado", () => {
    const estado = estadoDesde("imperial", "1k4/6/6/6/6/R3K1 w");
    expect(movimientosLegales(estado)).not.toContainEqual(movimiento("e1", "c1"));
    expect(aplicarMovimiento(estado, movimiento("e1", "c1"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
    const corto = estadoDesde("imperial", "1k4/6/6/6/6/R2K2 w");
    expect(movimientosLegales(corto)).not.toContainEqual(movimiento("d1", "f1"));
    expect(aplicarMovimiento(corto, movimiento("d1", "f1"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
    expect(Object.keys(estado)).not.toContain("enroque");
    expect(Object.keys(estado)).not.toContain("derechosEnroque");
    expect(estado).not.toHaveProperty("enPassant");
  });

  it("caballo salta piezas intermedias y respeta el tablero", () => {
    const estado = estadoDesde("imperial", "k5/2PPP1/2PNP1/2PPP1/6/4K1 w");
    expect(destinos(movimientosLegales(estado), "d4")).toEqual([
      "b3",
      "b5",
      "c2",
      "c6",
      "e2",
      "e6",
      "f3",
      "f5",
    ]);
  });

  it("torre, alfil y dama no saltan piezas ni capturan piezas propias", () => {
    const torre = estadoDesde("imperial", "k2r2/3P2/3R2/6/6/4K1 w");
    const destinosTorre = destinos(movimientosLegales(torre), "d4");
    expect(destinosTorre).toEqual(["a4", "b4", "c4", "d1", "d2", "d3", "e4", "f4"]);
    expect(destinosTorre).not.toContain("d5");
    expect(destinosTorre).not.toContain("d6");

    const alfil = estadoDesde("imperial", "k5/4P1/3B2/6/6/4K1 w");
    const destinosAlfil = destinos(movimientosLegales(alfil), "d4");
    expect(destinosAlfil).toEqual(["a1", "b2", "b6", "c3", "c5", "e3", "f2"]);
    expect(destinosAlfil).not.toContain("e5");
    expect(destinosAlfil).not.toContain("f6");

    const dama = estadoDesde("imperial", "k5/6/3Q2/6/6/4K1 w");
    const destinosDama = destinos(movimientosLegales(dama), "d4");
    for (const casilla of ["d6", "a4", "f4", "d1", "c5", "b6", "e5", "f6", "c3", "b2", "a1", "e3", "f2"]) {
      expect(destinosDama).toContain(casilla);
    }
    expect(destinosDama.every((c) => indiceDeCasilla(c) !== null)).toBe(true);
  });

  it("rey mueve una casilla en cualquier dirección y no sale del tablero", () => {
    const centro = estadoDesde("imperial", "k5/6/3K2/6/6/1R4 w");
    expect(destinos(movimientosLegales(centro), "d4")).toEqual([
      "c3",
      "c4",
      "c5",
      "d3",
      "d5",
      "e3",
      "e4",
      "e5",
    ]);
    const esquina = estadoDesde("imperial", "5k/6/6/1R4/6/K5 w");
    expect(destinos(movimientosLegales(esquina), "a1")).toEqual(["a2", "b1", "b2"]);
  });

  it("no se captura al rey ni se genera movimiento contra él", () => {
    const mate = estadoDesde("imperial", "6/6/6/1K4/2N3/kn4 b");
    expect(movimientosLegales(mate)).toEqual([]);
    expect(contarPiezas(mate.tablero, "K", "blancas")).toBe(1);
    expect(contarPiezas(mate.tablero, "K", "negras")).toBe(1);
  });
});

describe("CA-06: promoción", () => {
  it("promoción blanca al avanzar: matriz por variante y contador a cero", () => {
    const esperadas: Record<VarianteId, readonly PiezaPromocion[]> = {
      imperial: ["Q", "R", "B", "N"],
      caballeria: ["Q", "R", "B", "N"],
      "los-alamos": ["Q", "R", "N"],
    };
    for (const id of VARIANTES_IDS) {
      const estado = estadoDesde(id, "2k3/P5/6/6/6/5K w", { mediosMovimientos: 50 });
      const legales = movimientosLegales(estado);
      const promociones = legales
        .filter((m) => m.desde === indice("a5") && m.hasta === indice("a6"))
        .map((m) => m.promocion)
        .sort();
      expect(promociones).toEqual([...esperadas[id]].sort());
      expect(promociones).toEqual([...VARIANTES[id].promociones].sort());
      expect(aplicarMovimiento(estado, movimiento("a5", "a6", null))).toEqual({
        ok: false,
        motivo: "promocion_invalida",
      });
      expect(
        aplicarMovimiento(estado, { desde: indice("a5"), hasta: indice("a6"), promocion: "K" as never }),
      ).toEqual({
        ok: false,
        motivo: "promocion_invalida",
      });
      expect(
        aplicarMovimiento(estado, { desde: indice("a5"), hasta: indice("a6"), promocion: "P" as never }),
      ).toEqual({
        ok: false,
        motivo: "promocion_invalida",
      });
      const aplicada = aplicarMovimiento(estado, movimiento("a5", "a6", "Q"));
      expect(aplicada.ok).toBe(true);
      if (aplicada.ok) {
        expect(aplicada.estado.tablero[indice("a6")]).toEqual({ tipo: "Q", bando: "blancas" });
        expect(aplicada.estado.mediosMovimientos).toBe(0);
        expect(aplicada.estado.historial.at(-1)).toEqual(movimiento("a5", "a6", "Q"));
      }
    }
  });

  it("los-alamos rechaza promocionar a alfil", () => {
    const estado = estadoDesde("los-alamos", "2k3/P5/6/6/6/5K w");
    expect(aplicarMovimiento(estado, movimiento("a5", "a6", "B"))).toEqual({
      ok: false,
      motivo: "promocion_invalida",
    });
    expect(movimientosLegales(estado).some((m) => m.promocion === "B")).toBe(false);
  });

  it("promoción blanca con captura, varias damas y contador reiniciado", () => {
    const estado = estadoDesde("imperial", "r2k2/1P4/6/6/6/5K w", { mediosMovimientos: 50 });
    const legales = movimientosLegales(estado);
    const captura = legales.filter((m) => m.desde === indice("b5") && m.hasta === indice("a6"));
    expect(captura.map((m) => m.promocion).sort()).toEqual(["B", "N", "Q", "R"]);
    const aplicada = aplicarMovimiento(estado, movimiento("b5", "a6", "Q"));
    expect(aplicada.ok).toBe(true);
    if (aplicada.ok) {
      expect(aplicada.estado.tablero[indice("a6")]).toEqual({ tipo: "Q", bando: "blancas" });
      expect(contarPiezas(aplicada.estado.tablero, "R", "negras")).toBe(0);
      expect(aplicada.estado.mediosMovimientos).toBe(0);
    }

    const conDama = estadoDesde("imperial", "2k3/P5/6/6/6/1Q3K w");
    const dosDamas = aplicarMovimiento(conDama, movimiento("a5", "a6", "Q"));
    expect(dosDamas.ok).toBe(true);
    if (dosDamas.ok) {
      expect(contarPiezas(dosDamas.estado.tablero, "Q", "blancas")).toBe(2);
    }
  });

  it("promoción negra al avanzar y al capturar", () => {
    const estado = estadoDesde("imperial", "5k/6/5K/6/1p4/2R3 b", { mediosMovimientos: 40 });
    const legales = movimientosLegales(estado);
    expect(
      legales
        .filter((m) => m.desde === indice("b2") && m.hasta === indice("b1"))
        .map((m) => m.promocion)
        .sort(),
    ).toEqual(["B", "N", "Q", "R"]);
    expect(
      legales
        .filter((m) => m.desde === indice("b2") && m.hasta === indice("c1"))
        .map((m) => m.promocion)
        .sort(),
    ).toEqual(["B", "N", "Q", "R"]);
    const aplicada = aplicarMovimiento(estado, movimiento("b2", "c1", "N"));
    expect(aplicada.ok).toBe(true);
    if (aplicada.ok) {
      expect(aplicada.estado.tablero[indice("c1")]).toEqual({ tipo: "N", bando: "negras" });
      expect(contarPiezas(aplicada.estado.tablero, "R", "blancas")).toBe(0);
      expect(aplicada.estado.mediosMovimientos).toBe(0);
    }
    const sinAlfil = estadoDesde("los-alamos", "5k/6/5K/6/1p4/2R3 b");
    expect(aplicarMovimiento(sinAlfil, movimiento("b2", "b1", "B"))).toEqual({
      ok: false,
      motivo: "promocion_invalida",
    });
  });

  it("la pieza promocionada puede dar jaque", () => {
    const estado = estadoDesde("imperial", "k5/2P3/6/6/6/5K w");
    const aplicada = aplicarMovimiento(estado, movimiento("c5", "c6", "Q"));
    expect(aplicada.ok).toBe(true);
    if (aplicada.ok) {
      expect(estaEnJaque(aplicada.estado)).toBe(true);
      expect(aplicada.estado.terminacion).toBeNull();
    }
  });

  it("rechaza promoción en una jugada que no promociona", () => {
    const estado = estadoDesde("imperial", "k5/6/3P2/6/6/4K1 w");
    expect(aplicarMovimiento(estado, movimiento("d4", "d5", "Q"))).toEqual({
      ok: false,
      motivo: "promocion_invalida",
    });
  });
});

describe("CA-07 y ataques FIDE 3.1.3", () => {
  it("casillasAtacadas y estaCasillaAtacada coinciden en posiciones representativas", () => {
    const posiciones = [
      "k5/r5/3K2/6/6/R5 w", // torre clavada
      "k5/2r3/3P2/6/6/4K1 w", // peón y torre
      "k5/2PPP1/2PNP1/2PPP1/6/4K1 w", // peones y caballo
      "k2r2/3P2/3R2/6/6/4K1 w", // deslizantes bloqueados
      "k5/6/3B2/6/2Q3/4K1 w", // alfil y dama
      "k5/6/3K2/6/6/1R4 w", // reyes y torre
      "6/6/2k3/6/2K3/R5 w", // reyes separados y torre
    ];
    for (const posicion of posiciones) {
      comprobarEquivalenciaAtaques(estadoDesde("imperial", posicion).tablero, posicion);
    }
  });

  it("casillasAtacadas y estaCasillaAtacada coinciden en partidas deterministas de las tres variantes", () => {
    for (const variante of VARIANTES_IDS) {
      for (const semilla of [1, 42]) {
        const rng = prng(semilla);
        let estado = crearEstadoInicial(variante);
        comprobarEquivalenciaAtaques(estado.tablero, `${variante} semilla ${semilla} ply 0`);
        for (let ply = 0; ply < 24 && estado.terminacion === null; ply += 1) {
          const legales = movimientosLegales(estado);
          const jugada = legales[Math.floor(rng() * legales.length)];
          if (jugada === undefined) throw new Error(`Sin jugada legal en ${variante}, semilla ${semilla}`);
          const resultado = aplicarMovimiento(estado, jugada);
          expect(resultado.ok, `${variante} semilla ${semilla} ply ${ply + 1}`).toBe(true);
          if (!resultado.ok) break;
          estado = resultado.estado;
          comprobarEquivalenciaAtaques(estado.tablero, `${variante} semilla ${semilla} ply ${ply + 1}`);
        }
      }
    }
  });

  it("pieza clavada ataca: fixture k5/r5/3K2/6/6/R5 w", () => {
    const estado = estadoDesde("imperial", "k5/r5/3K2/6/6/R5 w");
    const atacadas = casillasAtacadas(estado.tablero, "negras");
    for (const casilla of ["c5", "d5", "e5"]) {
      expect(atacadas).toContain(indice(casilla));
    }
    const legales = movimientosLegales(estado);
    expect(destinos(legales, "d4")).toEqual(["c3", "c4", "d3", "e3", "e4"]);
    for (const destino of ["c5", "d5", "e5"]) {
      expect(aplicarMovimiento(estado, movimiento("d4", destino))).toEqual({
        ok: false,
        motivo: "jugada_ilegal",
      });
    }
    expect(aplicarMovimiento(estado, movimiento("d4", "c4")).ok).toBe(true);
    expect(atacadas).toEqual([...new Set(atacadas)].sort((a, b) => a - b));
  });

  it("los reyes no pueden quedar adyacentes", () => {
    expect(parsearPosicion("6/6/6/6/2K3/2k3 w")).toBeNull();
    const estado = estadoDesde("imperial", "6/6/2k3/6/2K3/R5 w");
    expect(destinos(movimientosLegales(estado), "c2")).toEqual(["b1", "b2", "c1", "d1", "d2"]);
  });

  it("jaque descubierto y jaque doble", () => {
    const descubierto = estadoDesde("imperial", "4k1/6/6/4N1/6/4RK w");
    const aplicado = aplicarMovimiento(descubierto, movimiento("e3", "c4"));
    expect(aplicado.ok).toBe(true);
    if (aplicado.ok) {
      expect(aplicado.estado.turno).toBe("negras");
      expect(estaEnJaque(aplicado.estado)).toBe(true);
    }

    const doble = estadoDesde("imperial", "3k2/6/3N2/6/6/3R1K w");
    const dobleAplicado = aplicarMovimiento(doble, movimiento("d4", "b5"));
    expect(dobleAplicado.ok).toBe(true);
    if (dobleAplicado.ok) {
      expect(estaEnJaque(dobleAplicado.estado)).toBe(true);
      const tablero = dobleAplicado.estado.tablero;
      const sinTorre: Tablero = tablero.map((celda, i) => (i === indice("d1") ? null : celda));
      const sinCaballo: Tablero = tablero.map((celda, i) => (i === indice("b5") ? null : celda));
      expect(casillasAtacadas(sinTorre, "blancas")).toContain(indice("d6"));
      expect(casillasAtacadas(sinCaballo, "blancas")).toContain(indice("d6"));
    }
  });

  it("se puede bloquear el jaque o capturar al atacante", () => {
    const bloqueo = estadoDesde("imperial", "4k1/5r/6/6/6/K3R1 b");
    const legalesBloqueo = movimientosLegales(bloqueo);
    expect(legalesBloqueo).toContainEqual(movimiento("f5", "e5"));
    const aplicadoBloqueo = aplicarMovimiento(bloqueo, movimiento("f5", "e5"));
    expect(aplicadoBloqueo.ok).toBe(true);
    if (aplicadoBloqueo.ok) {
      expect(casillasAtacadas(aplicadoBloqueo.estado.tablero, "blancas")).not.toContain(indice("e6"));
    }

    const captura = estadoDesde("imperial", "4k1/6/6/6/2n3/1K2R1 b");
    const legalesCaptura = movimientosLegales(captura);
    expect(legalesCaptura).toContainEqual(movimiento("c2", "e1"));
    const aplicadoCaptura = aplicarMovimiento(captura, movimiento("c2", "e1"));
    expect(aplicadoCaptura.ok).toBe(true);
    if (aplicadoCaptura.ok) {
      expect(contarPiezas(aplicadoCaptura.estado.tablero, "R", "blancas")).toBe(0);
      expect(casillasAtacadas(aplicadoCaptura.estado.tablero, "blancas")).not.toContain(indice("e6"));
    }
  });

  it("el rey captura una pieza no defendida pero no una defendida", () => {
    const libre = estadoDesde("imperial", "k5/6/3Kp1/6/6/6 w");
    expect(destinos(movimientosLegales(libre), "d4")).toContain("e4");
    const captura = aplicarMovimiento(libre, movimiento("d4", "e4"));
    expect(captura.ok).toBe(true);
    if (captura.ok) {
      expect(captura.estado.tablero[indice("e4")]).toEqual({ tipo: "K", bando: "blancas" });
      expect(contarPiezas(captura.estado.tablero, "P", "negras")).toBe(0);
    }

    const defendida = estadoDesde("imperial", "k3r1/6/3Kp1/6/6/6 w");
    expect(destinos(movimientosLegales(defendida), "d4")).not.toContain("e4");
    expect(aplicarMovimiento(defendida, movimiento("d4", "e4"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
  });
});

describe("CA-08: jaque mate y ahogado", () => {
  it("fixtures de jaque mate con derrota del bando negro", () => {
    for (const posicion of ["6/6/6/1K4/2N3/kn4 b", "6/6/6/2N3/2N3/k1K3 b"]) {
      const estado = estadoDesde("imperial", posicion);
      expect(estado.terminacion).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
      expect(estaEnJaque(estado)).toBe(true);
      expect(esJaqueMate(estado)).toBe(true);
      expect(esAhogado(estado)).toBe(false);
      expect(movimientosLegales(estado)).toEqual([]);
      expect(contarPiezas(estado.tablero, "K")).toBe(2);
    }
  });

  it("posición sin jaque y sin jugada legal es ahogado con tablas", () => {
    const estado = estadoDesde("imperial", "6/6/1N4/6/2K3/k5 b");
    expect(estado.terminacion).toEqual({ resultado: "tablas", motivo: "ahogado" });
    expect(estaEnJaque(estado)).toBe(false);
    expect(esAhogado(estado)).toBe(true);
    expect(esJaqueMate(estado)).toBe(false);
    expect(movimientosLegales(estado)).toEqual([]);
  });

  it("esJaqueMate y evaluarTerminacion evalúan el tablero sin depender de estado.terminacion", () => {
    const mate = estadoDesde("imperial", "6/6/6/1K4/2N3/kn4 b");
    const sinTerminacion = { ...mate, terminacion: null };
    expect(esJaqueMate(sinTerminacion)).toBe(true);
    expect(evaluarTerminacion(sinTerminacion)).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
    const conOtroMotivo = { ...mate, terminacion: { resultado: "tablas", motivo: "abandono" } as const };
    expect(evaluarTerminacion(conOtroMotivo)).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
  });
});

describe("CA-09: triple repetición", () => {
  it("la secuencia legal de caballos repite tres veces en cada variante", () => {
    const ciclo: readonly (readonly [string, string])[] = [
      ["b1", "a3"],
      ["b6", "a4"],
      ["a3", "b1"],
      ["a4", "b6"],
    ];
    for (const id of VARIANTES_IDS) {
      let estado = crearEstadoInicial(id);
      const claveInicial = clavePosicion(estado.tablero, estado.turno);
      expect(estado.apariciones[claveInicial]).toBe(1);
      for (let ronda = 0; ronda < 2; ronda += 1) {
        for (const [desde, hasta] of ciclo) {
          const aplicada = aplicarMovimiento(estado, movimiento(desde, hasta));
          expect(aplicada.ok).toBe(true);
          if (!aplicada.ok) continue;
          estado = aplicada.estado;
        }
      }
      expect(estado.historial).toHaveLength(8);
      expect(estado.mediosMovimientos).toBe(8);
      expect(estado.apariciones[claveInicial]).toBe(3);
      expect(estado.terminacion).toEqual({ resultado: "tablas", motivo: "triple_repeticion" });
      expect(movimientosLegales(estado)).toEqual([]);
    }
  });

  it("la clave no incluye el contador de medios movimientos", () => {
    const a = estadoDesde("imperial", "5k/6/6/6/6/R4K w", { mediosMovimientos: 0 });
    const b = estadoDesde("imperial", "5k/6/6/6/6/R4K w", { mediosMovimientos: 57 });
    expect(clavePosicion(a.tablero, a.turno)).toBe(clavePosicion(b.tablero, b.turno));
    expect(clavePosicion(a.tablero, "blancas")).toBe(serializarPosicion(a.tablero, "blancas"));
  });
});

describe("CA-10: contador de 100 medios movimientos", () => {
  const posicionTorre = "5k/6/6/6/6/R4K w";

  it("con 98 no termina y con 99 llega a 100 y termina en tablas", () => {
    const en98 = estadoDesde("imperial", posicionTorre, { mediosMovimientos: 98 });
    const a99 = aplicarMovimiento(en98, movimiento("a1", "a2"));
    expect(a99.ok).toBe(true);
    if (a99.ok) {
      expect(a99.estado.mediosMovimientos).toBe(99);
      expect(a99.estado.terminacion).toBeNull();
      const a100 = aplicarMovimiento(a99.estado, movimiento("f6", "e6"));
      expect(a100.ok).toBe(true);
      if (a100.ok) {
        expect(a100.estado.mediosMovimientos).toBe(100);
        expect(a100.estado.terminacion).toEqual({
          resultado: "tablas",
          motivo: "cien_medios_movimientos",
        });
      }
    }
    const en99 = estadoDesde("imperial", posicionTorre, { mediosMovimientos: 99 });
    const directo = aplicarMovimiento(en99, movimiento("a1", "a2"));
    expect(directo.ok).toBe(true);
    if (directo.ok) {
      expect(directo.estado.mediosMovimientos).toBe(100);
      expect(directo.estado.terminacion).toEqual({
        resultado: "tablas",
        motivo: "cien_medios_movimientos",
      });
    }
    const en100 = estadoDesde("imperial", posicionTorre, { mediosMovimientos: 100 });
    expect(en100.terminacion).toEqual({ resultado: "tablas", motivo: "cien_medios_movimientos" });
    expect(movimientosLegales(en100)).toEqual([]);
  });

  it("captura, peón y promoción reinician el contador", () => {
    const captura = estadoDesde("imperial", "5k/6/6/r5/6/R4K w", { mediosMovimientos: 50 });
    const trasCaptura = aplicarMovimiento(captura, movimiento("a1", "a3"));
    expect(trasCaptura.ok).toBe(true);
    if (trasCaptura.ok) expect(trasCaptura.estado.mediosMovimientos).toBe(0);

    const peon = estadoDesde("imperial", "5k/6/6/6/4P1/5K w", { mediosMovimientos: 50 });
    const trasPeon = aplicarMovimiento(peon, movimiento("e2", "e3"));
    expect(trasPeon.ok).toBe(true);
    if (trasPeon.ok) expect(trasPeon.estado.mediosMovimientos).toBe(0);

    const promocion = estadoDesde("imperial", "2k3/P5/6/6/6/5K w", { mediosMovimientos: 50 });
    const trasPromocion = aplicarMovimiento(promocion, movimiento("a5", "a6", "Q"));
    expect(trasPromocion.ok).toBe(true);
    if (trasPromocion.ok) expect(trasPromocion.estado.mediosMovimientos).toBe(0);
  });

  it("una jugada inválida no incrementa el contador ni altera el estado", () => {
    const estado = estadoDesde("imperial", posicionTorre, { mediosMovimientos: 50 });
    const antes = JSON.stringify(estado);
    const rechazo = aplicarMovimiento(estado, movimiento("a1", "b2"));
    expect(rechazo).toEqual({ ok: false, motivo: "jugada_ilegal" });
    expect(JSON.stringify(estado)).toBe(antes);
  });

  it("el jaque mate en el medio movimiento 100 prevalece", () => {
    const estado = estadoDesde("imperial", "k5/2K3/2N3/6/6/1R4 w", { mediosMovimientos: 99 });
    const aplicada = aplicarMovimiento(estado, movimiento("b1", "b6"));
    expect(aplicada.ok).toBe(true);
    if (aplicada.ok) {
      expect(aplicada.estado.mediosMovimientos).toBe(100);
      expect(aplicada.estado.terminacion).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
    }
  });
});

describe("CA-11: posición muerta", () => {
  it("declara muertas las combinaciones demostradas y su alcance está congelado", () => {
    const muertas = [
      "5k/6/6/6/6/K5 w",
      "5k/6/6/6/6/K1B3 w",
      "5k/6/6/6/6/K1N3 w",
      "5k/6/6/4b1/6/K1B3 w",
      "5k/6/6/4B1/6/K1B3 w",
    ];
    for (const posicion of muertas) {
      const estado = estadoDesde("imperial", posicion);
      expect(esPosicionMuerta(estado.tablero), posicion).toBe(true);
      expect(estado.terminacion, posicion).toEqual({ resultado: "tablas", motivo: "posicion_muerta" });
    }
    expect(Object.isFrozen(ALCANCE_POSICION_MUERTA)).toBe(true);
    expect(Object.isFrozen(ALCANCE_POSICION_MUERTA.combinaciones)).toBe(true);
    expect(ALCANCE_POSICION_MUERTA.descripcion.length).toBeGreaterThan(20);
    expect(ALCANCE_POSICION_MUERTA.combinaciones).toHaveLength(5);
  });

  it("no declara muertas otras combinaciones ni posiciones con peones", () => {
    const noMuertas = [
      "5k/6/4b1/6/6/K1B3 w", // K+B vs K+B distinto color
      "5k/6/4B1/6/6/K1B3 w", // K+B+B vs K distinto color
      "6/6/6/1K4/2N3/kn4 b", // K+N vs K+N (fixture de mate)
      "5k/6/6/6/6/K1N1N1 w", // K+N+N vs K
      "5k/6/6/6/6/K5 w", // K vs K pero con peón añadido abajo
      "5k/6/6/6/6/KR4 w", // K+R vs K
      "5k/6/6/6/6/KQ4 w", // K+Q vs K
    ];
    for (const posicion of noMuertas.slice(0, 4)) {
      const estado = estadoDesde("imperial", posicion);
      expect(esPosicionMuerta(estado.tablero), posicion).toBe(false);
    }
    expect(esPosicionMuerta(estadoDesde("imperial", "5k/6/6/6/6/KR4 w").tablero)).toBe(false);
    expect(esPosicionMuerta(estadoDesde("imperial", "5k/6/6/6/6/KQ4 w").tablero)).toBe(false);
    expect(esPosicionMuerta(estadoDesde("imperial", "5k/6/6/6/4P1/5K w").tablero)).toBe(false);
    expect(esPosicionMuerta(estadoDesde("imperial", "5k/6/6/6/P5/K1B3 w").tablero)).toBe(false);
  });

  it("el conjunto es cerrado bajo capturas posteriores", () => {
    const dosAlfiles = estadoDesde("imperial", "5k/6/6/4B1/6/K1B3 w").tablero;
    const unAlfil = dosAlfiles.map((celda, i) => (i === indice("e3") ? null : celda));
    expect(esPosicionMuerta(unAlfil)).toBe(true);
    const soloReyes = unAlfil.map((celda, i) => (i === indice("c1") ? null : celda));
    expect(esPosicionMuerta(soloReyes)).toBe(true);

    const alfilesIguales = estadoDesde("imperial", "5k/6/6/4b1/6/K1B3 w").tablero;
    const sinAlfilNegro = alfilesIguales.map((celda, i) => (i === indice("e3") ? null : celda));
    expect(esPosicionMuerta(sinAlfilNegro)).toBe(true);
  });
});

describe("CA-12: precedencia y motivos de terminación", () => {
  it("precedencia aislada en evaluarTerminacion", () => {
    const mate = estadoDesde("imperial", "6/6/6/1K4/2N3/kn4 b", { mediosMovimientos: 100 });
    expect(evaluarTerminacion(mate)).toEqual({ resultado: "blancas", motivo: "jaque_mate" });

    const ahogado = estadoDesde("imperial", "6/6/1N4/6/2K3/k5 b", { mediosMovimientos: 100 });
    expect(evaluarTerminacion(ahogado)).toEqual({ resultado: "tablas", motivo: "ahogado" });

    const muerta = estadoDesde("imperial", "5k/6/6/6/6/K5 w", { mediosMovimientos: 100 });
    expect(evaluarTerminacion(muerta)).toEqual({ resultado: "tablas", motivo: "posicion_muerta" });

    const tableroRepeticion = estadoDesde("imperial", "5k/6/6/6/6/R4K w").tablero;
    const clave = clavePosicion(tableroRepeticion, "blancas");
    const repeticion = estadoDesde("imperial", "5k/6/6/6/6/R4K w", {
      mediosMovimientos: 100,
      apariciones: { [clave]: 3 },
    });
    expect(evaluarTerminacion(repeticion)).toEqual({ resultado: "tablas", motivo: "triple_repeticion" });
  });

  it("todos los motivos pertenecen a la enumeración normativa", () => {
    const motivosVistos: string[] = [];
    const terminar = (terminacion: Terminacion | null): void => {
      if (terminacion !== null) motivosVistos.push(terminacion.motivo);
    };
    terminar(estadoDesde("imperial", "6/6/6/1K4/2N3/kn4 b").terminacion);
    terminar(estadoDesde("imperial", "6/6/1N4/6/2K3/k5 b").terminacion);
    terminar(estadoDesde("imperial", "5k/6/6/6/6/K5 w").terminacion);
    terminar(estadoDesde("imperial", "5k/6/6/6/6/R4K w", { mediosMovimientos: 100 }).terminacion);
    const inicial = crearEstadoInicial("imperial");
    const abandonado = abandonar(inicial, "blancas");
    if (abandonado.ok) terminar(abandonado.estado.terminacion);
    const clave = clavePosicion(inicial.tablero, inicial.turno);
    terminar(
      estadoDesde("imperial", `${serializarTablero(inicial.tablero)} w`, {
        apariciones: { [clave]: 3 },
      }).terminacion,
    );
    expect(new Set(motivosVistos)).toEqual(new Set(MOTIVOS));
    for (const motivo of motivosVistos) expect(MOTIVOS).toContain(motivo);
  });
});

describe("CA-13 y CA-14: inmutabilidad terminal y abandono", () => {
  function esTerminal(estado: EstadoPartida): void {
    const antes = JSON.stringify(estado);
    expect(movimientosLegales(estado)).toEqual([]);
    expect(aplicarMovimiento(estado, movimiento("a1", "a2"))).toEqual({
      ok: false,
      motivo: "partida_terminada",
    });
    expect(abandonar(estado, "blancas")).toEqual({ ok: false, motivo: "partida_terminada" });
    expect(abandonar(estado, "negras")).toEqual({ ok: false, motivo: "partida_terminada" });
    expect(JSON.stringify(estado)).toBe(antes);
  }

  it("abandono de cualquiera de los dos bandos en curso", () => {
    const inicial = crearEstadoInicial("imperial");
    const antes = JSON.stringify(inicial);
    const abandonanBlancas = abandonar(inicial, "blancas");
    expect(abandonanBlancas.ok).toBe(true);
    if (abandonanBlancas.ok) {
      expect(abandonanBlancas.estado.terminacion).toEqual({ resultado: "negras", motivo: "abandono" });
      expect(abandonanBlancas.estado.variante).toBe(inicial.variante);
      expect(abandonanBlancas.estado.turno).toBe(inicial.turno);
      expect(abandonanBlancas.estado.historial).toEqual(inicial.historial);
    }
    expect(JSON.stringify(inicial)).toBe(antes);
    const abandonanNegras = abandonar(inicial, "negras");
    expect(abandonanNegras.ok).toBe(true);
    if (abandonanNegras.ok) {
      expect(abandonanNegras.estado.terminacion).toEqual({ resultado: "blancas", motivo: "abandono" });
    }
    expect(abandonar(inicial, "otro" as never)).toEqual({ ok: false, motivo: "entrada_invalida" });
  });

  it("tras cualquier terminación no se aceptan jugadas ni abandono", () => {
    const mate = estadoDesde("imperial", "6/6/6/1K4/2N3/kn4 b");
    const ahogado = estadoDesde("imperial", "6/6/1N4/6/2K3/k5 b");
    const muerta = estadoDesde("imperial", "5k/6/6/6/6/K5 w");
    const cien = estadoDesde("imperial", "5k/6/6/6/6/R4K w", { mediosMovimientos: 100 });

    let repeticion = crearEstadoInicial("imperial");
    for (let ronda = 0; ronda < 2; ronda += 1) {
      for (const [desde, hasta] of [
        ["b1", "a3"],
        ["b6", "a4"],
        ["a3", "b1"],
        ["a4", "b6"],
      ] as const) {
        const aplicada = aplicarMovimiento(repeticion, movimiento(desde, hasta));
        if (!aplicada.ok) throw new Error("secuencia de repetición ilegal");
        repeticion = aplicada.estado;
      }
    }
    const abandonado = abandonar(crearEstadoInicial("imperial"), "blancas");
    if (!abandonado.ok) throw new Error("abandono debía aceptarse");
    for (const terminal of [mate, ahogado, muerta, cien, repeticion, abandonado.estado]) {
      expect(terminal.terminacion).not.toBeNull();
      esTerminal(terminal);
    }
  });
});

describe("CA-15 y validación externa", () => {
  it("la variante permanece fija durante la partida y se conserva al serializar", () => {
    for (const id of VARIANTES_IDS) {
      let estado = crearEstadoInicial(id);
      const primero = movimientosLegales(estado)[0];
      expect(primero).toBeDefined();
      if (primero === undefined) continue;
      const aplicada = aplicarMovimiento(estado, primero);
      expect(aplicada.ok).toBe(true);
      if (!aplicada.ok) continue;
      estado = aplicada.estado;
      expect(estado.variante).toBe(id);
      const clon = JSON.parse(JSON.stringify(estado)) as unknown;
      const validado = validarEstadoExterno(clon);
      expect(validado).not.toBeNull();
      expect(validado?.variante).toBe(id);
      expect(validado?.historial).toEqual(estado.historial);
      expect(validado?.tablero).toEqual(estado.tablero);
      expect(validado?.turno).toBe(estado.turno);
      expect(validado?.mediosMovimientos).toBe(estado.mediosMovimientos);
      expect(validado?.apariciones).toEqual(estado.apariciones);
      expect(validado?.terminacion).toEqual(estado.terminacion);
      expect(validarEstadoExterno({ ...(clon as object), variante: "desconocida" })).toBeNull();
      expect(
        validarEstadoExterno({
          ...(clon as object),
          variante: id === "imperial" ? "caballeria" : "imperial",
        }),
      ).toBeNull();
    }
    expect(crearEstadoDesdePosicion("desconocida" as never, "5k/6/6/6/6/K5 w")).toBeNull();
    expect(crearEstadoDesdePosicion("los-alamos", "5k/6/6/6/6/K1B3 w")).toBeNull();
    expect(crearEstadoDesdePosicion("imperial", "5k/6/6/6/6/K1B3 w")).not.toBeNull();
  });

  it("validarEstadoExterno reconstruye un historial con captura y promoción", () => {
    const secuencia: readonly Movimiento[] = [
      movimiento("b2", "b3"),
      movimiento("a5", "a4"),
      movimiento("b3", "b4"),
      movimiento("a4", "a3"),
      movimiento("b4", "c5"),
      movimiento("b6", "c4"),
      movimiento("c5", "d6", "Q"),
    ];
    let estado = crearEstadoInicial("imperial");
    for (const jugada of secuencia) {
      const aplicada = aplicarMovimiento(estado, jugada);
      expect(aplicada.ok).toBe(true);
      if (!aplicada.ok) return;
      estado = aplicada.estado;
    }
    expect(estado.historial).toHaveLength(secuencia.length);
    expect(estado.tablero[indice("d6")]).toEqual({ tipo: "Q", bando: "blancas" });
    const clon = JSON.parse(JSON.stringify(estado)) as unknown;
    const validado = validarEstadoExterno(clon);
    expect(validado).not.toBeNull();
    expect(validado?.tablero).toEqual(estado.tablero);
    expect(validado?.turno).toBe(estado.turno);
    expect(validado?.mediosMovimientos).toBe(estado.mediosMovimientos);
    expect(validado?.apariciones).toEqual(estado.apariciones);
    expect(validado?.historial).toEqual(estado.historial);
    expect(validado?.terminacion).toEqual(estado.terminacion);
  });

  it("crearEstadoDesdePosicion no produce instantáneas validables externamente", () => {
    const estado = estadoDesde("imperial", "5k/6/6/6/6/K5 w");
    expect(estado.terminacion).toEqual({ resultado: "tablas", motivo: "posicion_muerta" });
    expect(estado.historial).toEqual([]);
    expect(validarEstadoExterno(JSON.parse(JSON.stringify(estado)))).toBeNull();
  });

  it("acepta etapas terminales por abandono solo si la reconstrucción no es terminal", () => {
    const inicial = crearEstadoInicial("imperial");
    const clonInicial = JSON.parse(JSON.stringify(inicial)) as Record<string, unknown>;
    const abandonado = validarEstadoExterno({
      ...clonInicial,
      terminacion: { resultado: "negras", motivo: "abandono" },
    });
    expect(abandonado?.terminacion).toEqual({ resultado: "negras", motivo: "abandono" });
    expect(
      validarEstadoExterno({
        ...clonInicial,
        terminacion: { resultado: "tablas", motivo: "abandono" },
      }),
    ).toBeNull();
    expect(
      validarEstadoExterno({
        ...clonInicial,
        terminacion: { resultado: "negras", motivo: "cien_medios_movimientos" },
      }),
    ).toBeNull();

    let repeticion = inicial;
    for (let ronda = 0; ronda < 2; ronda += 1) {
      for (const [desde, hasta] of [
        ["b1", "a3"],
        ["b6", "a4"],
        ["a3", "b1"],
        ["a4", "b6"],
      ] as const) {
        const aplicada = aplicarMovimiento(repeticion, movimiento(desde, hasta));
        if (!aplicada.ok) throw new Error("secuencia ilegal");
        repeticion = aplicada.estado;
      }
    }
    const clonRepeticion = JSON.parse(JSON.stringify(repeticion)) as Record<string, unknown>;
    expect(validarEstadoExterno(clonRepeticion)).not.toBeNull();
    expect(
      validarEstadoExterno({
        ...clonRepeticion,
        terminacion: { resultado: "negras", motivo: "abandono" },
      }),
    ).toBeNull();
    expect(
      validarEstadoExterno({
        ...clonRepeticion,
        terminacion: { resultado: "tablas", motivo: "triple_repeticion" },
      }),
    ).not.toBeNull();
  });

  it("rechaza formas y coherencias inválidas sin mutar la entrada", () => {
    let estado = crearEstadoInicial("imperial");
    const primero = movimientosLegales(estado)[0];
    if (primero === undefined) throw new Error("sin jugada inicial");
    const aplicada = aplicarMovimiento(estado, primero);
    if (!aplicada.ok) throw new Error("jugada inicial ilegal");
    estado = aplicada.estado;
    const valido = JSON.parse(JSON.stringify(estado)) as Record<string, unknown>;
    const clave = clavePosicion(estado.tablero, estado.turno);

    const corruptos: unknown[] = [
      null,
      [],
      "texto",
      { ...valido, variante: "desconocida" },
      { ...valido, tablero: (valido.tablero as unknown[]).slice(0, 35) },
      { ...valido, tablero: [null, ...(valido.tablero as unknown[]).slice(1)] },
      { ...valido, turno: "rojo" },
      { ...valido, mediosMovimientos: -1 },
      { ...valido, mediosMovimientos: 1.5 },
      { ...valido, mediosMovimientos: "0" },
      { ...valido, apariciones: {} },
      { ...valido, apariciones: { [clave]: 0 } },
      { ...valido, apariciones: { [clave]: 2 } },
      { ...valido, apariciones: { [clave]: 1, "no-es-posicion": 1 } },
      { ...valido, historial: [{ desde: 0, hasta: 36, promocion: null }] },
      { ...valido, historial: [{ desde: 0, hasta: 1 }] },
      { ...valido, historial: [{ desde: 0, hasta: 1, promocion: "K" }] },
      { ...valido, historial: [primero, primero] },
      { ...valido, terminacion: { resultado: "tablas", motivo: "inventado" } },
      { ...valido, terminacion: { resultado: "tablas", motivo: "jaque_mate" } },
    ];
    const antes = JSON.stringify(valido);
    for (const corrupto of corruptos) {
      expect(validarEstadoExterno(corrupto)).toBeNull();
    }
    expect(JSON.stringify(valido)).toBe(antes);
  });
});

describe("serialización, parseo y validación de posición", () => {
  it("índices y casillas recorren el tablero y rechazan límites", () => {
    for (let i = 0; i < 36; i += 1) {
      const casilla = casillaDeIndice(i);
      expect(casilla).not.toBeNull();
      if (casilla !== null) expect(indiceDeCasilla(casilla)).toBe(i);
    }
    expect(indiceDeCasilla("a1")).toBe(0);
    expect(indiceDeCasilla("f6")).toBe(35);
    for (const invalida of ["g1", "a7", "a0", "", "A1", "a", "a11", "1a"]) {
      expect(indiceDeCasilla(invalida)).toBeNull();
    }
    for (const invalido of [-1, 36, 1.5, Number.NaN]) {
      expect(casillaDeIndice(invalido)).toBeNull();
    }
  });

  it("serializa, parsea y valida posiciones", () => {
    const inicial = crearEstadoInicial("imperial");
    expect(serializarPosicion(inicial.tablero, "blancas")).toBe("rnbqkr/pppppp/6/6/PPPPPP/RNBQKR w");
    expect(serializarPosicion(inicial.tablero, "negras")).toBe("rnbqkr/pppppp/6/6/PPPPPP/RNBQKR b");
    const sinSufijo = parsearPosicion("rnbqkr/pppppp/6/6/PPPPPP/RNBQKR");
    expect(sinSufijo?.turno).toBe("blancas");
    expect(serializarTablero(sinSufijo?.tablero ?? [])).toBe("rnbqkr/pppppp/6/6/PPPPPP/RNBQKR");
    const conSufijo = parsearPosicion("k4R/6/6/6/6/4K1 b");
    expect(conSufijo).not.toBeNull();
    expect(conSufijo?.turno).toBe("negras");
    expect(parsearPosicion("k4R/6/6/6/6/4K1 w")).toBeNull();
    expect(parsearPosicion("5k/6/6/6/6/K5")).not.toBeNull();
    expect(parsearPosicion("5k/6/6/6/6/K5 w extra")).toBeNull();
    expect(parsearPosicion("5k/6/6/6/6/K5 x")).toBeNull();
    for (const invalida of [
      "5k/6/6/6/6",
      "5k/6/6/6/6/K5/6",
      "5k/6/6/6/6/K4",
      "5k/6/6/6/6/K7",
      "5k/6/6/6/6/KZ4",
      "6/6/6/6/6/K5",
      "5k/6/6/6/6/KK4",
      "5k/6/6/6/6/KP4",
      "P4k/6/6/6/6/K5",
      "p4k/6/6/6/6/K5",
    ]) {
      expect(parsearPosicion(invalida), invalida).toBeNull();
    }
    expect(parsearPosicion("5k/6/6/6/6/K5 w")?.turno).toBe("blancas");
  });

  it("crearEstadoDesdePosicion valida variante, piezas y opciones", () => {
    expect(crearEstadoDesdePosicion("desconocida" as never, "5k/6/6/6/6/K5 w")).toBeNull();
    expect(crearEstadoDesdePosicion("imperial", "invalida")).toBeNull();
    expect(crearEstadoDesdePosicion("los-alamos", "5k/6/6/6/6/K1B3 w")).toBeNull();
    const base = "5k/6/6/6/6/R4K w";
    for (const opciones of [
      { mediosMovimientos: -1 },
      { mediosMovimientos: 1.5 },
      { mediosMovimientos: Number.NaN },
      { apariciones: {} },
      { apariciones: { "no-es-posicion": 1 } },
      { apariciones: { [clavePosicion(estadoDesde("imperial", base).tablero, "blancas")]: 0 } },
    ]) {
      expect(crearEstadoDesdePosicion("imperial", base, opciones)).toBeNull();
    }
    const tablero = estadoDesde("imperial", base).tablero;
    const clave = clavePosicion(tablero, "blancas");
    expect(
      crearEstadoDesdePosicion("imperial", base, { apariciones: { [clave]: 1, otro: 1 } as never }),
    ).toBeNull();
    const sinClaveActual = crearEstadoDesdePosicion("imperial", base, {
      apariciones: { [clavePosicion(tablero, "negras")]: 1 },
    });
    expect(sinClaveActual).toBeNull();
    const repetida = crearEstadoDesdePosicion("imperial", base, {
      mediosMovimientos: 0,
      apariciones: { [clave]: 3 },
    });
    expect(repetida?.terminacion).toEqual({ resultado: "tablas", motivo: "triple_repeticion" });
    expect(repetida?.apariciones[clave]).toBe(3);
    const parseada = parsearPosicion(base);
    expect(parseada).not.toBeNull();
    if (parseada !== null) {
      const desdeObjeto = crearEstadoDesdePosicion("imperial", parseada, { mediosMovimientos: 12 });
      expect(desdeObjeto?.mediosMovimientos).toBe(12);
      expect(desdeObjeto?.turno).toBe("blancas");
    }
  });
});

describe("hallazgo 8.1: forma de tablero sin huecos dispersos", () => {
  it("rechaza tableros dispersos en las validaciones públicas", () => {
    const inicial = crearEstadoInicial("imperial");
    const disperso = tableroConHueco(inicial.tablero, indice("a1"));
    expect(crearEstadoDesdePosicion("imperial", { tablero: disperso, turno: "blancas" })).toBeNull();
    const serializado = JSON.parse(JSON.stringify(inicial)) as Record<string, unknown>;
    expect(validarEstadoExterno({ ...serializado, tablero: disperso })).toBeNull();

    const muerta = estadoDesde("imperial", "5k/6/6/6/6/K5 w");
    expect(esPosicionMuerta(muerta.tablero)).toBe(true);
    expect(esPosicionMuerta(tableroConHueco(muerta.tablero, indice("b1")))).toBe(false);

    const todoHuecos: Celda[] = new Array<Celda>(36);
    expect(crearEstadoDesdePosicion("imperial", { tablero: todoHuecos, turno: "blancas" })).toBeNull();
    expect(esPosicionMuerta(todoHuecos)).toBe(false);
  });
});

describe("transiciones rechazadas y motivos", () => {
  it("entrada_invalida para formas incorrectas", () => {
    const estado = crearEstadoInicial("imperial");
    const malos = [
      null,
      {},
      { desde: -1, hasta: 0, promocion: null },
      { desde: 0, hasta: 36, promocion: null },
      { desde: 0.5, hasta: 1, promocion: null },
      { desde: 0, hasta: 1 },
      { desde: 0, hasta: 1, promocion: 3 },
    ];
    for (const malo of malos) {
      expect(aplicarMovimiento(estado, malo as never)).toEqual({
        ok: false,
        motivo: "entrada_invalida",
      });
    }
    expect(aplicarMovimiento(null as never, movimiento("a1", "a2"))).toEqual({
      ok: false,
      motivo: "entrada_invalida",
    });
  });

  it("jugada_ilegal por origen vacío, pieza rival, geometría o jaque propio", () => {
    const estado = crearEstadoInicial("imperial");
    expect(aplicarMovimiento(estado, movimiento("a3", "a4"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
    expect(aplicarMovimiento(estado, movimiento("a5", "a4"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
    expect(aplicarMovimiento(estado, movimiento("a2", "a4"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
    expect(aplicarMovimiento(estado, movimiento("a2", "b3"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
    const clavado = estadoDesde("imperial", "k5/r5/3K2/6/6/R5 w");
    expect(aplicarMovimiento(clavado, movimiento("d4", "d5"))).toEqual({
      ok: false,
      motivo: "jugada_ilegal",
    });
  });
});

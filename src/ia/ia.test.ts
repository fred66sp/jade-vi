/**
 * Pruebas de la IA rival de Jade VI (docs/ia.md, CA-20): legalidad con el
 * motor, táctica, promociones, terminales, presupuestos, cancelación,
 * determinismo, inmutabilidad, simetría de evaluación y diferencias entre
 * niveles. Sin navegador, red, reloj real ni azar global.
 */
import { describe, expect, it } from "vitest";
import {
  abandonar,
  aplicarMovimiento,
  type Celda,
  crearEstadoDesdePosicion,
  crearEstadoInicial,
  type EstadoPartida,
  estaEnJaque,
  indiceDeCasilla,
  type Movimiento,
  mismoMovimiento,
  movimientosLegales,
  type PiezaPromocion,
  type Tablero,
  VARIANTES,
  type VarianteId,
} from "../motor/index.ts";
import {
  azarConSemilla,
  buscarMovimiento,
  elegirMovimiento,
  esNivelIa,
  evaluar,
  NIVELES_IA,
  type NivelIa,
  PERFILES,
  perfilDe,
  type ResultadoBusqueda,
  type SenalCancelacion,
} from "./index.ts";

const VARIANTES_IDS: readonly VarianteId[] = ["imperial", "caballeria", "los-alamos"];

const MATE_EN_UNO = "k5/2K3/6/6/6/1Q4 w";
const DEFENSA_MATE = "K5/2k3/6/6/6/Rq4 w";
const CAPTURA_LIBRE = "5k/q5/6/6/6/R4K w";
const PROMOCION_RECTA = "k5/4P1/6/6/6/K5 w";
const PROMOCION_INFERIOR_MATE = "6/1PQ3/k1K3/6/6/6 w";
const EN_JAQUE = "k5/6/6/6/6/Kr4 w";
const AHOGADO = "6/6/1N4/6/2K3/k5 b";
const MATE_TERMINAL = "6/6/6/1K4/2N3/kn4 b";
const POSICION_MUERTA = "k5/6/6/6/6/K5 w";
const CIEN_MEDIOS = "5k/6/6/6/6/R4K w";

const siempre =
  (valor: number): (() => number) =>
  () =>
    valor;

function azarSecuencia(valores: readonly number[]): () => number {
  let indice = 0;
  return () => {
    const valor = valores[Math.min(indice, valores.length - 1)] ?? 1;
    indice += 1;
    return valor;
  };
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

function casilla(nombre: string): number {
  const indice = indiceDeCasilla(nombre);
  if (indice === null) throw new Error(`casilla inválida: ${nombre}`);
  return indice;
}

function movimiento(desde: string, hasta: string, promocion: PiezaPromocion | null = null): Movimiento {
  return { desde: casilla(desde), hasta: casilla(hasta), promocion };
}

function comprobarJugadaLegal(estado: EstadoPartida, movimientoElegido: Movimiento | null): EstadoPartida {
  expect(movimientoElegido).not.toBeNull();
  if (movimientoElegido === null) throw new Error("jugada nula");
  const legales = movimientosLegales(estado);
  expect(legales.some((legal) => mismoMovimiento(legal, movimientoElegido))).toBe(true);
  const antes = JSON.stringify(estado);
  const aplicado = aplicarMovimiento(estado, movimientoElegido);
  expect(aplicado.ok).toBe(true);
  if (!aplicado.ok) throw new Error(`jugada ilegal: ${aplicado.motivo}`);
  expect(JSON.stringify(estado)).toBe(antes);
  return aplicado.estado;
}

/** ¿El bando a mover tiene un jaque mate inmediato? */
function tieneMateEnUno(estado: EstadoPartida): boolean {
  for (const jugada of movimientosLegales(estado)) {
    const aplicado = aplicarMovimiento(estado, jugada);
    if (!aplicado.ok) continue;
    const terminacion = aplicado.estado.terminacion;
    if (
      terminacion !== null &&
      terminacion.motivo === "jaque_mate" &&
      terminacion.resultado === estado.turno
    ) {
      return true;
    }
  }
  return false;
}

/** ¿El bando a mover puede forzar jaque mate en dos jugadas propias? */
function fuerzaMateEnDos(estado: EstadoPartida): boolean {
  for (const jugada of movimientosLegales(estado)) {
    const aplicado = aplicarMovimiento(estado, jugada);
    if (!aplicado.ok || aplicado.estado.terminacion !== null) continue;
    const respuestas = movimientosLegales(aplicado.estado);
    if (respuestas.length === 0) continue;
    let todas = true;
    for (const respuesta of respuestas) {
      const segundo = aplicarMovimiento(aplicado.estado, respuesta);
      if (!segundo.ok || !tieneMateEnUno(segundo.estado)) {
        todas = false;
        break;
      }
    }
    if (todas) return true;
  }
  return false;
}

function medioJuego(variante: VarianteId, semilla: number, plies: number): EstadoPartida {
  const rng = azarConSemilla(semilla);
  let estado = crearEstadoInicial(variante);
  for (let ply = 0; ply < plies; ply += 1) {
    const legales = movimientosLegales(estado);
    const elegido = legales[Math.floor(rng() * legales.length)];
    if (elegido === undefined) throw new Error("sin jugada legal en medio juego");
    const aplicado = aplicarMovimiento(estado, elegido);
    if (!aplicado.ok) throw new Error("jugada legal rechazada");
    estado = aplicado.estado;
  }
  return estado;
}

function transformarColorYEspejo(tablero: Tablero): Tablero {
  const celdas: Celda[] = new Array<Celda>(36).fill(null);
  for (let indice = 0; indice < 36; indice += 1) {
    const pieza = tablero[indice] ?? null;
    if (pieza === null) continue;
    const fila = Math.floor(indice / 6);
    const columna = indice % 6;
    const espejo = (5 - fila) * 6 + columna;
    celdas[espejo] = {
      tipo: pieza.tipo,
      bando: pieza.bando === "blancas" ? "negras" : "blancas",
    };
  }
  return celdas;
}

function estadoTripleRepeticion(variante: VarianteId): EstadoPartida {
  const ciclo: readonly (readonly [string, string])[] = [
    ["b1", "a3"],
    ["b6", "a4"],
    ["a3", "b1"],
    ["a4", "b6"],
  ];
  let estado = crearEstadoInicial(variante);
  for (let ronda = 0; ronda < 2; ronda += 1) {
    for (const [desde, hasta] of ciclo) {
      const aplicado = aplicarMovimiento(estado, movimiento(desde, hasta));
      if (!aplicado.ok) throw new Error("secuencia de repetición ilegal");
      estado = aplicado.estado;
    }
  }
  return estado;
}

describe("API pública y perfiles", () => {
  it("expone exactamente los cinco niveles y perfiles crecientes", () => {
    expect(NIVELES_IA).toEqual(["principiante", "facil", "normal", "dificil", "experto"]);
    for (const nivel of NIVELES_IA) {
      expect(esNivelIa(nivel)).toBe(true);
      expect(PERFILES[nivel]).toBe(perfilDe(nivel));
      expect(perfilDe(nivel).presupuestoNodos).toBeGreaterThan(0);
      expect(perfilDe(nivel).presupuestoMs).toBeGreaterThan(0);
    }
    expect(esNivelIa("desconocido")).toBe(false);
    expect(esNivelIa(null)).toBe(false);

    const profundidades = NIVELES_IA.map((nivel) => perfilDe(nivel).profundidad);
    expect(new Set(profundidades).size).toBe(5);
    expect(profundidades).toEqual([...profundidades].sort((a, b) => a - b));

    const nodos = NIVELES_IA.map((nivel) => perfilDe(nivel).presupuestoNodos);
    expect(nodos).toEqual([...nodos].sort((a, b) => a - b));
    expect(new Set(nodos).size).toBe(5);

    expect(perfilDe("principiante").azar).toBeGreaterThan(perfilDe("facil").azar);
    expect(perfilDe("facil").azar).toBeGreaterThan(0);
    expect(perfilDe("normal").azar).toBe(0);
  });
});

describe("evaluación estática simétrica", () => {
  it("es antisimétrica y se invierte con intercambio de colores y espejo vertical", () => {
    const tableros: Tablero[] = [
      ...VARIANTES_IDS.map((variante) => crearEstadoInicial(variante).tablero),
      estadoDesde("imperial", MATE_EN_UNO).tablero,
      estadoDesde("imperial", DEFENSA_MATE).tablero,
      estadoDesde("imperial", CAPTURA_LIBRE).tablero,
      estadoDesde("imperial", PROMOCION_INFERIOR_MATE).tablero,
      medioJuego("imperial", 1, 20).tablero,
      medioJuego("caballeria", 3, 12).tablero,
      medioJuego("los-alamos", 5, 12).tablero,
    ];
    for (const tablero of tableros) {
      const blancas = evaluar(tablero, "blancas");
      const negras = evaluar(tablero, "negras");
      expect(blancas + negras).toBe(0);
      expect(negras).toBe(blancas === 0 ? 0 : -blancas);
      const transformado = transformarColorYEspejo(tablero);
      const invertida = evaluar(transformado, "blancas");
      expect(invertida).toBe(blancas === 0 ? 0 : -blancas);
      expect(evaluar(transformado, "negras")).toBe(invertida === 0 ? 0 : -invertida);
    }
    expect(evaluar(crearEstadoInicial("imperial").tablero, "blancas")).toBe(0);
  });

  it("no muta el tablero evaluado", () => {
    const tablero = medioJuego("imperial", 1, 20).tablero;
    const copia = JSON.stringify(tablero);
    evaluar(tablero, "blancas");
    evaluar(tablero, "negras");
    expect(JSON.stringify(tablero)).toBe(copia);
  });
});

describe("táctica y promociones", () => {
  it("todos los niveles juegan jaque mate inmediato con azar sin error", () => {
    const estado = estadoDesde("imperial", MATE_EN_UNO);
    for (const nivel of NIVELES_IA) {
      const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
      expect(resultado.movimiento).not.toBeNull();
      expect(resultado.motivoFin).toBe("completada");
      const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
      expect(hijo.terminacion).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
    }
  });

  it("promociona a caballo para dar mate cuando es la única promoción ganadora", () => {
    for (const variante of VARIANTES_IDS) {
      const estado = estadoDesde(variante, PROMOCION_INFERIOR_MATE);
      for (const nivel of NIVELES_IA) {
        const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
        expect(resultado.movimiento?.promocion).toBe("N");
        const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
        expect(hijo.terminacion).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
      }
    }
  });

  it("enumera y elige solo promociones autorizadas en las tres variantes", () => {
    for (const variante of VARIANTES_IDS) {
      const estado = estadoDesde(variante, PROMOCION_RECTA);
      const legales = movimientosLegales(estado);
      const promociones = legales
        .map((jugada) => jugada.promocion)
        .filter((promocion): promocion is PiezaPromocion => promocion !== null)
        .sort();
      expect(promociones).toEqual([...VARIANTES[variante].promociones].sort());
      for (const nivel of NIVELES_IA) {
        const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
        expect(resultado.movimiento?.promocion).not.toBeNull();
        if (resultado.movimiento?.promocion) {
          expect(VARIANTES[variante].promociones).toContain(resultado.movimiento.promocion);
        }
        comprobarJugadaLegal(estado, resultado.movimiento);
      }
    }
  });

  it("captura una pieza táctica libre en todos los niveles sin error", () => {
    const estado = estadoDesde("imperial", CAPTURA_LIBRE);
    for (const nivel of NIVELES_IA) {
      const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
      expect(resultado.movimiento).toEqual(movimiento("a1", "a5"));
      comprobarJugadaLegal(estado, resultado.movimiento);
    }
  });

  it("los niveles con profundidad >= 2 previenen un mate inmediato cuando hay defensa", () => {
    const estado = estadoDesde("imperial", DEFENSA_MATE);
    let permiteAlguna = false;
    for (const jugada of movimientosLegales(estado)) {
      const aplicado = aplicarMovimiento(estado, jugada);
      if (aplicado.ok && tieneMateEnUno(aplicado.estado)) permiteAlguna = true;
    }
    expect(permiteAlguna).toBe(true);

    for (const nivel of ["facil", "normal", "dificil", "experto"] as const) {
      const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
      const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
      expect(tieneMateEnUno(hijo)).toBe(false);
    }
  });

  it("el principiante puede dejar pasar un mate inmediato con error configurado", () => {
    const estado = estadoDesde("imperial", MATE_EN_UNO);
    const resultado = buscarMovimiento(estado, "principiante", { azar: siempre(0), ahora: () => 0 });
    expect(resultado.movimiento).not.toBeNull();
    expect(resultado.motivoFin).toBe("error_deliberado");
    const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
    expect(hijo.terminacion?.motivo).not.toBe("jaque_mate");
  });

  it("el fácil puede dejar pasar una amenaza con el error aleatorio inyectado", () => {
    const estado = estadoDesde("imperial", DEFENSA_MATE);
    const resultado = buscarMovimiento(estado, "facil", {
      azar: azarSecuencia([0.1, 0.99]),
      ahora: () => 0,
    });
    expect(resultado.motivoFin).toBe("error_deliberado");
    const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
    expect(tieneMateEnUno(hijo)).toBe(true);
  });

  it("prioriza la victoria más rápida: elige un mate en 2 cuando no hay mate en 1", () => {
    const estado = estadoDesde("imperial", "k5/6/3K2/4Q1/6/6 w");
    expect(tieneMateEnUno(estado)).toBe(false);
    expect(fuerzaMateEnDos(estado)).toBe(true);
    const resultado = buscarMovimiento(estado, "normal", { azar: siempre(1), ahora: () => 0 });
    const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
    const respuestas = movimientosLegales(hijo);
    expect(respuestas.length).toBeGreaterThan(0);
    for (const respuesta of respuestas) {
      const segundo = aplicarMovimiento(hijo, respuesta);
      expect(segundo.ok).toBe(true);
      if (segundo.ok) expect(tieneMateEnUno(segundo.estado)).toBe(true);
    }
  });

  it("retrasa una derrota inevitable evitando el mate inmediato cuando puede alargarlo", () => {
    const estado = estadoDesde("imperial", "6/6/3Q2/3K2/5k/6 b");
    const permiteMateInmediato = movimientosLegales(estado).filter((jugada) => {
      const aplicado = aplicarMovimiento(estado, jugada);
      return aplicado.ok && tieneMateEnUno(aplicado.estado);
    });
    expect(permiteMateInmediato.length).toBeGreaterThan(0);
    const resultado = buscarMovimiento(estado, "dificil", { azar: siempre(1), ahora: () => 0 });
    const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
    expect(tieneMateEnUno(hijo)).toBe(false);
    expect(fuerzaMateEnDos(hijo)).toBe(true);
  });

  it("resuelve posiciones en jaque con jugadas legales", () => {
    const estado = estadoDesde("imperial", EN_JAQUE);
    expect(estaEnJaque(estado)).toBe(true);
    for (const nivel of NIVELES_IA) {
      const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
      comprobarJugadaLegal(estado, resultado.movimiento);
    }
  });
});

describe("estados terminales", () => {
  it("nunca propone jugada y devuelve motivo terminal en todos los niveles", () => {
    const abandonado = abandonar(crearEstadoInicial("imperial"), "blancas");
    if (!abandonado.ok) throw new Error("abandono rechazado");
    const terminales: readonly EstadoPartida[] = [
      estadoDesde("imperial", MATE_TERMINAL),
      estadoDesde("imperial", AHOGADO),
      estadoDesde("imperial", POSICION_MUERTA),
      estadoDesde("imperial", CIEN_MEDIOS, { mediosMovimientos: 100 }),
      estadoTripleRepeticion("imperial"),
      abandonado.estado,
    ];
    for (const terminal of terminales) {
      expect(terminal.terminacion).not.toBeNull();
      for (const nivel of NIVELES_IA) {
        const resultado = buscarMovimiento(terminal, nivel, { azar: siempre(1), ahora: () => 0 });
        expect(resultado).toEqual({
          movimiento: null,
          nodos: 0,
          profundidad: 0,
          tiempoMs: 0,
          motivoFin: "terminal",
          valor: null,
        });
        expect(elegirMovimiento(terminal, nivel)).toBeNull();
      }
    }
  });

  it("en el medio movimiento 99 la IA juega y el motor cierra en tablas por 100 medios movimientos", () => {
    const estado = estadoDesde("imperial", CIEN_MEDIOS, { mediosMovimientos: 99 });
    expect(estado.terminacion).toBeNull();
    const resultado = buscarMovimiento(estado, "normal", { azar: siempre(1), ahora: () => 0 });
    const hijo = comprobarJugadaLegal(estado, resultado.movimiento);
    expect(hijo.terminacion).toEqual({
      resultado: "tablas",
      motivo: "cien_medios_movimientos",
    });
  });

  it("reconoce terminales de las tres variantes por triple repetición", () => {
    for (const variante of VARIANTES_IDS) {
      const estado = estadoTripleRepeticion(variante);
      expect(estado.terminacion).toEqual({ resultado: "tablas", motivo: "triple_repeticion" });
      const resultado = buscarMovimiento(estado, "experto", { azar: siempre(1), ahora: () => 0 });
      expect(resultado.movimiento).toBeNull();
      expect(resultado.motivoFin).toBe("terminal");
    }
  });
});

describe("presupuestos, cancelación, determinismo e inmutabilidad", () => {
  it("respeta el presupuesto de nodos del perfil en todos los niveles", () => {
    const estado = crearEstadoInicial("imperial");
    for (const nivel of NIVELES_IA) {
      const resultado = buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 });
      expect(resultado.nodos).toBeGreaterThan(0);
      expect(resultado.nodos).toBeLessThanOrEqual(perfilDe(nivel).presupuestoNodos);
      expect(resultado.motivoFin).toBe("completada");
      comprobarJugadaLegal(estado, resultado.movimiento);
    }
  });

  it("con presupuesto de nodos agotado devuelve una jugada legal de respaldo", () => {
    const estado = crearEstadoInicial("imperial");
    const sinNodos = buscarMovimiento(estado, "experto", {
      azar: siempre(1),
      ahora: () => 0,
      presupuestoNodos: 0,
      presupuestoMs: Number.POSITIVE_INFINITY,
    });
    expect(sinNodos.motivoFin).toBe("presupuesto_nodos");
    expect(sinNodos.nodos).toBe(0);
    comprobarJugadaLegal(estado, sinNodos.movimiento);

    const pocosNodos = buscarMovimiento(estado, "experto", {
      azar: siempre(1),
      ahora: () => 0,
      presupuestoNodos: 10,
      presupuestoMs: Number.POSITIVE_INFINITY,
    });
    expect(pocosNodos.motivoFin).toBe("presupuesto_nodos");
    expect(pocosNodos.nodos).toBeLessThanOrEqual(10);
    expect(pocosNodos.nodos).toBeGreaterThan(0);
    expect(pocosNodos.profundidad).toBe(0);
    comprobarJugadaLegal(estado, pocosNodos.movimiento);
  });

  it("con presupuesto de tiempo agotado devuelve una jugada legal de respaldo y consulta el reloj de forma acotada", () => {
    const estado = crearEstadoInicial("imperial");
    const sinTiempo = buscarMovimiento(estado, "normal", {
      azar: siempre(1),
      ahora: () => 0,
      presupuestoMs: 0,
    });
    expect(sinTiempo.motivoFin).toBe("presupuesto_tiempo");
    expect(sinTiempo.nodos).toBe(0);
    comprobarJugadaLegal(estado, sinTiempo.movimiento);

    let lecturasReloj = 0;
    const relojAgotado = buscarMovimiento(estado, "normal", {
      azar: siempre(1),
      ahora: () => {
        lecturasReloj += 1;
        return lecturasReloj * 100;
      },
      presupuestoMs: 50,
    });
    expect(relojAgotado.motivoFin).toBe("presupuesto_tiempo");
    expect(relojAgotado.nodos).toBeLessThanOrEqual(perfilDe("normal").presupuestoNodos);
    comprobarJugadaLegal(estado, relojAgotado.movimiento);

    let llamadasReloj = 0;
    const conRelojContado = buscarMovimiento(estado, "experto", {
      azar: siempre(1),
      ahora: () => {
        llamadasReloj += 1;
        return 0;
      },
    });
    expect(conRelojContado.motivoFin).toBe("completada");
    expect(llamadasReloj).toBeLessThanOrEqual(3 + Math.floor(conRelojContado.nodos / 512));
  });

  it("cancela antes de empezar y durante la búsqueda devolviendo movimiento null", () => {
    const estado = crearEstadoInicial("imperial");
    const previa: SenalCancelacion = { cancelado: true };
    const resultadoPrevio = buscarMovimiento(estado, "experto", {
      senal: previa,
      azar: siempre(1),
      ahora: () => 0,
    });
    expect(resultadoPrevio).toEqual({
      movimiento: null,
      nodos: 0,
      profundidad: 0,
      tiempoMs: 0,
      motivoFin: "cancelada",
      valor: null,
    });

    let consultas = 0;
    const durante: SenalCancelacion = {
      get cancelado(): boolean {
        consultas += 1;
        return consultas > 10;
      },
    };
    const resultadoDurante = buscarMovimiento(estado, "experto", {
      senal: durante,
      azar: siempre(1),
      ahora: () => 0,
    });
    expect(resultadoDurante.movimiento).toBeNull();
    expect(resultadoDurante.motivoFin).toBe("cancelada");
    expect(resultadoDurante.valor).toBeNull();
    expect(resultadoDurante.nodos).toBeGreaterThan(0);
    expect(resultadoDurante.nodos).toBeLessThan(perfilDe("experto").presupuestoNodos);
  });

  it("es determinista con semilla y presupuesto de nodos", () => {
    const estado = crearEstadoInicial("imperial");
    const opciones = {
      azar: azarConSemilla(2026),
      ahora: () => 0,
      presupuestoNodos: 1_200,
      presupuestoMs: Number.POSITIVE_INFINITY,
    };
    const primera = buscarMovimiento(estado, "experto", opciones);
    const segunda = buscarMovimiento(estado, "experto", {
      azar: azarConSemilla(2026),
      ahora: () => 0,
      presupuestoNodos: 1_200,
      presupuestoMs: Number.POSITIVE_INFINITY,
    });
    expect(segunda).toEqual(primera);
    expect(primera.nodos).toBeLessThanOrEqual(1_200);
    expect(primera.movimiento).not.toBeNull();
    comprobarJugadaLegal(estado, primera.movimiento);
  });

  it("usa azar determinista y reloj constante cuando no se inyectan", () => {
    const estado = crearEstadoInicial("imperial");
    const opciones = { presupuestoNodos: 100, presupuestoMs: Number.POSITIVE_INFINITY };
    const primera = buscarMovimiento(estado, "principiante", opciones);
    const segunda = buscarMovimiento(estado, "principiante", opciones);
    expect(segunda).toEqual(primera);
    expect(primera.tiempoMs).toBe(0);
    comprobarJugadaLegal(estado, primera.movimiento);
  });

  it("no muta el estado recibido en ningún nivel", () => {
    const estado = medioJuego("imperial", 1, 20);
    for (const nivel of NIVELES_IA) {
      const copia = JSON.stringify(estado);
      const resultado = buscarMovimiento(estado, nivel, {
        azar: azarConSemilla(11),
        ahora: () => 0,
        presupuestoNodos: 250,
        presupuestoMs: Number.POSITIVE_INFINITY,
      });
      expect(JSON.stringify(estado)).toBe(copia);
      comprobarJugadaLegal(estado, resultado.movimiento);
    }
  });
});

describe("diferencias observables entre niveles", () => {
  it("los niveles superiores profundizan más y visitan más nodos", () => {
    const estado = crearEstadoInicial("imperial");
    const resultados = new Map<NivelIa, ResultadoBusqueda>();
    for (const nivel of ["normal", "dificil", "experto"] as const) {
      resultados.set(nivel, buscarMovimiento(estado, nivel, { azar: siempre(1), ahora: () => 0 }));
    }
    const normal = resultados.get("normal");
    const dificil = resultados.get("dificil");
    const experto = resultados.get("experto");
    if (!normal || !dificil || !experto) throw new Error("resultados incompletos");
    expect(dificil.profundidad).toBeGreaterThan(normal.profundidad);
    expect(experto.profundidad).toBeGreaterThan(dificil.profundidad);
    expect(dificil.nodos).toBeGreaterThan(normal.nodos);
    expect(experto.nodos).toBeGreaterThan(dificil.nodos);
  });

  it("juega partidas completas legales en las tres variantes con todos los niveles", () => {
    const semillas: Readonly<Record<VarianteId, number>> = {
      imperial: 1,
      caballeria: 3,
      "los-alamos": 2,
    };
    for (const variante of VARIANTES_IDS) {
      const rng = azarConSemilla(semillas[variante]);
      let estado = crearEstadoInicial(variante);
      let plies = 0;
      while (estado.terminacion === null && plies < 80) {
        const nivel = NIVELES_IA[plies % NIVELES_IA.length] ?? "principiante";
        const antes = JSON.stringify(estado);
        const resultado = buscarMovimiento(estado, nivel, {
          azar: rng,
          ahora: () => 0,
          presupuestoNodos: 250,
          presupuestoMs: Number.POSITIVE_INFINITY,
        });
        expect(resultado.motivoFin).not.toBe("cancelada");
        expect(resultado.nodos).toBeLessThanOrEqual(250);
        expect(JSON.stringify(estado)).toBe(antes);
        const aplicado = aplicarMovimiento(
          estado,
          resultado.movimiento ?? { desde: -1, hasta: -1, promocion: null },
        );
        expect(aplicado.ok).toBe(true);
        if (!aplicado.ok) break;
        estado = aplicado.estado;
        plies += 1;
      }
      expect(plies).toBeGreaterThan(10);
      expect(estado.terminacion).not.toBeNull();
      expect(movimientosLegales(estado)).toEqual([]);
    }
  });
});

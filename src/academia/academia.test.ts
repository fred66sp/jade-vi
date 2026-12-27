/**
 * Pruebas de la Academia de ajedrez 6×6: cada demostración y ejercicio se
 * valida contra el motor real, sin duplicar reglas de movimiento.
 */
import { describe, expect, it } from "vitest";
import {
  aplicarMovimiento,
  casillaDeIndice,
  type EstadoPartida,
  indiceDeCasilla,
  type Movimiento,
  movimientosLegales,
  VARIANTES,
  type VarianteId,
} from "../motor/index.ts";
import { LECCIONES } from "./contenidos.ts";
import {
  aMovimiento,
  esJugadaCorrecta,
  esSolucionValida,
  estadoDemostracion,
  estadoEjercicio,
  solucionesValidas,
} from "./ejercicios.ts";
import type { Ejercicio, Jugada, Leccion } from "./tipos.ts";

function jugada(desde: string, hasta: string, promocion: Jugada["promocion"] = null): Jugada {
  return { desde, hasta, promocion };
}

function movimientoDe(desde: string, hasta: string, promocion: Jugada["promocion"] = null): Movimiento {
  const movimiento = aMovimiento(jugada(desde, hasta, promocion));
  if (movimiento === null) throw new Error(`Jugada inválida: ${desde}-${hasta}`);
  return movimiento;
}

function leccionPorId(id: string): Leccion {
  const leccion = LECCIONES.find((candidata) => candidata.id === id);
  if (leccion === undefined) throw new Error(`Lección inexistente: ${id}`);
  return leccion;
}

function estadoDeLeccion(id: string): EstadoPartida {
  const estado = estadoEjercicio(leccionPorId(id).ejercicio);
  if (estado === null) throw new Error(`Posición inválida en ${id}`);
  return estado;
}

function etiqueta(movimiento: Movimiento): string {
  const desde = casillaDeIndice(movimiento.desde);
  const hasta = casillaDeIndice(movimiento.hasta);
  return `${desde}-${hasta}${movimiento.promocion ?? ""}`;
}

const ILEGAL: Movimiento = { desde: 0, hasta: 0, promocion: null };

describe("Academia: lecciones y contenidos", () => {
  it("hay cuatro lecciones con ids únicos y cubren las tres variantes", () => {
    expect(LECCIONES).toHaveLength(4);
    const ids = LECCIONES.map((leccion) => leccion.id);
    expect(new Set(ids).size).toBe(4);
    const variantes = new Set<VarianteId>(LECCIONES.map((leccion) => leccion.demostracion.variante));
    expect([...variantes].sort()).toEqual(["caballeria", "imperial", "los-alamos"]);
    for (const leccion of LECCIONES) {
      expect(leccion.demostracion.pasos).toHaveLength(3);
      expect(leccion.ejercicio.paso.enunciado.length).toBeGreaterThan(0);
      expect(leccion.conceptos.length).toBeGreaterThan(0);
      for (const concepto of leccion.conceptos) expect(concepto.trim().length).toBeGreaterThan(0);
      expect(leccion.titulo.trim().length).toBeGreaterThan(0);
      expect(leccion.ejercicio.variante).toBe(leccion.demostracion.variante);
    }
  });

  for (const leccion of LECCIONES) {
    describe(`Lección ${leccion.numero}: ${leccion.titulo}`, () => {
      it("la demostración es legal, no termina antes del último paso y acaba como espera", () => {
        const inicial = estadoDemostracion(leccion.demostracion);
        expect(inicial, "posición de demostración").not.toBeNull();
        if (inicial === null) return;
        expect(inicial.terminacion).toBeNull();
        let estado = inicial;
        leccion.demostracion.pasos.forEach((paso, indice) => {
          const movimiento = aMovimiento(paso.jugada);
          expect(movimiento, `paso ${indice + 1}`).not.toBeNull();
          if (movimiento === null) return;
          const resultado = aplicarMovimiento(estado, movimiento);
          expect(resultado.ok, `paso ${indice + 1}`).toBe(true);
          if (!resultado.ok) return;
          estado = resultado.estado;
          const ultimo = indice === leccion.demostracion.pasos.length - 1;
          if (!ultimo) {
            expect(estado.terminacion, `paso ${indice + 1}`).toBeNull();
            return;
          }
          if (leccion.id === "jaque-y-jaque-mate" || leccion.id === "promocion-y-finales") {
            expect(estado.terminacion).toEqual({ resultado: "blancas", motivo: "jaque_mate" });
          } else {
            expect(estado.terminacion).toBeNull();
          }
        });
      });

      it("la posición del ejercicio es válida, no terminal y su criterio tiene solución legal", () => {
        const estado = estadoEjercicio(leccion.ejercicio);
        expect(estado, "posición de ejercicio").not.toBeNull();
        if (estado === null) return;
        expect(estado.terminacion).toBeNull();
        expect(estado.turno).toBe("blancas");
        const paso = leccion.ejercicio.paso;
        const soluciones = solucionesValidas(estado, paso.criterio);
        expect(soluciones.length).toBeGreaterThan(0);
        for (const solucion of soluciones) {
          expect(esSolucionValida(estado, paso.criterio, solucion)).toBe(true);
          expect(esJugadaCorrecta(leccion.ejercicio, solucion)).toBe(true);
        }
        expect(esSolucionValida(estado, paso.criterio, ILEGAL)).toBe(false);
        expect(esJugadaCorrecta(leccion.ejercicio, ILEGAL)).toBe(false);
        const roto: Ejercicio = { ...leccion.ejercicio, posicion: "invalida" };
        expect(esJugadaCorrecta(roto, ILEGAL)).toBe(false);
      });
    });
  }

  it("en Desarrollo y centro hay exactamente dos soluciones y se rechaza una jugada de peón", () => {
    const leccion = leccionPorId("desarrollo-y-centro");
    const estado = estadoDeLeccion("desarrollo-y-centro");
    const paso = leccion.ejercicio.paso;
    const soluciones = solucionesValidas(estado, paso.criterio);
    expect(soluciones).toEqual([movimientoDe("b1", "c3"), movimientoDe("f1", "e3")]);
    for (const esperada of [movimientoDe("b1", "c3"), movimientoDe("f1", "e3")]) {
      expect(esSolucionValida(estado, paso.criterio, esperada)).toBe(true);
      expect(esJugadaCorrecta(leccion.ejercicio, esperada)).toBe(true);
    }
    const peon = movimientoDe("d2", "d3");
    expect(movimientosLegales(estado).map(etiqueta)).toContain("d2-d3");
    expect(esSolucionValida(estado, paso.criterio, peon)).toBe(false);
    expect(esJugadaCorrecta(leccion.ejercicio, peon)).toBe(false);
  });

  it("en Jaque y jaque mate se acepta cualquier mate, hay dos y se rechaza una jugada no letal", () => {
    const leccion = leccionPorId("jaque-y-jaque-mate");
    const estado = estadoDeLeccion("jaque-y-jaque-mate");
    const paso = leccion.ejercicio.paso;
    const soluciones = solucionesValidas(estado, paso.criterio);
    expect(soluciones.map(etiqueta)).toEqual(["c1-f1", "c1-e3"]);
    const letales: Movimiento[] = [];
    for (const movimiento of movimientosLegales(estado)) {
      const resultado = aplicarMovimiento(estado, movimiento);
      const esMate = resultado.ok && resultado.estado.terminacion?.motivo === "jaque_mate";
      const aceptada = esSolucionValida(estado, paso.criterio, movimiento);
      expect(aceptada, etiqueta(movimiento)).toBe(esMate);
      if (esMate) {
        letales.push(movimiento);
        expect(esJugadaCorrecta(leccion.ejercicio, movimiento)).toBe(true);
        expect(resultado.ok && resultado.estado.terminacion?.resultado).toBe("blancas");
      }
    }
    expect(letales).toHaveLength(2);
    const noLetal = movimientosLegales(estado).find(
      (movimiento) => !soluciones.some((solucion) => etiqueta(solucion) === etiqueta(movimiento)),
    );
    expect(noLetal).toBeDefined();
    if (noLetal === undefined) return;
    expect(esSolucionValida(estado, paso.criterio, noLetal)).toBe(false);
    expect(esJugadaCorrecta(leccion.ejercicio, noLetal)).toBe(false);
  });

  it("en Promoción y finales se aceptan Q y R, N es legal pero tablas y B no existe en Los Álamos", () => {
    const leccion = leccionPorId("promocion-y-finales");
    const estado = estadoDeLeccion("promocion-y-finales");
    const paso = leccion.ejercicio.paso;
    const soluciones = solucionesValidas(estado, paso.criterio);
    expect(soluciones.map(etiqueta)).toEqual(["a5-a6Q", "a5-a6R"]);
    expect(esJugadaCorrecta(leccion.ejercicio, movimientoDe("a5", "a6", "Q"))).toBe(true);
    expect(esJugadaCorrecta(leccion.ejercicio, movimientoDe("a5", "a6", "R"))).toBe(true);

    const legales = movimientosLegales(estado).map(etiqueta);
    expect(legales).toContain("a5-a6N");
    const caballo = movimientoDe("a5", "a6", "N");
    expect(esSolucionValida(estado, paso.criterio, caballo)).toBe(false);
    expect(esJugadaCorrecta(leccion.ejercicio, caballo)).toBe(false);
    const trasCaballo = aplicarMovimiento(estado, caballo);
    expect(trasCaballo.ok).toBe(true);
    if (trasCaballo.ok) {
      expect(trasCaballo.estado.terminacion).toEqual({ resultado: "tablas", motivo: "posicion_muerta" });
    }

    const alfil = movimientoDe("a5", "a6", "B");
    expect(legales).not.toContain("a5-a6B");
    expect(esSolucionValida(estado, paso.criterio, alfil)).toBe(false);
    expect(esJugadaCorrecta(leccion.ejercicio, alfil)).toBe(false);
    expect(VARIANTES["los-alamos"].promociones).not.toContain("B");
    expect(VARIANTES["los-alamos"].promociones).toEqual(["Q", "R", "N"]);
  });

  it("ningún texto de las lecciones usa términos de archivos o rangos", () => {
    const textos: string[] = [];
    for (const leccion of LECCIONES) {
      textos.push(
        leccion.resumen,
        leccion.principio,
        leccion.demostracion.cierre,
        leccion.ejercicio.paso.enunciado,
        leccion.ejercicio.paso.pista,
        leccion.ejercicio.paso.textoAcierto,
        leccion.ejercicio.conclusion,
        leccion.conclusion,
        ...leccion.explicacion,
        ...leccion.demostracion.pasos.map((paso) => paso.texto),
      );
    }
    for (const texto of textos) {
      expect(texto).not.toMatch(/\barchivos?\b|\brangos?\b/i);
    }
  });

  it("la Lección I nombra las cuatro casillas centrales y describe bien el salto b1-c3", () => {
    const leccion = leccionPorId("tablero-y-piezas");
    const explicacion = leccion.explicacion.join(" ");
    for (const casilla of ["c3", "d3", "c4", "d4"]) {
      expect(explicacion).toContain(casilla);
    }
    expect(explicacion).toMatch(/cuatro casillas centrales son c3, d3, c4 y d4/);
    const textoSalto = leccion.demostracion.pasos[0]?.texto ?? "";
    expect(textoSalto).toMatch(/una columna a la derecha y dos filas hacia delante/);
    expect(textoSalto).not.toMatch(/dos columnas y una fila|dos archivos/i);
  });

  it("la Lección III explica las tres respuestas al jaque y tras e1-e3 solo hay f4-f5", () => {
    const leccion = leccionPorId("jaque-y-jaque-mate");
    const explicacion = leccion.explicacion.join(" ").toLowerCase();
    expect(explicacion).toMatch(/moviendo el rey a una casilla segura/);
    expect(explicacion).toMatch(/capturando la pieza atacante/);
    expect(explicacion).toMatch(/interponiendo otra pieza|bloquear/);

    const inicial = estadoDemostracion(leccion.demostracion);
    expect(inicial).not.toBeNull();
    if (inicial === null) return;
    const trasJaque = aplicarMovimiento(inicial, movimientoDe("e1", "e3"));
    expect(trasJaque.ok).toBe(true);
    if (!trasJaque.ok) return;
    expect(trasJaque.estado.turno).toBe("negras");
    expect(movimientosLegales(trasJaque.estado).map(etiqueta)).toEqual(["f4-f5"]);
  });

  it("en la Lección I el ejercicio e2-c3 captura una pieza enemiga en c3", () => {
    const leccion = leccionPorId("tablero-y-piezas");
    const estado = estadoDeLeccion("tablero-y-piezas");
    const destino = indiceDeCasilla("c3");
    expect(destino).not.toBeNull();
    if (destino === null) return;
    expect(estado.tablero[destino]).toEqual({ tipo: "P", bando: "negras" });
    const resultado = aplicarMovimiento(estado, movimientoDe("e2", "c3"));
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.estado.tablero[destino]).toEqual({ tipo: "N", bando: "blancas" });
    expect(leccion.ejercicio.paso.criterio).toEqual({
      tipo: "jugada",
      jugada: { desde: "e2", hasta: "c3", promocion: null },
    });
  });

  it("toda solución de un ejercicio que promete captura captura una pieza enemiga en destino", () => {
    for (const leccion of LECCIONES) {
      const criterio = leccion.ejercicio.paso.criterio;
      if (criterio.tipo !== "jugada" && criterio.tipo !== "una_de") continue;
      if (!/captura/i.test(leccion.ejercicio.paso.enunciado)) continue;
      const inicial = estadoDeLeccion(leccion.id);
      const soluciones = solucionesValidas(inicial, criterio);
      expect(soluciones.length, leccion.id).toBeGreaterThan(0);
      for (const solucion of soluciones) {
        const piezaDestino = inicial.tablero[solucion.hasta];
        expect(piezaDestino, `${leccion.id}: ${etiqueta(solucion)}`).not.toBeNull();
        expect(piezaDestino?.bando, leccion.id).toBe("negras");
        const resultado = aplicarMovimiento(inicial, solucion);
        expect(resultado.ok).toBe(true);
        if (!resultado.ok) continue;
        expect(resultado.estado.tablero[solucion.hasta]?.bando).toBe("blancas");
      }
    }
  });

  it("en la Lección II el caballo negro de c4 tiene cinco saltos y solo b6 evita la recaptura", () => {
    const leccion = leccionPorId("desarrollo-y-centro");
    const inicial = estadoDemostracion(leccion.demostracion);
    expect(inicial).not.toBeNull();
    if (inicial === null) return;
    let estado = inicial;
    for (const paso of leccion.demostracion.pasos) {
      const resultado = aplicarMovimiento(estado, movimientoDe(paso.jugada.desde, paso.jugada.hasta));
      expect(resultado.ok).toBe(true);
      if (!resultado.ok) return;
      estado = resultado.estado;
    }
    const c4 = indiceDeCasilla("c4");
    expect(c4).not.toBeNull();
    if (c4 === null) return;
    expect(estado.tablero[c4]).toEqual({ tipo: "N", bando: "negras" });
    expect(estado.turno).toBe("negras");
    const saltos = movimientosLegales(estado).filter((movimiento) => movimiento.desde === c4);
    expect(saltos.map(etiqueta).sort()).toEqual(["c4-a3", "c4-b2", "c4-b6", "c4-d2", "c4-e3"]);
    for (const salto of saltos) {
      const resultado = aplicarMovimiento(estado, salto);
      expect(resultado.ok).toBe(true);
      if (!resultado.ok) continue;
      expect(resultado.estado.turno).toBe("blancas");
      const recaptura = movimientosLegales(resultado.estado).some(
        (respuesta) => respuesta.hasta === salto.hasta,
      );
      expect(recaptura, etiqueta(salto)).toBe(etiqueta(salto) !== "c4-b6");
    }
  });
});

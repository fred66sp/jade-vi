/**
 * Pruebas de la Academia de ajedrez 6×6: cada demostración y ejercicio se
 * valida contra el motor real, sin duplicar reglas de movimiento.
 */
import { describe, expect, it } from "vitest";
import {
  aplicarMovimiento,
  casillaDeIndice,
  type EstadoPartida,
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
});

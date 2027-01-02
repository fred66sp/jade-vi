/** Navegación circular de las fichas: cada grupo conserva su orden y no se mezcla. */
import { describe, expect, it } from "vitest";
import { PERSONAJES_HUMANOS, type PersonajeHumano } from "../dominio/index.ts";
import { NIVELES_IA, type NivelIa } from "../ia/index.ts";
import { esFichaReferencia, type FichaReferencia, fichasVecinas } from "./fichas.ts";

function recorrer(ficha: FichaReferencia, paso: "anterior" | "siguiente"): FichaReferencia[] {
  const vistas: FichaReferencia[] = [ficha];
  let actual = ficha;
  for (let i = 1; i < 5; i += 1) {
    actual = fichasVecinas(actual)[paso];
    vistas.push(actual);
  }
  return vistas;
}

describe("fichasVecinas", () => {
  it("recorre las cinco personalidades en orden circular sin mezclar rivales", () => {
    const inicio: FichaReferencia = { tipo: "personaje", id: PERSONAJES_HUMANOS[0] ?? "estratega" };
    const esperado = PERSONAJES_HUMANOS.map((id): FichaReferencia => ({ tipo: "personaje", id }));
    expect(recorrer(inicio, "siguiente")).toEqual(esperado);
    expect(recorrer(inicio, "anterior")).toEqual([esperado[0], ...esperado.slice(1).reverse()]);

    const extremos = fichasVecinas({ tipo: "personaje", id: PERSONAJES_HUMANOS[0] ?? "estratega" });
    expect(extremos.anterior).toEqual({
      tipo: "personaje",
      id: PERSONAJES_HUMANOS[PERSONAJES_HUMANOS.length - 1],
    });
    expect(extremos.siguiente).toEqual({
      tipo: "personaje",
      id: PERSONAJES_HUMANOS[1],
    });
    const ultimo = PERSONAJES_HUMANOS[PERSONAJES_HUMANOS.length - 1] as PersonajeHumano;
    expect(fichasVecinas({ tipo: "personaje", id: ultimo }).siguiente).toEqual({
      tipo: "personaje",
      id: PERSONAJES_HUMANOS[0],
    });
    for (const { tipo, id } of esperado) {
      expect(tipo).toBe("personaje");
      expect(PERSONAJES_HUMANOS).toContain(id as PersonajeHumano);
      expect(NIVELES_IA).not.toContain(id as NivelIa);
    }
  });

  it("recorre los cinco adversarios en orden circular sin mezclar personajes", () => {
    const inicio: FichaReferencia = { tipo: "rival", id: NIVELES_IA[0] ?? "principiante" };
    const esperado = NIVELES_IA.map((id): FichaReferencia => ({ tipo: "rival", id }));
    expect(recorrer(inicio, "siguiente")).toEqual(esperado);
    expect(recorrer(inicio, "anterior")).toEqual([esperado[0], ...esperado.slice(1).reverse()]);

    const extremos = fichasVecinas({ tipo: "rival", id: NIVELES_IA[0] ?? "principiante" });
    expect(extremos.anterior).toEqual({
      tipo: "rival",
      id: NIVELES_IA[NIVELES_IA.length - 1],
    });
    expect(extremos.siguiente).toEqual({ tipo: "rival", id: NIVELES_IA[1] });
    const ultimo = NIVELES_IA[NIVELES_IA.length - 1] as NivelIa;
    expect(fichasVecinas({ tipo: "rival", id: ultimo }).siguiente).toEqual({
      tipo: "rival",
      id: NIVELES_IA[0],
    });
    for (const { tipo, id } of esperado) {
      expect(tipo).toBe("rival");
      expect(NIVELES_IA).toContain(id as NivelIa);
      expect(PERSONAJES_HUMANOS).not.toContain(id as PersonajeHumano);
    }
  });

  it("devuelve el mismo grupo en todos los saltos de cada ficha", () => {
    for (const id of PERSONAJES_HUMANOS) {
      const { anterior, siguiente } = fichasVecinas({ tipo: "personaje", id });
      expect(anterior.tipo).toBe("personaje");
      expect(siguiente.tipo).toBe("personaje");
    }
    for (const id of NIVELES_IA) {
      const { anterior, siguiente } = fichasVecinas({ tipo: "rival", id });
      expect(anterior.tipo).toBe("rival");
      expect(siguiente.tipo).toBe("rival");
    }
  });
});

describe("esFichaReferencia", () => {
  it("acepta personajes y rivales reales y rechaza el resto", () => {
    for (const id of PERSONAJES_HUMANOS) {
      expect(esFichaReferencia({ tipo: "personaje", id })).toBe(true);
      expect(esFichaReferencia({ tipo: "rival", id })).toBe(false);
    }
    for (const id of NIVELES_IA) {
      expect(esFichaReferencia({ tipo: "rival", id })).toBe(true);
      expect(esFichaReferencia({ tipo: "personaje", id })).toBe(false);
    }
    for (const valor of [
      null,
      undefined,
      "personaje",
      {},
      { tipo: "personaje" },
      { tipo: "otro", id: "x" },
    ]) {
      expect(esFichaReferencia(valor)).toBe(false);
    }
  });
});

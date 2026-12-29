// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { CLASE_PIEZA_SIN_IMAGEN, CLASE_RECURSO_ROTO, marcarRecursosRoturas } from "./recursos.ts";

describe("recursos rotos", () => {
  it("marca imágenes img e image que fallan al cargar", () => {
    const limpiar = marcarRecursosRoturas(document);
    const img = document.createElement("img");
    const pieza = document.createElementNS("http://www.w3.org/2000/svg", "g");
    pieza.classList.add("pieza");
    const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
    pieza.append(image);
    document.body.append(img, pieza);

    img.dispatchEvent(new Event("error"));
    image.dispatchEvent(new Event("error"));
    expect(img.classList.contains(CLASE_RECURSO_ROTO)).toBe(true);
    expect(image.classList.contains(CLASE_RECURSO_ROTO)).toBe(true);
    expect(pieza.classList.contains(CLASE_PIEZA_SIN_IMAGEN)).toBe(true);

    limpiar();
    const otra = document.createElement("img");
    document.body.append(otra);
    otra.dispatchEvent(new Event("error"));
    expect(otra.classList.contains(CLASE_RECURSO_ROTO)).toBe(false);
    document.body.replaceChildren();
  });

  it("ignora errores que no son de imagen", () => {
    const limpiar = marcarRecursosRoturas(document);
    const div = document.createElement("div");
    document.body.append(div);
    div.dispatchEvent(new Event("error"));
    expect(div.className).toBe("");
    limpiar();
    document.body.replaceChildren();
  });
});

// @vitest-environment jsdom
/** Cabecera interior común: medallón decorativo, título con id y descripción opcional. */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import CabeceraSeccion from "./comun/CabeceraSeccion.vue";

describe("CabeceraSeccion", () => {
  it("muestra el título con su id, la descripción y el medallón decorativo", () => {
    const app = mount(CabeceraSeccion, {
      props: {
        idTitulo: "titulo-prueba",
        titulo: "Prepara la partida",
        descripcion: "Elige variante y color.",
        medallon: "/art/jade-vi/portada/botones/configurar.webp",
      },
    });
    const cabecera = app.get("header");
    expect(cabecera.classes()).toEqual(["cabecera-seccion", "panel"]);
    const titulo = app.get("h1#titulo-prueba");
    expect(titulo.text()).toBe("Prepara la partida");
    expect(titulo.classes()).toContain("cabecera-seccion-titulo");
    expect(app.get(".cabecera-seccion-descripcion").text()).toBe("Elige variante y color.");
    const medallon = app.get("img.cabecera-seccion-medallon");
    expect(medallon.attributes("src")).toBe("/art/jade-vi/portada/botones/configurar.webp");
    expect(medallon.attributes("alt")).toBe("");
    expect(medallon.attributes("aria-hidden")).toBe("true");
    expect(medallon.attributes("width")).toBe("128");
    expect(medallon.attributes("height")).toBe("128");
    expect(app.text()).not.toMatch(/capítulo/i);
  });

  it("omite la descripción cuando está vacía y no añade etiquetas de capítulo", () => {
    const app = mount(CabeceraSeccion, {
      props: {
        idTitulo: "titulo-sin-descripcion",
        titulo: "Tu duelo",
        medallon: "/art/jade-vi/portada/honors-medallion.webp",
      },
    });
    expect(app.find(".cabecera-seccion-descripcion").exists()).toBe(false);
    expect(app.get("h1").attributes("id")).toBe("titulo-sin-descripcion");
    expect(app.find(".etiqueta").exists()).toBe(false);
    expect(app.text()).not.toContain("Capítulo");
  });
});

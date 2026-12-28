// @vitest-environment jsdom
/** Fichas narrativas reutilizables: contenido real, diálogo accesible y presentación. */
import { readFileSync } from "node:fs";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { PERSONAJES_HUMANOS } from "../dominio/index.ts";
import { NIVELES_IA } from "../ia/index.ts";
import { ILUSTRACION_FICHA_PERSONAJE, ILUSTRACION_FICHA_RIVAL } from "./arte.ts";
import FichaPersonaje from "./FichaPersonaje.vue";
import type { FichaReferencia } from "./fichas.ts";
import { type TEXTOS, t } from "./textos.ts";

function texto(clave: string, valores?: Record<string, string | number>): string {
  return t(clave as keyof typeof TEXTOS, valores);
}

function montar(ficha: FichaReferencia, puedeElegir = false): VueWrapper {
  return mount(FichaPersonaje, {
    props: { ficha, puedeElegir },
    attachTo: document.body,
  });
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("FichaPersonaje", () => {
  it("muestra las cinco personalidades con su biografía, cita e ilustración", () => {
    for (const personaje of PERSONAJES_HUMANOS) {
      const app = montar({ tipo: "personaje", id: personaje });
      const dialogo = app.get('[role="dialog"]');
      expect(dialogo.attributes("aria-modal")).toBe("true");
      const tituloId = dialogo.attributes("aria-labelledby") ?? "";
      const subtituloId = dialogo.attributes("aria-describedby") ?? "";
      expect(app.get(`#${tituloId}`).text()).toBe(texto(`personaje.${personaje}`));
      expect(app.get(`#${subtituloId}`).text()).toBe(
        texto(`ficha.personaje.${personaje}.subtitulo`),
      );
      expect(app.get(".ficha-subtitulo").text()).toBe(
        texto(`ficha.personaje.${personaje}.subtitulo`),
      );
      expect(app.get(".ficha-historia").text()).toBe(texto(`ficha.personaje.${personaje}.historia`));
      expect(app.get(".ficha-cita").text()).toContain(texto(`ficha.personaje.${personaje}.cita`));
      expect(app.find(".ficha-dificultad").exists()).toBe(false);
      const imagen = app.get("img.ficha-imagen");
      expect(imagen.attributes("src")).toBe(ILUSTRACION_FICHA_PERSONAJE[personaje]);
      expect(imagen.attributes("alt")).toBe(
        texto("ficha.ilustracion", { personaje: texto(`personaje.${personaje}`) }),
      );
      expect(imagen.attributes("width")).toBe("1024");
      expect(imagen.attributes("height")).toBe("1536");
      expect(app.find(".ficha-elegir").exists()).toBe(false);
      const cerrar = app.get(".ficha-cerrar");
      expect(cerrar.text()).toBe("");
      expect(cerrar.attributes("aria-label")).toBe(
        texto("ficha.cerrar", { personaje: texto(`personaje.${personaje}`) }),
      );
      const icono = cerrar.get("img.ficha-cerrar-icono");
      expect(icono.attributes("src")).toBe("/art/jade-vi/cerrar.webp");
      expect(icono.attributes("alt")).toBe("");
      expect(icono.attributes("aria-hidden")).toBe("true");
      expect(icono.attributes("width")).toBe("128");
      expect(icono.attributes("height")).toBe("128");
      expect(app.get(".ficha-separador").attributes("src")).toBe(
        "/art/jade-vi/ornamentos/separador.webp",
      );
      expect(app.findAll(".ficha-esquina")).toHaveLength(4);
      expect(app.find(".ficha-dialogo-rival").exists()).toBe(false);
      app.unmount();
    }
  });

  it("muestra los cinco adversarios con su nivel real y la ilustración vinculada", () => {
    for (const nivel of NIVELES_IA) {
      const app = montar({ tipo: "rival", id: nivel });
      expect(app.get(".ficha-nombre").text()).toBe(texto(`rival.${nivel}`));
      expect(app.get(".ficha-subtitulo").text()).toBe(texto(`ficha.rival.${nivel}.subtitulo`));
      expect(app.get(".ficha-historia").text()).toBe(texto(`ficha.rival.${nivel}.historia`));
      expect(app.get(".ficha-cita").text()).toContain(texto(`ficha.rival.${nivel}.cita`));
      expect(app.get(".ficha-dificultad").text()).toBe(texto(`nivel.${nivel}`));
      expect(app.get(".ficha-dialogo").classes()).toContain("ficha-dialogo-rival");
      expect(app.get(".ficha-separador").attributes("src")).toBe(
        "/art/jade-vi/ornamentos/separador.webp",
      );
      expect(app.get("img.ficha-imagen").attributes("src")).toBe(ILUSTRACION_FICHA_RIVAL[nivel]);
      app.unmount();
    }
  });

  it("ofrece la acción de elegir solo cuando el diálogo es selectivo", () => {
    const personaje = montar({ tipo: "personaje", id: "capitan" }, true);
    expect(personaje.get(".ficha-elegir").text()).toBe(texto("inicio.personalidadAccion"));
    expect(personaje.findAll(".ficha-separador")).toHaveLength(2);
    personaje.unmount();
    const rival = montar({ tipo: "rival", id: "experto" }, true);
    expect(rival.get(".ficha-elegir").text()).toBe(texto("inicio.adversariosAccion"));
    expect(rival.findAll(".ficha-separador")).toHaveLength(2);
    rival.unmount();
    const informativa = montar({ tipo: "rival", id: "experto" }, false);
    expect(informativa.find(".ficha-elegir").exists()).toBe(false);
    expect(informativa.findAll(".ficha-separador")).toHaveLength(1);
  });

  it("inicia el foco en el diálogo, lo confina con Tab y lo restaura al desmontar", async () => {
    const origen = document.createElement("button");
    origen.type = "button";
    origen.textContent = "Origen";
    document.body.appendChild(origen);
    origen.focus();

    const app = montar({ tipo: "personaje", id: "estratega" }, true);
    const dialogo = app.get('[role="dialog"]');
    expect(document.activeElement).toBe(dialogo.element);

    await dialogo.trigger("keydown", { key: "Tab" });
    expect(document.activeElement).toBe(app.get(".ficha-cerrar").element);
    (app.get(".ficha-elegir").element as HTMLElement).focus();
    await dialogo.trigger("keydown", { key: "Tab" });
    expect(document.activeElement).toBe(app.get(".ficha-cerrar").element);
    await dialogo.trigger("keydown", { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(app.get(".ficha-elegir").element);

    app.unmount();
    expect(document.activeElement).toBe(origen);
  });

  it("cierra con Escape, con el botón visible y con el exterior, sin cerrar desde el contenido", async () => {
    const app = montar({ tipo: "personaje", id: "profesor" });
    await app.get(".ficha-dialogo").trigger("click");
    expect(app.emitted("cerrar")).toBeUndefined();
    await app.get(".ficha-dialogo").trigger("keydown", { key: "Escape" });
    await app.get(".ficha-cerrar").trigger("click");
    await app.get(".ficha-capa").trigger("click");
    expect(app.emitted("cerrar")).toHaveLength(3);
  });

  it("declara ilustración completa sin filtros, responsive y movimiento reducido", () => {
    const fuente = readFileSync("src/interfaz/FichaPersonaje.vue", "utf8");
    expect(fuente).toContain("object-fit: contain");
    expect(fuente).toContain("max-height: min(86dvh, 760px)");
    expect(fuente).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
    expect(fuente).toContain("@media (max-width: 760px)");
    expect(fuente).toContain("@media (prefers-reduced-motion: reduce)");
    expect(fuente).toContain("animation: none");
    expect(fuente).not.toMatch(/\.ficha-imagen\s*\{[^}]*filter\s*:/);
    expect(fuente).not.toMatch(/prefers-color-scheme/);
    expect(fuente.match(/contenido\.imagen/g)).toHaveLength(1);
  });

  it("refina el modal imperial con icono servido, marco, esquinas, separador y transición de salida", () => {
    const servido = readFileSync("public/art/jade-vi/cerrar.webp", "latin1");
    expect(servido.slice(0, 4)).toBe("RIFF");
    expect(servido.slice(8, 12)).toBe("WEBP");

    const fuente = readFileSync("src/interfaz/FichaPersonaje.vue", "utf8");
    expect(fuente).toContain("/art/jade-vi/cerrar.webp");
    expect(fuente).toContain("/art/jade-vi/duelo/esquina-imperial.svg");
    expect(fuente).toContain("/art/jade-vi/ornamentos/separador.webp");
    expect(fuente).toContain("var(--jv-textura-panel-jade)");
    expect(fuente).toContain("var(--jv-textura-panel-cinabrio)");
    expect(fuente).toContain("var(--jv-boton-jade)");
    expect(fuente).toContain(".ficha-modal-enter-active");
    expect(fuente).toContain(".ficha-modal-leave-active");
    expect(fuente).toContain("@keyframes ficha-salida");

    const app = montar({ tipo: "rival", id: "experto" });
    const dialogo = app.get(".ficha-dialogo");
    expect(dialogo.find(".ficha-ilustracion").exists()).toBe(true);
    expect(dialogo.find(".ficha-cita").element.tagName).toBe("BLOCKQUOTE");
    expect(dialogo.get(".ficha-dificultad").classes()).not.toContain("chip");
    for (const esquina of app.findAll(".ficha-esquina")) {
      expect(esquina.attributes("aria-hidden")).toBe("true");
    }
    app.unmount();
  });
});

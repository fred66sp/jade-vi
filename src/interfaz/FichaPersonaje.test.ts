// @vitest-environment jsdom
/** Fichas narrativas reutilizables: contenido real, diálogo accesible y presentación. */
import { readFileSync } from "node:fs";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { PERSONAJES_HUMANOS } from "../dominio/index.ts";
import { NIVELES_IA } from "../ia/index.ts";
import { ILUSTRACION_FICHA_PERSONAJE, ILUSTRACION_FICHA_RIVAL } from "./arte.ts";
import FichaPersonaje from "./comun/FichaPersonaje.vue";
import { contenidoFicha, type FichaReferencia } from "./fichas.ts";
import { type TEXTOS, t } from "./textos.ts";

const PERSONAJES: readonly FichaReferencia[] = PERSONAJES_HUMANOS.map((id) => ({
  tipo: "personaje",
  id,
}));
const RIVALES: readonly FichaReferencia[] = NIVELES_IA.map((id) => ({ tipo: "rival", id }));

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
      expect(app.get(`#${subtituloId}`).text()).toBe(texto(`ficha.personaje.${personaje}.subtitulo`));
      expect(app.get(".ficha-subtitulo").text()).toBe(texto(`ficha.personaje.${personaje}.subtitulo`));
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
      expect(app.get(".ficha-separador").attributes("src")).toBe("/art/jade-vi/ornamentos/separador.webp");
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
      expect(app.get(".ficha-separador").attributes("src")).toBe("/art/jade-vi/ornamentos/separador.webp");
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
    expect(app.get(".ficha-fondo").attributes("aria-hidden")).toBe("true");
    await app.get(".ficha-dialogo").trigger("click");
    expect(app.emitted("cerrar")).toBeUndefined();
    await app.get(".ficha-dialogo").trigger("keydown", { key: "Escape" });
    await app.get(".ficha-cerrar").trigger("click");
    await app.get(".ficha-fondo").trigger("click");
    expect(app.emitted("cerrar")).toHaveLength(3);
  });

  it("monta los controles laterales con nombre accesible y la flecha ilustrada reutilizada", () => {
    const personaje = montar({ tipo: "personaje", id: "estratega" });
    expect(personaje.findAll(".ficha-nav")).toHaveLength(2);
    const anterior = personaje.get(".ficha-nav-anterior");
    expect(anterior.attributes("type")).toBe("button");
    expect(anterior.attributes("aria-label")).toBe("Personaje anterior");
    expect(anterior.text()).toBe("");
    const iconoAnterior = anterior.get("img.ficha-nav-icono");
    expect(iconoAnterior.attributes("src")).toBe("/art/jade-vi/portada/botones/continuar.webp");
    expect(iconoAnterior.attributes("width")).toBe("128");
    expect(iconoAnterior.attributes("height")).toBe("128");
    expect(iconoAnterior.attributes("alt")).toBe("");
    expect(iconoAnterior.attributes("aria-hidden")).toBe("true");
    expect(iconoAnterior.classes()).toContain("ficha-nav-icono-anterior");
    const siguiente = personaje.get(".ficha-nav-siguiente");
    expect(siguiente.attributes("aria-label")).toBe("Personaje siguiente");
    const iconoSiguiente = siguiente.get("img.ficha-nav-icono");
    expect(iconoSiguiente.attributes("src")).toBe("/art/jade-vi/portada/botones/continuar.webp");
    expect(iconoSiguiente.classes()).not.toContain("ficha-nav-icono-anterior");
    personaje.unmount();

    const rival = montar({ tipo: "rival", id: "experto" });
    expect(rival.get(".ficha-nav-anterior").attributes("aria-label")).toBe("Adversario anterior");
    expect(rival.get(".ficha-nav-siguiente").attributes("aria-label")).toBe("Adversario siguiente");
    rival.unmount();
  });

  it("recorre en circular las diez fichas por grupos, con extremos, foco estable y sin elegir", async () => {
    for (const grupo of [PERSONAJES, RIVALES]) {
      const primero = grupo[0];
      if (!primero) throw new Error("Grupo vacío");
      const app = montar(primero, true);
      const dialogo = app.get('[role="dialog"]').element;
      let emitidos = 0;
      for (let i = 0; i < grupo.length; i += 1) {
        const siguiente = grupo[(i + 1) % grupo.length];
        if (!siguiente) throw new Error("Falta siguiente");
        const boton = app.get(".ficha-nav-siguiente");
        const elemento = boton.element as HTMLElement;
        elemento.focus();
        await boton.trigger("click");
        emitidos += 1;
        expect(app.emitted("navegar")).toHaveLength(emitidos);
        expect(app.emitted("navegar")?.[emitidos - 1]).toEqual([siguiente]);
        await app.setProps({ ficha: siguiente });
        expect(app.get('[role="dialog"]').element).toBe(dialogo);
        expect(app.get(".ficha-nombre").text()).toBe(contenidoFicha(siguiente).nombre);
        expect(document.activeElement).toBe(elemento);
      }
      expect(app.get(".ficha-nombre").text()).toBe(contenidoFicha(primero).nombre);

      const ultimo = grupo[grupo.length - 1];
      if (!ultimo) throw new Error("Falta último");
      const anterior = app.get(".ficha-nav-anterior");
      const elementoAnterior = anterior.element as HTMLElement;
      elementoAnterior.focus();
      await anterior.trigger("click");
      emitidos += 1;
      expect(app.emitted("navegar")?.[emitidos - 1]).toEqual([ultimo]);
      await app.setProps({ ficha: ultimo });
      expect(app.get(".ficha-nombre").text()).toBe(contenidoFicha(ultimo).nombre);
      expect(document.activeElement).toBe(elementoAnterior);
      expect(app.emitted("elegir")).toBeUndefined();
      expect(app.emitted("cerrar")).toBeUndefined();
      app.unmount();
    }
  });

  it("navega con las flechas izquierda y derecha en ambos grupos, también en modo informativo", async () => {
    for (const grupo of [PERSONAJES, RIVALES]) {
      const primero = grupo[0];
      const ultimo = grupo[grupo.length - 1];
      if (!primero || !ultimo) throw new Error("Grupo incompleto");
      const app = montar(primero, false);
      const dialogo = app.get('[role="dialog"]');
      const derecha = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      });
      dialogo.element.dispatchEvent(derecha);
      expect(derecha.defaultPrevented).toBe(true);
      expect(app.emitted("navegar")?.[0]).toEqual([grupo[1]]);

      const izquierda = new KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
        cancelable: true,
      });
      dialogo.element.dispatchEvent(izquierda);
      expect(izquierda.defaultPrevented).toBe(true);
      expect(app.emitted("navegar")?.[1]).toEqual([ultimo]);

      await app.setProps({ ficha: ultimo });
      const derechaUltimo = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      });
      dialogo.element.dispatchEvent(derechaUltimo);
      expect(app.emitted("navegar")?.[2]).toEqual([primero]);
      expect(app.emitted("elegir")).toBeUndefined();
      app.unmount();
    }
  });

  it("no roba flechas a campos editables ni a combinaciones modificadas", () => {
    const app = montar({ tipo: "personaje", id: "estratega" }, true);
    const dialogo = app.get('[role="dialog"]');
    const objetivo = dialogo.element as HTMLElement;
    const probar = (destino: HTMLElement, key: string, init: KeyboardEventInit = {}): void => {
      const evento = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      });
      destino.dispatchEvent(evento);
      expect(evento.defaultPrevented).toBe(false);
      expect(app.emitted("navegar")).toBeUndefined();
    };
    for (const etiqueta of ["input", "select", "textarea"]) {
      const campo = document.createElement(etiqueta);
      objetivo.appendChild(campo);
      probar(campo, "ArrowRight");
      probar(campo, "ArrowLeft");
      campo.remove();
    }
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    const hijo = document.createElement("span");
    editable.appendChild(hijo);
    objetivo.appendChild(editable);
    probar(hijo, "ArrowRight");
    editable.remove();
    for (const init of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
      probar(objetivo, "ArrowRight", init);
      probar(objetivo, "ArrowLeft", init);
    }
    app.unmount();
  });

  it("aplica la transición breve solo al retrato y al texto al cambiar de ficha", async () => {
    const app = montar({ tipo: "personaje", id: "estratega" });
    expect(app.get(".ficha-cuerpo").classes()).not.toContain("ficha-cuerpo-navegada");
    await app.setProps({ ficha: { tipo: "personaje", id: "ingeniera" } });
    expect(app.get(".ficha-cuerpo").classes()).toContain("ficha-cuerpo-navegada");
    expect(app.get(".ficha-nombre").text()).toBe(texto("personaje.ingeniera"));
    const fuente = readFileSync("src/interfaz/comun/FichaPersonaje.vue", "utf8");
    expect(fuente).toContain(".ficha-cuerpo-navegada .ficha-imagen");
    expect(fuente).toContain(".ficha-cuerpo-navegada .ficha-narrativa");
    expect(fuente).toContain("var(--jv-dur-entrada)");
    expect(fuente).toContain("@keyframes ficha-intercambio");
    for (const nombre of ["ficha-entrada", "ficha-salida", "ficha-intercambio"]) {
      const inicio = fuente.indexOf(`@keyframes ${nombre}`);
      const fin = fuente.indexOf("\n}", inicio);
      const animacion = fuente.slice(inicio, fin);
      expect(animacion).toContain("opacity:");
      expect(animacion).not.toContain("transform:");
    }
    expect(fuente).not.toContain("var(--jv-textura-panel) center");
    app.unmount();
  });

  it("declara ilustración completa sin filtros, responsive y movimiento reducido", () => {
    const fuente = readFileSync("src/interfaz/comun/FichaPersonaje.vue", "utf8");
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

    const fuente = readFileSync("src/interfaz/comun/FichaPersonaje.vue", "utf8");
    expect(fuente).toContain("/art/jade-vi/cerrar.webp");
    expect(fuente).toContain("/art/jade-vi/duelo/esquina-imperial.svg");
    expect(fuente).toContain("SeparadorOrnamental");
    const separador = readFileSync("src/interfaz/comun/SeparadorOrnamental.vue", "utf8");
    expect(separador).toContain("/art/jade-vi/ornamentos/separador.webp");
    expect(fuente).toContain("var(--jv-textura-panel-jade)");
    expect(fuente).toContain("var(--jv-textura-panel-cinabrio)");
    expect(fuente).toContain("var(--jv-boton-jade)");
    expect(fuente).toContain("var(--jv-ficha-contenido-1)");
    const tema = readFileSync("src/interfaz/tema.css", "utf8");
    const claro = tema.slice(tema.indexOf('[data-theme="light"]'));
    expect(claro).toContain("--jv-ficha-contenido-1: #e9dcc4");
    expect(claro).toContain("--jv-ficha-contenido-2: #e0cfb1");
    expect(tema).toContain(".boton.primario:not(.ficha-elegir):not(.accion-jade)::before");
    expect(tema).not.toContain("\n.boton.primario::before");
    expect(fuente).toContain(".ficha-modal-enter-active");
    expect(fuente).toContain(".ficha-modal-leave-active");
    expect(fuente).toContain("@keyframes ficha-salida");
    expect(fuente).toContain(
      ".ficha-acciones {\n  display: flex;\n  justify-content: center;\n  padding-top: 0.9rem;",
    );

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

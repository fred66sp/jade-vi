// @vitest-environment jsdom
/**
 * Pruebas de la directiva reutilizable v-revelar y guardas estáticas de la
 * capa de movimiento.
 */
import { readFileSync } from "node:fs";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, type VNode, withDirectives } from "vue";
import { duracionTransicionVista, vRevelar } from "./revelar.ts";

interface ObservadorFalso {
  readonly callback: IntersectionObserverCallback;
  readonly opciones: IntersectionObserverInit | undefined;
  readonly observados: Element[];
  desconexiones: number;
}

let observadores: ObservadorFalso[] = [];
let descriptorMatchMedia: PropertyDescriptor | undefined;

class IntersectionObserverSimulado implements ObservadorFalso {
  readonly observados: Element[] = [];
  desconexiones = 0;

  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly opciones: IntersectionObserverInit | undefined,
  ) {
    observadores.push(this);
  }

  observe(el: Element): void {
    this.observados.push(el);
  }

  disconnect(): void {
    this.desconexiones += 1;
  }
}

function simularMatchMedia(matches: boolean): void {
  const implementacion = (query: string): MediaQueryList =>
    ({
      matches: matches && query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
  vi.stubGlobal("matchMedia", implementacion);
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: implementacion,
  });
}

function montar(modificadores: Record<string, boolean> = {}, hijos: VNode[] = []): VueWrapper {
  const Componente = defineComponent({
    render() {
      return withDirectives(h("div", { id: "raiz" }, hijos), [
        [vRevelar, undefined, undefined, modificadores],
      ]);
    },
  });
  return mount(Componente, { attachTo: document.body });
}

function intersectar(observador: ObservadorFalso, intersecta: boolean): void {
  const objetivo = observador.observados[0];
  if (!objetivo) throw new Error("no hay elemento observado");
  observador.callback(
    [{ isIntersecting: intersecta, target: objetivo } as IntersectionObserverEntry],
    observador as unknown as IntersectionObserver,
  );
}

beforeEach(() => {
  observadores = [];
  descriptorMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
  vi.stubGlobal("IntersectionObserver", IntersectionObserverSimulado);
  simularMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (descriptorMatchMedia) Object.defineProperty(window, "matchMedia", descriptorMatchMedia);
  else Reflect.deleteProperty(window, "matchMedia");
  observadores = [];
});

describe("vRevelar", () => {
  it("revela una sola vez por montaje y crea un estado nuevo al montar otra vista", () => {
    const vista = montar();
    const el = vista.element as HTMLElement;
    expect(el.classList.contains("jv-revelar")).toBe(true);
    expect(el.classList.contains("jv-revelar-visible")).toBe(false);
    expect(observadores).toHaveLength(1);
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    expect(observador.opciones?.threshold).toBe(0.15);
    expect(observador.opciones?.rootMargin).toBe("0px 0px 40px 0px");
    expect(observador.observados).toEqual([el]);

    intersectar(observador, true);
    expect(el.classList.contains("jv-revelar-visible")).toBe(true);
    expect(observador.desconexiones).toBe(1);

    el.classList.remove("jv-revelar-visible");
    intersectar(observador, true);
    expect(el.classList.contains("jv-revelar-visible")).toBe(false);
    expect(observador.desconexiones).toBe(1);

    vista.unmount();
    const otraVista = montar();
    const otroEl = otraVista.element as HTMLElement;
    expect(observadores).toHaveLength(2);
    expect(otroEl.classList.contains("jv-revelar")).toBe(true);
    expect(otroEl.classList.contains("jv-revelar-visible")).toBe(false);
    otraVista.unmount();
  });

  it("permanece pendiente si la intersección no es visible", () => {
    const vista = montar();
    const el = vista.element as HTMLElement;
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, false);
    expect(el.classList.contains("jv-revelar-visible")).toBe(false);
    expect(observador.desconexiones).toBe(0);
    vista.unmount();
  });

  it("con modificador grupo escalona los hijos con tope 8 sin tocar su transition", () => {
    const hijos = Array.from({ length: 12 }, (_, indice) => h("span", { key: indice }, String(indice)));
    const vista = montar({ grupo: true }, hijos);
    const el = vista.element as HTMLElement;
    expect(el.classList.contains("jv-revelar")).toBe(true);
    expect(el.classList.contains("jv-revelar-grupo")).toBe(true);
    const elementosHijos = Array.from(el.children) as HTMLElement[];
    expect(elementosHijos).toHaveLength(12);
    elementosHijos.forEach((hijo, indice) => {
      expect(hijo.style.getPropertyValue("--i")).toBe(String(Math.min(indice, 8)));
      expect(hijo.style.transition).toBe("");
    });
    expect(elementosHijos[11]?.style.getPropertyValue("--i")).toBe("8");
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, true);
    expect(el.classList.contains("jv-revelar-visible")).toBe(true);
    vista.unmount();
  });

  it("revela al instante sin animación cuando recibe foco antes de intersectar", () => {
    const hijos = [h("span", { key: 0 }, "contenido")];
    const vista = montar({ grupo: true }, hijos);
    const el = vista.element as HTMLElement;
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");

    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(el.classList.contains("jv-revelar")).toBe(false);
    expect(el.classList.contains("jv-revelar-grupo")).toBe(false);
    expect(el.classList.contains("jv-revelar-visible")).toBe(false);
    expect(observador.desconexiones).toBe(1);

    intersectar(observador, true);
    expect(el.classList.contains("jv-revelar")).toBe(false);
    expect(el.classList.contains("jv-revelar-visible")).toBe(false);
    expect(observador.desconexiones).toBe(1);
    vista.unmount();
  });

  it("desconecta al desmontar antes de intersectar e ignora foco posterior", () => {
    const vista = montar();
    const el = vista.element as HTMLElement;
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    expect(observador.observados).toEqual([el]);

    vista.unmount();
    expect(observador.desconexiones).toBe(1);
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(el.classList.contains("jv-revelar-visible")).toBe(false);
    expect(observador.desconexiones).toBe(1);
  });

  it("con movimiento reducido no arma clases ni observador y tolera foco", () => {
    simularMatchMedia(true);
    const vista = montar({ grupo: true }, [h("span", { key: 0 }, "contenido")]);
    const el = vista.element as HTMLElement;
    expect(el.classList.contains("jv-revelar")).toBe(false);
    expect(el.classList.contains("jv-revelar-grupo")).toBe(false);
    expect(observadores).toHaveLength(0);
    expect(() => el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }))).not.toThrow();
    expect(el.className).toBe("");
    vista.unmount();
  });

  it("sin IntersectionObserver deja el contenido visible y no falla", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const vista = montar({ grupo: true }, [h("span", { key: 0 }, "contenido")]);
    const el = vista.element as HTMLElement;
    expect(el.classList.contains("jv-revelar")).toBe(false);
    expect(el.classList.contains("jv-revelar-grupo")).toBe(false);
    expect(observadores).toHaveLength(0);
    expect(() => vista.unmount()).not.toThrow();
  });
});

describe("duracionTransicionVista", () => {
  it("usa 340 ms de entrada y 170 ms de salida entre vistas sin juego ni movimiento reducido", () => {
    expect(duracionTransicionVista("inicio", "progreso", false)).toEqual({ enter: 340, leave: 170 });
    expect(duracionTransicionVista("configuracion", "inicio", false)).toEqual({ enter: 340, leave: 170 });
  });

  it("anula la duración cuando el destino es juego", () => {
    expect(duracionTransicionVista("juego", "inicio", false)).toEqual({ enter: 0, leave: 0 });
  });

  it("anula la duración cuando el origen es juego", () => {
    expect(duracionTransicionVista("inicio", "juego", false)).toEqual({ enter: 0, leave: 0 });
  });

  it("anula la duración con movimiento reducido", () => {
    expect(duracionTransicionVista("academia", "inicio", true)).toEqual({ enter: 0, leave: 0 });
    expect(duracionTransicionVista("juego", "juego", true)).toEqual({ enter: 0, leave: 0 });
  });
});

interface EtiquetaApertura {
  readonly texto: string;
  readonly clases: readonly string[];
}

function extraerEtiquetasApertura(fuente: string): EtiquetaApertura[] {
  const etiquetas: EtiquetaApertura[] = [];
  const receptor = /<(div|section|ul|ol|header|article|aside|nav|p|dl)\b(?:"[^"]*"|'[^']*'|[^'">])*>/g;
  for (const coincidencia of fuente.matchAll(receptor)) {
    const texto = coincidencia[0];
    const clases = [...texto.matchAll(/\sclass="([^"]*)"/g)].flatMap((clase) =>
      (clase[1] ?? "").split(/\s+/).filter(Boolean),
    );
    etiquetas.push({ texto, clases });
  }
  return etiquetas;
}

const CLASES_FONDO: readonly string[] = [
  "hero-escena",
  "escena-ambiental",
  "vista-configuracion-escena",
  "vista-juego-escena",
  "academia-escena",
  "vista-progreso-escena",
  "inicio-biblioteca-escena",
];

describe("guardas estáticas de movimiento", () => {
  const tema = readFileSync("src/interfaz/tema.css", "utf8");
  const app = readFileSync("src/interfaz/app/App.vue", "utf8");
  const vistaConfiguracion = readFileSync("src/interfaz/app/VistaConfiguracion.vue", "utf8");
  const vistaInicio = readFileSync("src/interfaz/inicio/VistaInicio.vue", "utf8");
  const vistaJuego = readFileSync("src/interfaz/juego/VistaJuego.vue", "utf8");
  const academia = readFileSync("src/interfaz/academia/Academia.vue", "utf8");
  const indiceAcademia = readFileSync("src/interfaz/academia/IndiceAcademia.vue", "utf8");
  const lecturaLeccion = readFileSync("src/interfaz/academia/LecturaLeccion.vue", "utf8");
  const tallerLeccion = readFileSync("src/interfaz/academia/TallerLeccion.vue", "utf8");
  const progreso = readFileSync("src/interfaz/progreso/VistaProgreso.vue", "utf8");
  const previa = readFileSync("src/interfaz/preparacion/PreviaPartida.vue", "utf8");
  const paquete = JSON.parse(readFileSync("package.json", "utf8")) as {
    dependencies?: Record<string, string>;
  };

  it("tema.css anima solo contenedores de contenido y nunca raíces de vista", () => {
    expect(tema).toContain(".jv-revelar");
    expect(tema).toContain(".jv-revelar-grupo");
    expect(tema).toContain("@keyframes jv-revelar-oleada");
    expect(tema).toContain("var(--jv-dur-panel)");
    expect(tema).toContain("var(--jv-curva)");
    expect(tema).toContain(".vista-seccion-enter-active .movimiento-vista");
    expect(tema).toContain(".vista-seccion-leave-active .movimiento-vista");
    expect(tema).toContain(".vista-seccion-enter-from .movimiento-vista");
    expect(tema).toContain(".vista-seccion-leave-to .movimiento-vista");
    expect(tema).not.toMatch(/\.vista-seccion-(?:enter-active|leave-active)\s*\{/);
    expect(tema).not.toContain(".vista-seccion-enter-from {");
    expect(tema).not.toContain(".vista-seccion-leave-to {");
    expect(tema).not.toContain(".vista-juego.vista-seccion-");
    expect(tema).not.toMatch(/\.vista-seccion-(?:enter-from|leave-to)(?!\s+\.movimiento-vista)/);
    expect(tema).not.toMatch(/\.jv-revelar-grupo[^{}]*\{[^{}]*transition/);
    expect(tema).toMatch(
      /\.vista-seccion-enter-active :is\(\.escena-ambiental, \.hero-escena, \.inicio-biblioteca-escena\),\s*\.vista-seccion-leave-active :is\(\.escena-ambiental, \.hero-escena, \.inicio-biblioteca-escena\) \{\s*transition: none;/,
    );

    const reducido = tema.slice(tema.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducido).toContain(".jv-revelar:not(.jv-revelar-visible)");
    expect(reducido).toContain(".vista-seccion-enter-from .movimiento-vista");
    expect(reducido).toContain(".vista-seccion-leave-to .movimiento-vista");
    expect(reducido).toContain("animation: none");
  });

  it("App.vue usa Transition con duración explícita y no anima el tablero de juego", () => {
    const transition = app.match(/<Transition\b[^>]*>/)?.[0] ?? "";
    expect(transition).toContain('name="vista-seccion"');
    expect(transition).toContain('mode="out-in"');
    expect(transition).toContain(':duration="duracionMovimientoVista"');
    const juego = vistaJuego.match(/<section\b[^>]*class="vista-juego"[^>]*>/)?.[0] ?? "";
    expect(juego).not.toBe("");
    expect(juego).not.toContain("v-revelar");
    expect(juego).not.toContain("movimiento-vista");
    expect(app.match(/movimiento-vista/g) ?? []).toHaveLength(0);
    expect(vistaJuego.match(/movimiento-vista/g) ?? []).toHaveLength(0);
    expect(vistaInicio.match(/movimiento-vista/g) ?? []).toHaveLength(6);
    expect(vistaConfiguracion.match(/movimiento-vista/g) ?? []).toHaveLength(1);
    expect(
      (app.match(/movimiento-vista/g) ?? []).length +
        (vistaInicio.match(/movimiento-vista/g) ?? []).length +
        (vistaConfiguracion.match(/movimiento-vista/g) ?? []).length,
    ).toBe(7);
    expect(indiceAcademia.match(/movimiento-vista/g) ?? []).toHaveLength(1);
    expect(lecturaLeccion.match(/movimiento-vista/g) ?? []).toHaveLength(0);
    expect(tallerLeccion.match(/movimiento-vista/g) ?? []).toHaveLength(0);
    expect(progreso.match(/movimiento-vista/g) ?? []).toHaveLength(0);
  });

  it("los fondos de imagen permanecen hermanos de los contenedores movimiento-vista", () => {
    expect(vistaInicio).toMatch(
      /<div class="hero-escena" aria-hidden="true" \/>\s*<div class="hero-contenido contenedor movimiento-vista">/,
    );
    expect(vistaInicio).toMatch(
      /<div class="inicio-biblioteca-escena" aria-hidden="true" \/>\s*<div class="inicio-biblioteca-contenido movimiento-vista">/,
    );
    expect(vistaConfiguracion).toMatch(
      /<div class="vista-configuracion-escena escena-ambiental" aria-hidden="true" \/>\s*<div class="contenedor">/,
    );
    expect(vistaJuego).toMatch(
      /<div class="vista-juego-escena escena-ambiental" aria-hidden="true" \/>\s*<div class="contenedor">/,
    );
    expect(academia).toMatch(
      /<div class="academia-escena escena-ambiental" aria-hidden="true" \/>\s*<div class="contenedor academia-contenido">/,
    );
    expect(progreso).toMatch(
      /<div class="vista-progreso-escena escena-ambiental" aria-hidden="true" \/>\s*<div class="contenedor vista-progreso-contenido">/,
    );
  });

  it("CabeceraSeccion de Configuración, Academia y Progreso aparece sin animación", () => {
    for (const fuente of [vistaConfiguracion, indiceAcademia, progreso]) {
      for (const etiqueta of fuente.match(/<CabeceraSeccion\b[^>]*>/g) ?? []) {
        expect(etiqueta).not.toContain("v-revelar");
        expect(etiqueta).not.toContain("movimiento-vista");
      }
    }
    expect(vistaConfiguracion).toMatch(/<div class="contenedor">\s*<CabeceraSeccion\b/);
    expect(vistaConfiguracion).not.toMatch(
      /<div class="vista-configuracion-escena escena-ambiental" aria-hidden="true" \/>\s*<div class="contenedor movimiento-vista">/,
    );
    expect(vistaConfiguracion).toMatch(/<PreparacionPartida\b[^>]*class="movimiento-vista"[^>]*>/);
    expect(academia).toMatch(
      /<div class="contenedor academia-contenido">\s*<template v-if="!leccion">\s*<IndiceAcademia\b/,
    );
    expect(indiceAcademia).toMatch(/<template>\s*<CabeceraSeccion\b/);
    expect(indiceAcademia).toMatch(
      /<section class="indice movimiento-vista" :aria-label="texto\('academia\.indice'\)">/,
    );
    expect(progreso).toMatch(/<div class="contenedor vista-progreso-contenido">\s*<CabeceraSeccion\b/);
    expect(progreso).toContain('<div v-if="historial.length === 0" v-revelar class="vacio panel">');
  });

  it("la pantalla de juego anima elementos y deja estáticos fondo, área de juego y tablero", () => {
    expect(vistaJuego).toContain('<header v-revelar class="arena-cabecera">');
    expect(vistaJuego).toContain('<div v-revelar.grupo class="arena-columna arena-columna-izq">');
    expect(vistaJuego).toContain('<div v-revelar.grupo class="arena-columna arena-columna-der">');
    const vitrinaArena = vistaJuego.match(/<VitrinaLogros\b[^>]*class="vitrina-arena"[^>]*>/)?.[0] ?? "";
    expect(vitrinaArena).not.toBe("");
    expect(vitrinaArena).toContain("v-revelar");
    expect(vistaJuego).not.toMatch(/<TableroAjedrez\b[^>]*(?:v-revelar|movimiento-vista)/);
    expect(vistaJuego).toContain('<div class="mesa-juego">');
    expect(vistaJuego).toContain('<div class="mesa-tablero">');

    const protegidas = new Set([
      "vista-juego",
      "arena",
      "arena-disposicion",
      "mesa-juego",
      "mesa-tablero",
      "estado-turno",
      "serie",
      "mensaje-ayuda",
      "error-ia",
    ]);
    for (const { texto, clases } of extraerEtiquetasApertura(vistaJuego)) {
      if (!/\bv-revelar\b/.test(texto) && !clases.includes("movimiento-vista")) continue;
      for (const clase of clases) {
        expect(protegidas.has(clase), `VistaJuego.vue: ${texto}`).toBe(false);
      }
    }
  });

  it("ninguna etiqueta revelada o animada contiene fondos ni combina ambas clases", () => {
    for (const ruta of [
      "src/interfaz/app/App.vue",
      "src/interfaz/app/VistaConfiguracion.vue",
      "src/interfaz/inicio/VistaInicio.vue",
      "src/interfaz/juego/VistaJuego.vue",
      "src/interfaz/academia/Academia.vue",
      "src/interfaz/academia/IndiceAcademia.vue",
      "src/interfaz/academia/LecturaLeccion.vue",
      "src/interfaz/academia/TallerLeccion.vue",
      "src/interfaz/progreso/VistaProgreso.vue",
      "src/interfaz/progreso/ProgresoCondecoraciones.vue",
      "src/interfaz/progreso/ProgresoHistorial.vue",
    ]) {
      const fuente = readFileSync(ruta, "utf8");
      for (const { texto, clases } of extraerEtiquetasApertura(fuente)) {
        const revela = /\bv-revelar\b/.test(texto);
        const movimiento = clases.includes("movimiento-vista");
        if (!revela && !movimiento) continue;
        expect(
          clases.some((clase) => CLASES_FONDO.includes(clase)),
          `${ruta}: ${texto}`,
        ).toBe(false);
        expect(revela && movimiento, `${ruta}: ${texto}`).toBe(false);
      }
    }
  });

  it("IndiceAcademia.vue escalona el catálogo y TallerLeccion.vue no revela el taller", () => {
    const taller = tallerLeccion.match(/<section\b[^>]*class="taller[^"]*"[^>]*>/)?.[0] ?? "";
    expect(taller).not.toBe("");
    expect(taller).not.toContain("v-revelar");
    const catalogo = indiceAcademia.match(/<ul\b[^>]*class="catalogo"[^>]*>/)?.[0] ?? "";
    expect(catalogo).toContain("v-revelar.grupo");
  });

  it("PreviaPartida.vue no revela el resumen y package.json solo depende de vue", () => {
    const resumen = previa.match(/<fieldset\b[^>]*class="[^"]*\bresumen\b[^"]*"[^>]*>/)?.[0] ?? "";
    expect(resumen).not.toBe("");
    expect(resumen).not.toContain("v-revelar");
    expect(Object.keys(paquete.dependencies ?? {})).toEqual(["vue"]);
  });
});

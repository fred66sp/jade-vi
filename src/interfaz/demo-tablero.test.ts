// @vitest-environment jsdom
/**
 * Guiones de demostración de los tableros de muestra y componente TableroDemo:
 * legalidad, determinismo, ritmos desincronizados, pausa y movimiento reducido.
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import {
  aplicarMovimiento,
  type Bando,
  crearEstadoInicial,
  VARIANTES,
  type VarianteId,
} from "../motor/index.ts";
import {
  crearDemostracion,
  GUIONES_DEMO,
  RITMO_CONFIGURACION,
  RITMOS_DEMO,
  type RitmoDemo,
} from "./demo-tablero.ts";
import TableroAjedrez from "./juego/TableroAjedrez.vue";
import TableroDemo from "./juego/TableroDemo.vue";

interface ObservadorFalso {
  readonly callback: IntersectionObserverCallback;
  readonly observados: Element[];
  desconexiones: number;
}

let observadores: ObservadorFalso[] = [];
let descriptorMatchMedia: PropertyDescriptor | undefined;

class IntersectionObserverSimulado implements ObservadorFalso {
  readonly observados: Element[] = [];
  desconexiones = 0;

  constructor(readonly callback: IntersectionObserverCallback) {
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

function montarDemo(
  props: { variante?: VarianteId; orientacion?: Bando; ritmo?: RitmoDemo | null } = {},
): VueWrapper {
  return mount(TableroDemo, {
    props: { variante: "imperial", ...props },
    attachTo: document.body,
  });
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
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", IntersectionObserverSimulado);
  simularMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  if (descriptorMatchMedia) Object.defineProperty(window, "matchMedia", descriptorMatchMedia);
  else Reflect.deleteProperty(window, "matchMedia");
  observadores = [];
  document.body.innerHTML = "";
});

describe("guiones de demostración", () => {
  it("todas las variantes tienen un guion legal, no terminado y determinista", () => {
    for (const variante of Object.keys(VARIANTES) as VarianteId[]) {
      const guion = GUIONES_DEMO[variante];
      expect(guion.length).toBeGreaterThanOrEqual(4);
      const demo = crearDemostracion(variante);
      expect(demo.estados).toHaveLength(guion.length + 1);
      expect(demo.movimientos).toHaveLength(guion.length + 1);
      expect(demo.estados[0]).toEqual(crearEstadoInicial(variante));
      expect(demo.movimientos[0]).toBeNull();
      let estado = crearEstadoInicial(variante);
      guion.forEach((movimiento, indice) => {
        const resultado = aplicarMovimiento(estado, movimiento);
        expect(resultado.ok, `${variante} jugada ${indice + 1}`).toBe(true);
        if (!resultado.ok) throw new Error("Jugada de demostración ilegal");
        estado = resultado.estado;
        expect(demo.estados[indice + 1]).toEqual(estado);
        expect(demo.movimientos[indice + 1]).toEqual(movimiento);
      });
      expect(estado.terminacion).toBeNull();
      expect(estado.historial).toHaveLength(guion.length);
      expect(JSON.stringify(crearDemostracion(variante))).toBe(JSON.stringify(demo));
    }
  });

  it("cada variante tiene cadencia y desfase propios, claramente distintos entre sí", () => {
    const ritmos = Object.values(RITMOS_DEMO);
    expect(ritmos).toHaveLength(3);
    expect(new Set(ritmos.map((ritmo) => ritmo.intervaloMs)).size).toBe(3);
    expect(new Set(ritmos.map((ritmo) => ritmo.pausaMs)).size).toBe(3);
    expect(new Set(ritmos.map((ritmo) => ritmo.desfaseMs)).size).toBe(3);
    const intervalos = ritmos.map((ritmo) => ritmo.intervaloMs);
    expect(Math.min(...intervalos)).toBeGreaterThanOrEqual(1800);
    expect(Math.max(...intervalos) / Math.min(...intervalos)).toBeGreaterThanOrEqual(1.5);
    for (const ritmo of ritmos) {
      expect(ritmo.pausaMs).toBeGreaterThan(ritmo.intervaloMs);
      expect(ritmo.desfaseMs).toBeGreaterThanOrEqual(0);
    }
    expect(RITMO_CONFIGURACION).toEqual({ intervaloMs: 1800, pausaMs: 3000, desfaseMs: 0 });
  });
});

describe("TableroDemo", () => {
  it("reproduce el guion solo cuando es visible, pausa al final y vuelve al inicio", async () => {
    const vista = montarDemo({ variante: "imperial" });
    const tablero = () => vista.findComponent(TableroAjedrez);
    const demo = crearDemostracion("imperial");
    const ritmo = RITMOS_DEMO.imperial;
    const esperaInicial = ritmo.intervaloMs + ritmo.desfaseMs;
    expect(tablero().props("estado")).toEqual(demo.estados[0]);
    expect(tablero().props("ultimoMovimiento")).toBeNull();
    expect(tablero().props("animar")).toBe(false);
    expect(tablero().props("soloLectura")).toBe(true);
    expect(tablero().props("compacto")).toBe(true);
    expect(observadores).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(esperaInicial * 2);
    expect(tablero().props("ultimoMovimiento")).toBeNull();

    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, true);
    await vi.advanceTimersByTimeAsync(esperaInicial - 1);
    expect(tablero().props("ultimoMovimiento")).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[1]);
    expect(tablero().props("ultimoMovimiento")).toEqual(demo.movimientos[1]);
    expect(tablero().props("animar")).toBe(true);

    for (let indice = 2; indice < demo.estados.length; indice += 1) {
      await vi.advanceTimersByTimeAsync(ritmo.intervaloMs);
      await nextTick();
      expect(tablero().props("estado")).toEqual(demo.estados[indice]);
    }

    await vi.advanceTimersByTimeAsync(ritmo.pausaMs - 1);
    expect(tablero().props("estado")).toEqual(demo.estados.at(-1));
    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[0]);
    expect(tablero().props("ultimoMovimiento")).toBeNull();
    expect(tablero().props("animar")).toBe(false);

    await vi.advanceTimersByTimeAsync(ritmo.intervaloMs);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[1]);
    vista.unmount();
  });

  it("desincroniza los tres tableros de la portada con cadencia y desfase distintos", async () => {
    const imperial = montarDemo({ variante: "imperial" });
    const caballeria = montarDemo({ variante: "caballeria" });
    const losAlamos = montarDemo({ variante: "los-alamos" });
    const tablero = (vista: VueWrapper) => vista.findComponent(TableroAjedrez);
    const demos = {
      imperial: crearDemostracion("imperial"),
      caballeria: crearDemostracion("caballeria"),
      losAlamos: crearDemostracion("los-alamos"),
    };
    const [obsImperial, obsCaballeria, obsLosAlamos] = observadores;
    if (!obsImperial || !obsCaballeria || !obsLosAlamos) throw new Error("faltan observadores");
    intersectar(obsImperial, true);
    intersectar(obsCaballeria, true);
    intersectar(obsLosAlamos, true);

    const primeraImperial = RITMOS_DEMO.imperial.intervaloMs + RITMOS_DEMO.imperial.desfaseMs;
    const primeraCaballeria = RITMOS_DEMO.caballeria.intervaloMs + RITMOS_DEMO.caballeria.desfaseMs;
    const primeraLosAlamos = RITMOS_DEMO["los-alamos"].intervaloMs + RITMOS_DEMO["los-alamos"].desfaseMs;

    await vi.advanceTimersByTimeAsync(primeraImperial);
    await nextTick();
    expect(tablero(imperial).props("estado")).toEqual(demos.imperial.estados[1]);
    expect(tablero(caballeria).props("estado")).toEqual(demos.caballeria.estados[0]);
    expect(tablero(losAlamos).props("estado")).toEqual(demos.losAlamos.estados[0]);

    await vi.advanceTimersByTimeAsync(primeraCaballeria - primeraImperial);
    await nextTick();
    expect(tablero(caballeria).props("estado")).toEqual(demos.caballeria.estados[1]);
    expect(tablero(losAlamos).props("estado")).toEqual(demos.losAlamos.estados[0]);

    await vi.advanceTimersByTimeAsync(primeraLosAlamos - primeraCaballeria);
    await nextTick();
    expect(tablero(losAlamos).props("estado")).toEqual(demos.losAlamos.estados[1]);

    imperial.unmount();
    caballeria.unmount();
    losAlamos.unmount();
  });

  it("acepta un ritmo propio como el de Configuración sin aplicar desfase de portada", async () => {
    const vista = montarDemo({ variante: "los-alamos", ritmo: RITMO_CONFIGURACION });
    const tablero = () => vista.findComponent(TableroAjedrez);
    const demo = crearDemostracion("los-alamos");
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, true);
    await vi.advanceTimersByTimeAsync(RITMO_CONFIGURACION.intervaloMs - 1);
    expect(tablero().props("ultimoMovimiento")).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[1]);
    await vi.advanceTimersByTimeAsync(RITMO_CONFIGURACION.intervaloMs);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[2]);
    vista.unmount();
  });

  it("pausa al salir de pantalla y reanuda desde el mismo punto al volver", async () => {
    const vista = montarDemo({ variante: "caballeria" });
    const tablero = () => vista.findComponent(TableroAjedrez);
    const demo = crearDemostracion("caballeria");
    const ritmo = RITMOS_DEMO.caballeria;
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, true);
    await vi.advanceTimersByTimeAsync(ritmo.intervaloMs + ritmo.desfaseMs);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[1]);

    intersectar(observador, false);
    await vi.advanceTimersByTimeAsync(ritmo.intervaloMs * 4);
    expect(tablero().props("estado")).toEqual(demo.estados[1]);

    intersectar(observador, true);
    await vi.advanceTimersByTimeAsync(ritmo.intervaloMs);
    await nextTick();
    expect(tablero().props("estado")).toEqual(demo.estados[2]);
    vista.unmount();
  });

  it("reinicia la secuencia y el desfase al cambiar la variante", async () => {
    const vista = montarDemo({ variante: "imperial" });
    const tablero = () => vista.findComponent(TableroAjedrez);
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, true);
    await vi.advanceTimersByTimeAsync(RITMOS_DEMO.imperial.intervaloMs);
    await nextTick();
    expect(tablero().props("estado")).toEqual(crearDemostracion("imperial").estados[1]);

    await vista.setProps({ variante: "los-alamos" });
    await nextTick();
    const nueva = crearDemostracion("los-alamos");
    const ritmo = RITMOS_DEMO["los-alamos"];
    expect(tablero().props("estado")).toEqual(nueva.estados[0]);
    expect(tablero().props("ultimoMovimiento")).toBeNull();

    await vi.advanceTimersByTimeAsync(ritmo.intervaloMs + ritmo.desfaseMs - 1);
    expect(tablero().props("estado")).toEqual(nueva.estados[0]);
    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(tablero().props("estado")).toEqual(nueva.estados[1]);
    expect(tablero().props("ultimoMovimiento")).toEqual(nueva.movimientos[1]);
    vista.unmount();
  });

  it("con movimiento reducido queda estático, sin observador ni temporizador", async () => {
    simularMatchMedia(true);
    const vista = montarDemo({ variante: "imperial" });
    const tablero = vista.findComponent(TableroAjedrez);
    expect(observadores).toHaveLength(0);
    expect(tablero.props("estado")).toEqual(crearEstadoInicial("imperial"));
    await vi.advanceTimersByTimeAsync(RITMOS_DEMO.imperial.intervaloMs * 4);
    expect(tablero.props("estado")).toEqual(crearEstadoInicial("imperial"));
    expect(tablero.props("ultimoMovimiento")).toBeNull();
    vista.unmount();
  });

  it("sin IntersectionObserver deja el estado inicial y desconecta al desmontar", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const sinIo = montarDemo({ variante: "caballeria" });
    expect(observadores).toHaveLength(0);
    expect(sinIo.findComponent(TableroAjedrez).props("estado")).toEqual(crearEstadoInicial("caballeria"));
    sinIo.unmount();

    vi.stubGlobal("IntersectionObserver", IntersectionObserverSimulado);
    const vista = montarDemo({ variante: "imperial" });
    const observador = observadores[0];
    if (!observador) throw new Error("falta el observador");
    intersectar(observador, true);
    await vi.advanceTimersByTimeAsync(RITMOS_DEMO.imperial.intervaloMs);
    vista.unmount();
    expect(observador.desconexiones).toBe(1);
    await vi.advanceTimersByTimeAsync(RITMOS_DEMO.imperial.intervaloMs * 2);
    expect(vi.getTimerCount()).toBe(0);
  });
});

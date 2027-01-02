// @vitest-environment jsdom
/**
 * Transición de escenas día/noche: fundido cruzado de opacidad de 600 ms con
 * encuadre heredado, destino decodificado, disponibilidad en fallos y vistas
 * montadas durante la carga o el fundido, inversión sin saltos, movimiento
 * reducido y seguimiento del tema del sistema.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cargarImagenDecodificada,
  crearGestorEscenas,
  DURACION_ESCENA_MS,
  type GestorEscenas,
  IMAGENES_ESCENA,
  observarTemaSistema,
  temaEfectivo,
} from "./escena-tema.ts";

interface Diferida {
  readonly promise: Promise<void>;
  readonly resolver: () => void;
  readonly rechazar: (error: Error) => void;
}

function diferida(): Diferida {
  let resolver: () => void = () => undefined;
  let rechazar: (error: Error) => void = () => undefined;
  const promise = new Promise<void>((res, rej) => {
    resolver = res;
    rechazar = rej;
  });
  return { promise, resolver, rechazar };
}

async function asentarPromesas(): Promise<void> {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
}

function capas(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".escena-tema-capa"));
}

function crearGestor(
  cargarImagen: (url: string) => Promise<void>,
  opciones: { readonly temaInicial?: "light" | "dark"; readonly reducido?: boolean } = {},
): GestorEscenas {
  return crearGestorEscenas({
    temaInicial: opciones.temaInicial ?? "dark",
    cargarImagen,
    movimientoReducido: () => opciones.reducido === true,
    documento: document,
  });
}

function aplicarTema(tema: "light" | "dark"): () => void {
  return () => {
    document.documentElement.dataset.theme = tema;
  };
}

const URLS_LIGHT = [
  IMAGENES_ESCENA.portada.light,
  IMAGENES_ESCENA.biblioteca.light,
  IMAGENES_ESCENA.honores.light,
  IMAGENES_ESCENA.duelo.light,
];

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML =
    '<div class="hero-escena" aria-hidden="true"></div>' +
    '<div class="inicio-biblioteca-escena" aria-hidden="true"></div>';
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  delete document.documentElement.dataset.theme;
  document.documentElement.removeAttribute("style");
});

describe("transición de escenas de tema", () => {
  it("conserva la escena anterior durante la decodificación y funde 600 ms al estar lista", async () => {
    const pendientes = new Map<string, Diferida>();
    const urls: string[] = [];
    const gestor = crearGestor((url) => {
      urls.push(url);
      const d = diferida();
      pendientes.set(url, d);
      return d.promise;
    });

    gestor.cambiarTema("light", aplicarTema("light"));

    expect(DURACION_ESCENA_MS).toBe(600);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(urls.slice().sort()).toEqual(URLS_LIGHT.slice().sort());
    expect(capas()).toHaveLength(0);
    expect(document.documentElement.style.getPropertyValue("--jv-escena-portada")).toContain(
      "portada-v3-noche.webp",
    );
    expect(document.documentElement.style.getPropertyValue("--jv-escena-duelo")).toContain(
      "camara-estrategia-noche.webp",
    );
    expect(gestor.temaVisible).toBe("dark");

    for (const pendiente of pendientes.values()) pendiente.resolver();
    await asentarPromesas();

    expect(document.documentElement.style.getPropertyValue("--jv-escena-portada")).toBe("");
    expect(gestor.temaVisible).toBe("light");
    expect(capas()).toHaveLength(2);
    for (const capa of capas()) {
      expect(capa.style.backgroundImage).toContain("-noche.webp");
      expect(capa.style.opacity).toBe("0");
      expect(capa.classList.contains("escena-tema-capa-saliendo")).toBe(true);
    }

    await vi.advanceTimersByTimeAsync(599);
    expect(capas()).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("light");
  });

  it("ante un fallo mantiene la escena anterior en vistas nuevas y permite reintentar", async () => {
    const pendientes: Diferida[] = [];
    const gestor = crearGestor(() => {
      const d = diferida();
      pendientes.push(d);
      return d.promise;
    });

    gestor.cambiarTema("light", aplicarTema("light"));
    expect(pendientes).toHaveLength(4);
    for (const pendiente of pendientes) pendiente.rechazar(new Error("sin red"));
    await asentarPromesas();

    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.style.getPropertyValue("--jv-escena-honores")).toContain(
      "sala-honores-noche.webp",
    );

    const nueva = document.createElement("div");
    nueva.className = "vista-progreso-escena escena-ambiental";
    document.body.appendChild(nueva);

    pendientes.length = 0;
    gestor.cambiarTema("light", aplicarTema("light"));
    expect(pendientes).toHaveLength(4);
    for (const pendiente of pendientes) pendiente.resolver();
    await asentarPromesas();

    expect(capas()).toHaveLength(3);
    expect(nueva.querySelector<HTMLElement>(".escena-tema-capa")?.style.backgroundImage).toContain(
      "sala-honores-noche.webp",
    );
    expect(document.documentElement.style.getPropertyValue("--jv-escena-honores")).toBe("");
    for (const capa of capas()) expect(capa.classList.contains("escena-tema-capa-saliendo")).toBe(true);

    await vi.advanceTimersByTimeAsync(600);
    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("light");
  });

  it("incorpora al fundido una vista montada durante la carga sin adelantar el destino", async () => {
    const pendientes: Diferida[] = [];
    const gestor = crearGestor(() => {
      const d = diferida();
      pendientes.push(d);
      return d.promise;
    });

    gestor.cambiarTema("light", aplicarTema("light"));
    const nueva = document.createElement("div");
    nueva.className = "vista-juego-escena escena-ambiental";
    document.body.appendChild(nueva);
    expect(document.documentElement.style.getPropertyValue("--jv-escena-duelo")).toContain(
      "camara-estrategia-noche.webp",
    );

    for (const pendiente of pendientes) pendiente.resolver();
    await asentarPromesas();

    expect(capas()).toHaveLength(3);
    expect(nueva.querySelector<HTMLElement>(".escena-tema-capa")?.style.backgroundImage).toContain(
      "camara-estrategia-noche.webp",
    );
    expect(document.documentElement.style.getPropertyValue("--jv-escena-duelo")).toBe("");
    await vi.advanceTimersByTimeAsync(600);
    expect(capas()).toHaveLength(0);
  });

  it("un cambio rápido durante la carga cancela sin dejar capas huérfanas", async () => {
    const pendientes: Diferida[] = [];
    const gestor = crearGestor(() => {
      const d = diferida();
      pendientes.push(d);
      return d.promise;
    });

    gestor.cambiarTema("light", aplicarTema("light"));
    expect(document.documentElement.style.getPropertyValue("--jv-escena-portada")).toContain("noche.webp");
    gestor.cambiarTema("dark", aplicarTema("dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.getPropertyValue("--jv-escena-portada")).toBe("");
    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("dark");

    for (const pendiente of pendientes) pendiente.resolver();
    await asentarPromesas();
    expect(capas()).toHaveLength(0);

    gestor.cambiarTema("light", aplicarTema("light"));
    await asentarPromesas();
    expect(capas()).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(600);
    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("light");
  });

  it("un cambio rápido a mitad del fundido invierte la transición sin saltos", async () => {
    const pendientes: Diferida[] = [];
    const gestor = crearGestor(() => {
      const d = diferida();
      pendientes.push(d);
      return d.promise;
    });

    gestor.cambiarTema("light", aplicarTema("light"));
    for (const pendiente of pendientes) pendiente.resolver();
    await asentarPromesas();
    expect(capas()).toHaveLength(2);
    for (const capa of capas()) capa.style.opacity = "0.4";

    const opacidadesIniciales: string[] = [];
    const original = HTMLElement.prototype.getBoundingClientRect;
    const espia = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.classList.contains("escena-tema-capa")) opacidadesIniciales.push(this.style.opacity);
      return original.call(this);
    });

    gestor.cambiarTema("dark", aplicarTema("dark"));
    espia.mockRestore();

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(gestor.temaVisible).toBe("dark");
    expect(capas()).toHaveLength(2);
    expect(opacidadesIniciales).toEqual(["0.6", "0.6"]);
    for (const capa of capas()) {
      expect(capa.style.backgroundImage).toContain("-dia.webp");
      expect(capa.style.opacity).toBe("0");
      expect(capa.classList.contains("escena-tema-capa-saliendo")).toBe(true);
    }

    await vi.advanceTimersByTimeAsync(600);
    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("dark");
  });

  it("con movimiento reducido sustituye la escena sin fundido en cuanto está disponible", async () => {
    const gestor = crearGestor(async () => undefined, { reducido: true });
    gestor.cambiarTema("light", aplicarTema("light"));
    expect(document.documentElement.style.getPropertyValue("--jv-escena-portada")).toContain("noche.webp");
    await asentarPromesas();
    expect(document.documentElement.style.getPropertyValue("--jv-escena-portada")).toBe("");
    expect(capas()).toHaveLength(0);
    expect(gestor.temaVisible).toBe("light");
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("carga y tema del sistema", () => {
  it("espera la decodificación real de la imagen de destino", async () => {
    const decodificacion = diferida();
    const decode = vi.fn(() => decodificacion.promise);
    class ImagenFalsa {
      src = "";
      decode = decode;
    }
    vi.stubGlobal("Image", ImagenFalsa);
    let resuelta = false;
    void cargarImagenDecodificada("/art/escena.webp").then(() => {
      resuelta = true;
    });
    expect(decode).toHaveBeenCalledTimes(1);
    await asentarPromesas();
    expect(resuelta).toBe(false);
    decodificacion.resolver();
    await asentarPromesas();
    expect(resuelta).toBe(true);
  });

  it("deriva el tema efectivo de la apariencia y del sistema, y observa cambios del sistema", () => {
    expect(temaEfectivo("light", false)).toBe("light");
    expect(temaEfectivo("dark", true)).toBe("dark");
    expect(temaEfectivo("", true)).toBe("light");
    expect(temaEfectivo("", false)).toBe("dark");

    const manejadores: Array<() => void> = [];
    const removeEventListener = vi.fn();
    const media = {
      matches: false,
      addEventListener: (tipo: string, callback: () => void) => {
        if (tipo === "change") manejadores.push(callback);
      },
      removeEventListener,
    };
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => media),
    );
    const cambios = vi.fn();
    const limpiar = observarTemaSistema(cambios);
    expect(manejadores).toHaveLength(1);
    manejadores[0]?.();
    expect(cambios).toHaveBeenCalledTimes(1);
    limpiar();
    expect(removeEventListener).toHaveBeenCalledWith("change", manejadores[0]);
  });
});

describe("estilos y alcance de la transición", () => {
  it("hereda el encuadre idéntico, funde solo opacidad 600 ms y no anima el documento entero", () => {
    const css = readFileSync("src/interfaz/tema.css", "utf8");
    const app = readFileSync("src/interfaz/app/App.vue", "utf8");
    const inicio = css.indexOf(".escena-tema-capa {");
    expect(inicio).toBeGreaterThan(-1);
    const bloque = css.slice(inicio, css.indexOf("}", inicio) + 1);
    expect(bloque).toContain("position: absolute;");
    expect(bloque).toContain("inset: 0;");
    expect(bloque).toContain("pointer-events: none;");
    expect(bloque).toContain("background-position: inherit;");
    expect(bloque).toContain("background-size: inherit;");
    expect(bloque).toContain("background-repeat: inherit;");
    expect(bloque).toContain("background-origin: inherit;");
    expect(bloque).toContain("background-clip: inherit;");
    expect(bloque).toContain("background-attachment: inherit;");
    expect(bloque).toContain("opacity: 1;");
    expect(bloque).toContain("transition: opacity 600ms ease;");
    expect(bloque).not.toContain("--jv-dur-tema");
    expect(bloque).not.toMatch(/\b(?:width|height|top|left|margin|padding)\s*:/);
    expect(css).toContain(".escena-tema-capa.escena-tema-capa-saliendo {\n  opacity: 0;\n}");
    expect(css).toContain(".escena-ambiental::after");
    expect(css).not.toContain("::view-transition-old(root)");
    expect(css).not.toContain("::view-transition-new(root)");
    expect(app).not.toContain("startViewTransition");
    const reducido = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducido).toContain(".escena-tema-capa {\n    transition: none;\n  }");
  });
});

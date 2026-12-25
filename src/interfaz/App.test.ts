// @vitest-environment jsdom
/**
 * Pruebas de integración de la App de Jade VI: portada de diez bloques,
 * navegación, preparación, partida contra la máquina con gestor de IA,
 * persistencia y recuperación tras recarga, serie al mejor de tres, fallos
 * parciales de escritura, sonido, tema y vistas de Academia y Progreso.
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aplicarMovimientoHumano } from "../dominio/index.ts";
import { indiceDeCasilla } from "../motor/index.ts";
import App, {
  CIELOS_CABECERA,
  DURACION_CELEBRACION_MS,
  DURACION_RESPLANDOR_MS,
  RETRATO_PERSONAJE,
  RETRATO_RIVAL,
} from "./App.vue";

interface AppExpuesta {
  vista: string;
  partida: { id: string; estado: { historial: readonly unknown[] } } | null;
  serie: { ronda: number } | null;
  apariencia: string;
  aplicarApariencia(transicionar?: boolean): void;
  finalizarPartida(): void;
  empezarPartida(): void;
}

let wrapper: VueWrapper | null = null;
let fallarClave: string | null = null;

function crearAlmacenPrueba(): Storage {
  const datos = new Map<string, string>();
  return {
    get length() {
      return datos.size;
    },
    clear: () => {
      datos.clear();
    },
    getItem: (clave) => datos.get(clave) ?? null,
    key: (indice) => [...datos.keys()][indice] ?? null,
    removeItem: (clave) => {
      datos.delete(clave);
    },
    setItem: (clave, valor) => {
      if (fallarClave === clave) throw new Error("cuota llena");
      datos.set(clave, String(valor));
    },
  };
}

function montar(): VueWrapper {
  const montado = mount(App, { attachTo: document.body });
  wrapper = montado;
  return montado;
}

function expuesta(actual: VueWrapper): AppExpuesta {
  return actual.vm as unknown as AppExpuesta;
}

async function asentar(veces = 12): Promise<void> {
  for (let i = 0; i < veces; i += 1) {
    await new Promise((resolver) => setTimeout(resolver, 0));
  }
}

function sembrarPreferencias(cambios: Record<string, unknown> = {}): void {
  const datos = {
    apariencia: "",
    sonido: false,
    nivel: "principiante",
    modo: "clasica",
    variante: "imperial",
    color: "blancas",
    ayudas: true,
    personaje: "estratega",
    ...cambios,
  };
  window.localStorage.setItem("jade-vi.preferencias", JSON.stringify({ version: 1, datos }));
}

function leerRegistro(clave: string): { version: number; datos: unknown } | null {
  const texto = window.localStorage.getItem(clave);
  if (!texto) return null;
  return JSON.parse(texto) as { version: number; datos: unknown };
}

function longitudHistorialGuardado(): number {
  const registro = leerRegistro("jade-vi.historial");
  return Array.isArray(registro?.datos) ? (registro.datos as unknown[]).length : 0;
}

function botonTexto(
  app: VueWrapper,
  texto: string,
  contenedor = "",
): ReturnType<VueWrapper["findAll"]>[number] | undefined {
  const raiz = contenedor ? app.get(contenedor) : app;
  return raiz.findAll("button").find((boton) => boton.text().includes(texto));
}

async function irA(app: VueWrapper, texto: string): Promise<void> {
  const boton = app.findAll(".nav-boton").find((opcion) => opcion.text().includes(texto));
  if (!boton) throw new Error(`No existe la navegación ${texto}`);
  await boton.trigger("click");
}

async function jugarCasilla(app: VueWrapper, desde: string, hasta: string): Promise<void> {
  await app.get(`.boton-casilla[data-casilla="${desde}"]`).trigger("click");
  await app.get(`.boton-casilla[data-casilla="${hasta}"]`).trigger("click");
}

beforeEach(() => {
  fallarClave = null;
  Object.defineProperty(window, "localStorage", {
    value: crearAlmacenPrueba(),
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  fallarClave = null;
  delete document.documentElement.dataset.theme;
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.clearAllTimers();
});

describe("portada de Jade VI", () => {
  it("muestra marca, navegación, título, variante y las cinco cifras reales", () => {
    sembrarPreferencias();
    const app = montar();
    expect(app.get(".marca-imagen").attributes("src")).toBe("/art/jade-vi/emblema.webp");
    expect(app.get(".marca-imagen").attributes("alt")).toContain("Jade VI");
    expect(app.get(".marca-imagen").attributes("fetchpriority")).toBe("high");
    expect(app.get(".marca-imagen").attributes("decoding")).toBe("async");
    expect(CIELOS_CABECERA).toHaveLength(5);
    expect(new Set(CIELOS_CABECERA).size).toBe(5);
    expect(CIELOS_CABECERA).toContain(app.get(".cabecera-sky").attributes("src"));
    expect(app.get(".pie-arte").attributes("src")).toBe("/art/jade-vi/footer.webp");
    expect(app.get(".pie-arte").attributes("width")).toBe("1600");
    expect(app.get(".pie-arte").attributes("height")).toBe("533");
    expect(app.get(".pie-arte").attributes("loading")).toBe("lazy");
    expect(app.get("#titulo-inicio").text()).toBe("La estrategia nace en el tablero de jade.");
    expect(app.get(".hero-texto .etiqueta").text()).toBe("Capítulo I · El palacio de jade");

    const navegacion = app.findAll(".nav-boton");
    expect(navegacion).toHaveLength(5);
    expect(navegacion.map((boton) => boton.text())).toEqual([
      "Inicio",
      "Jugar",
      "Academia",
      "Progreso",
      "Configuración",
    ]);
    expect(navegacion[0]?.attributes("aria-current")).toBe("page");

    const indicadores = app.get(".hero-indicadores");
    expect(indicadores.attributes("aria-label")).toBe("El palacio en cifras");
    expect(indicadores.findAll(".hero-indicador-cifra").map((item) => item.text())).toEqual([
      "5",
      "5",
      "4",
      "4",
      "8",
    ]);
    expect(app.findAll(".rejilla-modos .tarjeta.modo .modo-nombre").map((item) => item.text())).toEqual([
      "Clásica",
      "Rápida",
      "Mejor de tres",
      "Entrenamiento",
    ]);
    expect(app.get(".como-jugar").findAll("ol li")).toHaveLength(3);
    expect(app.get(".hero-variante").text()).toContain("Imperial");
    expect(app.get(".hero-variante").text()).toContain("Blancas");
    expect(app.find(".hero-tablero .tablero.compacto").exists()).toBe(true);
    expect(app.get('[aria-live="polite"]').classes()).toContain("sr-only");
  });

  it("presenta las cinco personalidades, los cinco rivales y las cuatro portadas de Academia", () => {
    sembrarPreferencias();
    const app = montar();
    const personajes = app.get(".protagonistas-panel.personalidades");
    expect(personajes.findAll(".protagonista")).toHaveLength(5);
    expect(personajes.findAll(".protagonista-retrato").map((img) => img.attributes("src"))).toEqual([
      "/art/jade-vi/retratos/estratega.webp",
      "/art/jade-vi/retratos/ingeniera.webp",
      "/art/jade-vi/retratos/profesor.webp",
      "/art/jade-vi/retratos/aristocrata.webp",
      "/art/jade-vi/retratos/capitan.webp",
    ]);
    expect(personajes.findAll(".protagonista-nombre").map((item) => item.text())).toEqual([
      "El Estratega",
      "La Ingeniera",
      "El Profesor",
      "La Aristócrata",
      "El Capitán",
    ]);
    expect(personajes.findAll(".protagonista.seleccionado")).toHaveLength(1);
    expect(personajes.get(".protagonista.seleccionado .protagonista-nombre").text()).toBe("El Estratega");

    const adversarios = app.get(".protagonistas-panel.adversarios");
    expect(adversarios.findAll(".protagonista")).toHaveLength(5);
    expect(adversarios.findAll(".protagonista-retrato").map((img) => img.attributes("src"))).toEqual([
      "/art/jade-vi/retratos/aprendiz.webp",
      "/art/jade-vi/retratos/erudito.webp",
      "/art/jade-vi/retratos/general.webp",
      "/art/jade-vi/retratos/emperador.webp",
      "/art/jade-vi/retratos/emperatriz.webp",
    ]);
    expect(adversarios.findAll(".protagonista-nivel").map((item) => item.text())).toEqual([
      "Principiante",
      "Fácil",
      "Normal",
      "Difícil",
      "Experto",
    ]);
    expect(adversarios.findAll(".protagonista.seleccionado")).toHaveLength(1);

    const tratados = app.findAll(".inicio-tratado");
    expect(tratados).toHaveLength(4);
    expect(tratados.map((tratado) => tratado.get("img").attributes("src"))).toEqual([
      "/art/jade-vi/academia-tablero-y-piezas.webp",
      "/art/jade-vi/academia-desarrollo-y-centro.webp",
      "/art/jade-vi/academia-jaque-y-jaque-mate.webp",
      "/art/jade-vi/academia-promocion-y-finales.webp",
    ]);
    expect(tratados.map((tratado) => tratado.get(".inicio-tratado-numero").text())).toEqual([
      "I",
      "II",
      "III",
      "IV",
    ]);

    const vitrina = app.get(".inicio-honores .vitrina");
    expect(vitrina.findAll(".vitrina-logro")).toHaveLength(8);
    expect(vitrina.findAll(".vitrina-logro.bloqueada")).toHaveLength(8);
    expect(app.get(".inicio-honores-contador").text()).toBe("0 de 8 condecoraciones conseguidas.");
  });

  it("enfrenta en el hero al personaje y rival seleccionados, con separadores decorativos", async () => {
    sembrarPreferencias({ nivel: "normal" });
    const app = montar();
    expect(app.get(".hero-escena").attributes("aria-hidden")).toBe("true");
    expect(app.get(".hero-personaje-humano .hero-retrato").attributes("src")).toBe(
      "/art/jade-vi/retratos/estratega.webp",
    );
    expect(app.get(".hero-personaje-humano .hero-personaje-nombre").text()).toBe("El Estratega");
    expect(app.get(".hero-personaje-rival .hero-retrato").attributes("src")).toBe(
      "/art/jade-vi/retratos/general.webp",
    );
    expect(app.get(".hero-personaje-rival .hero-personaje-nombre").text()).toBe("El General");
    expect(app.get(".hero-personaje-rival .hero-personaje-nivel").text()).toBe("Normal");

    await app.get(".protagonistas-panel.personalidades").findAll(".protagonista")[4]?.trigger("click");
    await app.get(".protagonistas-panel.adversarios").findAll(".protagonista")[4]?.trigger("click");
    expect(app.get(".hero-personaje-humano .hero-retrato").attributes("src")).toBe(
      "/art/jade-vi/retratos/capitan.webp",
    );
    expect(app.get(".hero-personaje-humano .hero-personaje-nombre").text()).toBe("El Capitán");
    expect(app.get(".hero-personaje-rival .hero-retrato").attributes("src")).toBe(
      "/art/jade-vi/retratos/emperatriz.webp",
    );
    expect(app.get(".hero-personaje-rival .hero-personaje-nombre").text()).toBe("La Emperatriz");
    expect(app.get(".hero-personaje-rival .hero-personaje-nivel").text()).toBe("Experto");

    const separadores = app.findAll(".separador-ornamental");
    expect(separadores).toHaveLength(4);
    for (const separador of separadores) {
      expect(separador.attributes("aria-hidden")).toBe("true");
      const imagen = separador.get("img");
      expect(imagen.attributes("alt")).toBe("");
      expect(imagen.attributes("src")).toBe("/art/jade-vi/ornamentos/separador.webp");
    }
    expect(app.get(".inicio-academia-escena").attributes("aria-hidden")).toBe("true");
    expect(app.find(".inicio-honores .vitrina").exists()).toBe(true);
  });

  it("selecciona personaje y rival desde la portada y los persiste", async () => {
    sembrarPreferencias();
    const app = montar();
    const personajes = app.get(".protagonistas-panel.personalidades");
    await personajes.findAll(".protagonista")[4]?.trigger("click");
    const adversarios = app.get(".protagonistas-panel.adversarios");
    await adversarios.findAll(".protagonista")[4]?.trigger("click");
    const guardado = leerRegistro("jade-vi.preferencias");
    expect(guardado?.datos).toMatchObject({ personaje: "capitan", nivel: "experto" });
    expect(app.get(".protagonistas-panel.personalidades .protagonista.seleccionado").text()).toContain(
      "El Capitán",
    );
    expect(app.get(".protagonistas-panel.adversarios .protagonista.seleccionado").text()).toContain(
      "Experto",
    );
    expect(app.get(".hero-variante").text()).toContain("Experto");
  });

  it("pulsar la cabecera navega a Inicio y cambia el paisaje sin repetir el actual", async () => {
    sembrarPreferencias();
    const app = montar();
    const inicial = app.get(".cabecera-sky").attributes("src");
    await irA(app, "Academia");
    expect(app.find("#titulo-academia").exists()).toBe(true);
    await app.get(".marca").trigger("click");
    expect(app.find("#titulo-inicio").exists()).toBe(true);
    const siguiente = app.get(".cabecera-sky").attributes("src");
    expect(CIELOS_CABECERA).toContain(siguiente);
    expect(siguiente).not.toBe(inicial);
    await app.get(".marca").trigger("click");
    const tercero = app.get(".cabecera-sky").attributes("src");
    expect(tercero).not.toBe(siguiente);
  });

  it("alterna sonido y apariencia y los guarda en preferencias", async () => {
    sembrarPreferencias();
    const app = montar();
    const sonido = app.get('.cabecera-acciones .boton-icono[aria-label="Sonido"]');
    expect(sonido.attributes("aria-pressed")).toBe("false");
    await sonido.trigger("click");
    expect(sonido.attributes("aria-pressed")).toBe("true");
    const apariencia = app.get('.cabecera-acciones .boton-icono[aria-label="Cambiar apariencia"]');
    await apariencia.trigger("click");
    expect(app.find('.cabecera-acciones .boton-icono[aria-label="Cambiar apariencia"]').exists()).toBe(true);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({
      sonido: true,
      apariencia: "dark",
    });
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("navega a Academia, Progreso y Configuración con estado actual anunciado", async () => {
    sembrarPreferencias({ apariencia: "light" });
    const app = montar();
    expect(document.documentElement.dataset.theme).toBe("light");
    await irA(app, "Academia");
    expect(app.get("#titulo-academia").text()).toBe("Academia de Estrategia");
    expect(app.findAll(".nav-boton")[2]?.attributes("aria-current")).toBe("page");
    await irA(app, "Progreso");
    expect(app.get("#titulo-progreso").text()).toBe("Tu progreso");
    expect(app.find(".vista-progreso .contenedor").exists()).toBe(true);
    await irA(app, "Configuración");
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
    expect(app.find(".preparacion").exists()).toBe(true);
    expect(app.find(".vista-configuracion .contenedor").exists()).toBe(true);
    expect(app.get(".vista-configuracion-escena").attributes("aria-hidden")).toBe("true");
    expect(app.get(".vista-configuracion .vista-cabecera").classes()).toContain("panel");
  });
});

describe("preparación de partida", () => {
  it("presenta las tres variantes derivadas del catálogo con previsualizaciones reales", async () => {
    sembrarPreferencias();
    const app = montar();
    await app.get(".hero-acciones .boton.secundario").trigger("click");
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
    const variantes = app.findAll(".tarjeta.variante");
    expect(variantes).toHaveLength(3);
    expect(variantes.map((tarjeta) => tarjeta.attributes("data-variante"))).toEqual([
      "imperial",
      "caballeria",
      "los-alamos",
    ]);
    expect(variantes[0]?.text()).toContain("RNBQKR");
    expect(variantes[1]?.text()).toContain("RNBQKN");
    expect(variantes[2]?.text()).toContain("RNQKNR");
    expect(variantes[2]?.text()).toContain("Sin alfiles");
    const tablero = app.get(".preparacion .previa-tablero .tablero.compacto");
    expect(tablero.findAll("g.pieza")).toHaveLength(24);
    await app.get('input[name="variante"][value="caballeria"]').setValue(true);
    expect(app.get(".preparacion .resumen-cabecera").text()).toContain("Caballería");
    expect(app.get(".preparacion .previa-tablero .tablero.compacto").findAll("g.pieza")).toHaveLength(24);
    expect(app.get(".preparacion").text()).toContain(
      "Las blancas mueven siempre primero, elijas el color que elijas.",
    );
  });

  it("guarda los cambios de configuración y arranca la partida desde Empezar partida", async () => {
    sembrarPreferencias();
    const app = montar();
    await app.get(".hero-acciones .boton.secundario").trigger("click");
    await app.get('input[name="variante"][value="caballeria"]').setValue(true);
    await app.get('input[name="color"][value="negras"]').setValue(true);
    await app.get('input[name="personaje"][value="capitan"]').setValue(true);
    await app.get('input[name="nivel"][value="experto"]').setValue(true);
    const guardado = leerRegistro("jade-vi.preferencias")?.datos;
    expect(guardado).toMatchObject({
      variante: "caballeria",
      color: "negras",
      personaje: "capitan",
      nivel: "experto",
    });
    const empezar = app.findAll(".preparacion button").find((b) => b.text() === "Empezar partida");
    await empezar?.trigger("click");
    expect(expuesta(app).vista).toBe("juego");
    expect(app.find(".tablero").exists()).toBe(true);
    expect(app.get(".arena-chips").text()).toContain("Caballería");
    expect(app.get(".arena-chips").text()).toContain("Experto");
    expect(app.get(".panel-jugador.humano .jugador-nombre").text()).toBe("El Capitán");
    expect(app.get(".panel-jugador.rival .retrato").attributes("src")).toBe(
      "/art/jade-vi/retratos/emperatriz.webp",
    );
  });
});

describe("partida contra la máquina", () => {
  it("juega una jugada humana por el tablero, persiste y la máquina responde en asíncrono", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    expect(app.findAll(".boton-casilla")).toHaveLength(36);
    expect(app.findAll("g.pieza")).toHaveLength(24);
    expect(app.get(".estado-turno").text()).toContain("Tu turno");

    await jugarCasilla(app, "e2", "e3");
    expect(app.get(".historial-lista").text()).toContain("e2-e3");
    expect(app.get(".jugador-datos").text()).toContain("1");
    const instantanea = leerRegistro("jade-vi.instantanea");
    expect(instantanea?.datos).toBeTruthy();
    const datos = instantanea?.datos as { partida: { historial: unknown[] } };
    expect(datos.partida.historial).toHaveLength(1);

    await asentar();
    expect(app.get(".historial-lista").findAll("li")).toHaveLength(2);
    expect(app.get(".panel-jugador.humano .estado").text()).toBe("Tu turno");
    expect(app.get(".arena .vitrina").findAll(".vitrina-logro")).toHaveLength(8);
  });

  it("la sugerencia se calcula en el gestor, se muestra y contabiliza la ayuda", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const sugerir = botonTexto(app, "Sugerir jugada");
    await sugerir?.trigger("click");
    expect(app.get(".mensaje-ayuda").text()).toContain("Calculando jugada");
    await asentar();
    expect(app.get(".mensaje-ayuda").text()).toContain("Sugerencia:");
    expect(app.get(".jugador-datos").text()).toContain("1");
    expect(leerRegistro("jade-vi.instantanea")?.datos).toBeTruthy();
  });

  it("descarta una sugerencia obsoleta si la persona juega antes de que responda", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const sugerir = botonTexto(app, "Sugerir jugada");
    await sugerir?.trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    expect(app.get(".historial-lista").findAll("li")).toHaveLength(2);
    expect(app.find(".mensaje-ayuda").exists()).toBe(false);
    expect(app.get(".jugador-datos").text()).toContain("0");
  });

  it("el aviso usa el dominio, informa y contabiliza la ayuda", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const aviso = botonTexto(app, "Aviso");
    await aviso?.trigger("click");
    expect(app.get(".mensaje-ayuda").text().length).toBeGreaterThan(10);
    expect(app.get(".jugador-datos").text()).toContain("1");
  });

  it("rechaza la interacción mientras piensa la máquina y recupera tras un error de worker", async () => {
    const original = (globalThis as { Worker?: unknown }).Worker;
    class WorkerFallo {
      onmessage: null = null;
      onerror: null = null;
      postMessage(): void {
        throw new Error("worker caído");
      }
      terminate(): void {
        // sin recursos
      }
    }
    (globalThis as { Worker?: unknown }).Worker = WorkerFallo;
    try {
      sembrarPreferencias({ nivel: "principiante", color: "negras" });
      const app = montar();
      await app.get(".hero-acciones .boton.primario").trigger("click");
      await asentar(3);
      expect(app.find(".error-ia").exists()).toBe(true);
      const retry = app.get(".error-ia .boton");
      delete (globalThis as { Worker?: unknown }).Worker;
      await retry.trigger("click");
      await asentar();
      expect(app.find(".error-ia").exists()).toBe(false);
      expect(app.get(".historial-lista").findAll("li")).toHaveLength(1);
      expect(app.get(".panel-jugador.humano .estado").text()).toBe("Tu turno");
    } finally {
      if (original === undefined) delete (globalThis as { Worker?: unknown }).Worker;
      else (globalThis as { Worker?: unknown }).Worker = original;
    }
  });

  it("el entrenamiento permite deshacer la última jugada humana y su respuesta", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas", modo: "entrenamiento" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    expect(app.get(".historial-lista").findAll("li")).toHaveLength(2);
    const deshacer = botonTexto(app, "Deshacer");
    expect(deshacer?.attributes("disabled")).toBeUndefined();
    await deshacer?.trigger("click");
    expect(app.get(".juego-historial").text()).toContain("Aún no hay jugadas.");
    expect(app.get(".jugador-datos").text()).toContain("1");
  });
});

describe("diálogos y cierre de partida", () => {
  it("pide confirmación antes de empezar otra partida y cierra con Escape", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const nueva = botonTexto(app, "Nueva partida");
    (nueva?.element as HTMLElement | undefined)?.focus();
    await nueva?.trigger("click");
    const dialogo = app.get(".dialogo.confirmacion");
    expect(dialogo.attributes("role")).toBe("dialog");
    expect(dialogo.attributes("aria-modal")).toBe("true");
    expect(dialogo.get(".dialogo-marca").text()).toContain("JADE VI");
    expect(document.activeElement?.textContent).toContain("Seguir jugando");
    expect(app.get(".arena").attributes("inert")).toBeDefined();
    expect(app.get(".cabecera").attributes("inert")).toBeDefined();
    expect(app.get(".navegacion").attributes("inert")).toBeDefined();
    expect(app.get(".pie").attributes("inert")).toBeDefined();
    const confirmar = dialogo.findAll(".boton").find((b) => b.text().includes("Sí, empezar"));
    (confirmar?.element as HTMLElement | undefined)?.focus();
    await dialogo.trigger("keydown", { key: "Tab" });
    expect(document.activeElement?.textContent).toContain("Seguir jugando");
    await dialogo.trigger("keydown", { key: "Escape" });
    expect(app.find(".dialogo.confirmacion").exists()).toBe(false);
    expect(app.get(".arena").attributes("inert")).toBeUndefined();
    expect(app.get(".cabecera").attributes("inert")).toBeUndefined();
    expect(app.get(".navegacion").attributes("inert")).toBeUndefined();
    expect(app.get(".pie").attributes("inert")).toBeUndefined();
    expect(document.activeElement).toBe(nueva?.element);
  });

  it("al abandonar registra la derrota una sola vez, muestra resultado y borra la instantánea", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const abandonar = app.findAll(".juego-acciones .boton").find((b) => b.text() === "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((b) => b.text() === "Sí, abandonar");
    await confirmar?.trigger("click");
    expect(app.get("#titulo-resultado").text()).toBe("Derrota");
    expect(longitudHistorialGuardado()).toBe(1);
    expect(window.localStorage.getItem("jade-vi.instantanea")).toBeNull();
    await app.get(".dialogo.resultado").trigger("keydown", { key: "Escape" });
    expect(app.find(".dialogo.resultado").exists()).toBe(false);
  });

  it("celebra la victoria, presenta el desbloqueo y después el resultado real", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "normal", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    expuesta(app).partida = {
      ...(expuesta(app).partida as Record<string, unknown>),
      estado: {
        ...(expuesta(app).partida as { estado: Record<string, unknown> }).estado,
        terminacion: { resultado: "blancas", motivo: "abandono" },
      },
      colorHumano: "blancas",
      ayudas: { sugerencias: 0, avisos: 0, deshaceres: 0 },
    } as never;
    expuesta(app).finalizarPartida();
    await app.vm.$nextTick();
    expect(app.find(".celebracion-victoria").exists()).toBe(true);
    expect(app.find(".dialogo.desbloqueo").exists()).toBe(true);
    const desbloqueo = app.get(".dialogo.desbloqueo");
    expect(desbloqueo.attributes("aria-modal")).toBe("true");
    expect(desbloqueo.text()).toContain("Primera victoria");
    expect(desbloqueo.get("img.desbloqueo-medalla").attributes("src")).toBe(
      "/art/jade-vi/condecoraciones/primera_victoria.webp",
    );
    expect(document.activeElement).toBe(desbloqueo.element);
    await desbloqueo.get(".boton.primario").trigger("click");
    await app.vm.$nextTick();
    expect(app.get(".dialogo.desbloqueo").text()).toContain("A pulso");
    await app.get(".dialogo.desbloqueo").trigger("keydown", { key: "Escape" });
    await app.vm.$nextTick();
    expect(app.find(".dialogo.desbloqueo").exists()).toBe(false);
    expect(app.get("#titulo-resultado").text()).toBe("Victoria");
    expect(app.find("#titulo-resultado").exists()).toBe(true);
    await vi.advanceTimersByTimeAsync(DURACION_CELEBRACION_MS);
    await app.vm.$nextTick();
    expect(app.find(".celebracion-victoria").exists()).toBe(false);
    expect(window.localStorage.getItem("jade-vi.logros")).toContain("primera_victoria");
    expect(window.localStorage.getItem("jade-vi.logros")).toContain("victoria_sin_ayudas");
  });

  it("con el sonido desactivado no construye AudioContext al finalizar", async () => {
    vi.useFakeTimers();
    const global = globalThis as { AudioContext?: unknown };
    const original = global.AudioContext;
    const crearContexto = vi.fn();
    global.AudioContext = crearContexto;
    try {
      sembrarPreferencias({ sonido: false, nivel: "normal", color: "blancas" });
      const app = montar();
      await app.get(".hero-acciones .boton.primario").trigger("click");
      expuesta(app).partida = {
        ...(expuesta(app).partida as Record<string, unknown>),
        estado: {
          ...(expuesta(app).partida as { estado: Record<string, unknown> }).estado,
          terminacion: { resultado: "blancas", motivo: "abandono" },
        },
        colorHumano: "blancas",
      } as never;
      expuesta(app).finalizarPartida();
      await app.vm.$nextTick();
      await vi.advanceTimersByTimeAsync(DURACION_CELEBRACION_MS);
      expect(crearContexto).not.toHaveBeenCalled();
    } finally {
      if (original === undefined) delete global.AudioContext;
      else global.AudioContext = original;
    }
  });
});

describe("recuperación tras recargar", () => {
  it("recupera la partida en curso y continúa desde el tablero", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const historialAntes = app.get(".historial-lista").findAll("li").length;
    expect(historialAntes).toBe(2);
    wrapper?.unmount();
    wrapper = null;

    const otra = montar();
    const continuar = otra.get(".continuar");
    expect(continuar.text()).toContain("Continuar partida");
    await continuar.trigger("click");
    expect(expuesta(otra).vista).toBe("juego");
    expect(otra.get(".historial-lista").findAll("li")).toHaveLength(2);
  });

  it("recupera una partida al recargar durante el turno de la máquina y la máquina retoma", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    await jugarCasilla(app, "d2", "d3");
    wrapper?.unmount();
    wrapper = null;

    const otra = montar();
    const continuar = otra.get(".continuar");
    await continuar.trigger("click");
    await asentar();
    expect(otra.get(".historial-lista").findAll("li")).toHaveLength(2);
    expect(otra.get(".panel-jugador.humano .estado").text()).toBe("Tu turno");
  });

  it("ante un fallo al guardar el historial conserva la instantánea y repara el cierre al recargar", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    fallarClave = "jade-vi.historial";
    const abandonar = app.findAll(".juego-acciones .boton").find((b) => b.text() === "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((b) => b.text() === "Sí, abandonar");
    await confirmar?.trigger("click");
    expect(app.find(".aviso-almacen").exists()).toBe(true);
    expect(window.localStorage.getItem("jade-vi.historial")).toBeNull();
    expect(window.localStorage.getItem("jade-vi.instantanea")).not.toBeNull();
    wrapper?.unmount();
    wrapper = null;
    fallarClave = null;

    const otra = montar();
    expect(longitudHistorialGuardado()).toBe(1);
    expect(window.localStorage.getItem("jade-vi.instantanea")).toBeNull();
    const reinv = otra.find(".aviso-almacen");
    expect(reinv.exists()).toBe(false);
  });

  it("recupera una serie tras recargar la partida terminal sin duplicar ronda ni historial", async () => {
    sembrarPreferencias({
      nivel: "principiante",
      color: "blancas",
      modo: "mejor_de_tres",
    });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const abandonar = app.findAll(".juego-acciones .boton").find((b) => b.text() === "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((b) => b.text() === "Sí, abandonar");
    await confirmar?.trigger("click");
    expect(expuesta(app).serie?.ronda).toBe(1);
    expect(longitudHistorialGuardado()).toBe(1);
    const instantanea = leerRegistro("jade-vi.instantanea")?.datos as {
      partida: { id: string };
      serie: { ronda: number };
    };
    expect(instantanea.serie.ronda).toBe(1);
    expect(instantanea.partida.id).toMatch(/-r1$/);
    wrapper?.unmount();
    wrapper = null;

    const otra = montar();
    expect(longitudHistorialGuardado()).toBe(1);
    await otra.get(".continuar").trigger("click");
    expect(otra.get("#titulo-resultado").text()).toBe("Derrota");
    expect(expuesta(otra).serie?.ronda).toBe(1);
    const siguiente = otra
      .get(".dialogo.resultado")
      .findAll(".boton")
      .find((b) => b.text() === "Siguiente ronda");
    await siguiente?.trigger("click");
    expect(expuesta(otra).vista).toBe("juego");
    const nueva = leerRegistro("jade-vi.instantanea")?.datos as { partida: { id: string } };
    expect(nueva.partida.id).toMatch(/-r2$/);
    expect(expuesta(otra).serie?.ronda).toBe(1);
    expect(longitudHistorialGuardado()).toBe(1);
  });

  it("una serie ganada al mejor de tres registra el resultado final y no duplica entradas", async () => {
    sembrarPreferencias({ nivel: "normal", color: "blancas", modo: "mejor_de_tres" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    const primerId = expuesta(app).partida?.id ?? "";
    expect(primerId).toMatch(/-r1$/);
    expuesta(app).partida = {
      ...(expuesta(app).partida as Record<string, unknown>),
      estado: {
        ...(expuesta(app).partida as { estado: Record<string, unknown> }).estado,
        terminacion: { resultado: "blancas", motivo: "abandono" },
      },
      colorHumano: "blancas",
      ayudas: { sugerencias: 0, avisos: 0, deshaceres: 0 },
    } as never;
    expuesta(app).finalizarPartida();
    await app.vm.$nextTick();
    // Cierra los diálogos de desbloqueo si los hubiera hasta el resultado.
    for (let i = 0; i < 3; i += 1) {
      if (app.find(".dialogo.desbloqueo").exists()) {
        await app.get(".dialogo.desbloqueo").trigger("keydown", { key: "Escape" });
        await app.vm.$nextTick();
      }
    }
    const siguiente = app
      .get(".dialogo.resultado")
      .findAll(".boton")
      .find((b) => b.text() === "Siguiente ronda");
    await siguiente?.trigger("click");
    expect(expuesta(app).partida?.id).toMatch(/-r2$/);
    expect(expuesta(app).serie?.ronda).toBe(1);
    expect(longitudHistorialGuardado()).toBe(1);
  });
});

describe("integraciones de Academia y Progreso", () => {
  it("la Academia muestra las cuatro lecciones y Practicar partida abre la configuración", async () => {
    sembrarPreferencias();
    const app = montar();
    await irA(app, "Academia");
    expect(app.findAll(".libro")).toHaveLength(4);
    await app.findAll(".libro")[0]?.trigger("click");
    expect(app.get("#titulo-leccion").text()).toBe("El tablero y las piezas");
    const practicar = app
      .findAll(".practicar .boton")
      .find((b) => b.text().includes("Practicar en una partida"));
    await practicar?.trigger("click");
    expect(expuesta(app).vista).toBe("configuracion");
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
  });

  it("Progreso deriva datos reales del historial guardado", async () => {
    sembrarPreferencias();
    const registro = {
      fecha: "2026-12-24T10:00:00.000Z",
      partidaId: "jv-seed-1",
      variante: "imperial",
      modo: "clasica",
      nivel: "normal",
      resultado: "victoria",
      duracionMs: 60_000,
      movimientos: 12,
      ayudas: 0,
      serie: null,
    };
    window.localStorage.setItem("jade-vi.historial", JSON.stringify({ version: 1, datos: [registro] }));
    const app = montar();
    await irA(app, "Progreso");
    expect(app.get("#titulo-progreso").text()).toBe("Tu progreso");
    expect(app.text()).toContain("1");
    expect(app.findAll(".tabla-historial tbody tr")).toHaveLength(1);
  });
});

describe("lógica de partida y formato", () => {
  it("los retratos y expresiones exportadas corresponden al arte Jade VI", () => {
    expect(RETRATO_PERSONAJE.estratega).toBe("/art/jade-vi/retratos/estratega.webp");
    expect(RETRATO_RIVAL.experto).toBe("/art/jade-vi/retratos/emperatriz.webp");
    expect(Object.keys(RETRATO_PERSONAJE)).toHaveLength(5);
    expect(Object.keys(RETRATO_RIVAL)).toHaveLength(5);
  });

  it("aplicarMovimientoHumano de la partida rechaza jugadas ilegales sin consumir turno", () => {
    const partida = {
      id: "demo",
      estado: {
        variante: "imperial" as const,
        tablero: Array.from({ length: 36 }, () => null),
        turno: "blancas" as const,
        mediosMovimientos: 0,
        apariciones: {},
        historial: [],
        terminacion: null,
      },
      modo: "clasica" as const,
      nivel: "normal" as const,
      colorHumano: "blancas" as const,
      personaje: "estratega" as const,
      ayudas: { sugerencias: 0, avisos: 0, deshaceres: 0 },
    };
    const desde = indiceDeCasilla("e2");
    const hasta = indiceDeCasilla("e3");
    expect(desde).not.toBeNull();
    expect(hasta).not.toBeNull();
    // Posición vacía: no hay pieza que mover.
    expect(
      aplicarMovimientoHumano(partida as never, { desde: desde ?? 0, hasta: hasta ?? 0, promocion: null }),
    ).toBeNull();
  });

  it("conserva el resplandor de medallas con duración reducida", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "normal", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .boton.primario").trigger("click");
    expuesta(app).partida = {
      ...(expuesta(app).partida as Record<string, unknown>),
      estado: {
        ...(expuesta(app).partida as { estado: Record<string, unknown> }).estado,
        terminacion: { resultado: "blancas", motivo: "abandono" },
      },
      colorHumano: "blancas",
      ayudas: { sugerencias: 0, avisos: 0, deshaceres: 0 },
    } as never;
    expuesta(app).finalizarPartida();
    await app.vm.$nextTick();
    expect(app.find(".dialogo.desbloqueo").exists()).toBe(true);
    expect(DURACION_RESPLANDOR_MS).toBeGreaterThan(0);
  });
});

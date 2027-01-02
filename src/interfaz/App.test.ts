// @vitest-environment jsdom
/**
 * Pruebas de integración de la App de Jade VI: portada editorial, cabecera y
 * pie, navegación, preparación, partida contra la máquina con gestor de IA,
 * persistencia y recuperación tras recarga, serie al mejor de tres, fallos
 * parciales de escritura, sonido, tema y vistas de Academia y Progreso.
 */
import { readFileSync } from "node:fs";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parse as parseSfc } from "vue/compiler-sfc";
import { aplicarMovimientoHumano, crearPartida } from "../dominio/index.ts";
import {
  aplicarMovimiento,
  casillaDeIndice,
  crearEstadoInicial,
  indiceDeCasilla,
  movimientosLegales,
} from "../motor/index.ts";
import { CLAVES, crearAlmacenMemoria, guardarInstantanea } from "../persistencia/index.ts";
import { LOGROS_POR_PERSONAJE_VACIO } from "../progresion/index.ts";
import App, { CIELOS_CABECERA, DURACION_CELEBRACION_MS, DURACION_RESPLANDOR_MS } from "./app/App.vue";
import { RETRATO_PERSONAJE, RETRATO_RIVAL } from "./arte.ts";

function rutaRelativa(desde: string, relativa: string): string {
  const partes = desde.split("/").slice(0, -1);
  for (const parte of relativa.split("/")) {
    if (parte === "" || parte === ".") continue;
    if (parte === "..") partes.pop();
    else partes.push(parte);
  }
  return partes.join("/");
}

function leerEstilos(rutaRelativaSfc: string): string {
  const ruta = `src/interfaz/${rutaRelativaSfc}`;
  const { descriptor } = parseSfc(readFileSync(ruta, "utf8"));
  return descriptor.styles
    .map((estilo) => (estilo.src ? readFileSync(rutaRelativa(ruta, estilo.src), "utf8") : estilo.content))
    .join("\n");
}

function leerEstilosApp(): string {
  return [
    leerEstilos("app/App.vue"),
    leerEstilos("inicio/VistaInicio.vue"),
    leerEstilos("juego/AccionesJuego.vue"),
    leerEstilos("juego/VistaJuego.vue"),
    leerEstilos("juego/CronicaJuego.vue"),
    leerEstilos("comun/DialogoConfirmacion.vue"),
    leerEstilos("progreso/DialogoDesbloqueo.vue"),
    leerEstilos("juego/DialogoResultado.vue"),
  ].join("\n");
}

interface AppExpuesta {
  vista: string;
  partida: {
    id: string;
    estado: { historial: readonly unknown[] };
    colorHumano?: string;
  } | null;
  serie: { ronda: number } | null;
  apariencia: string;
  variante: string;
  color: string;
  nivel: string;
  personaje: string;
  ayudasActivas: boolean;
  historial: readonly unknown[];
  logros: Record<string, readonly string[]>;
  reloj: number | null;
  temporizadorCelebracion: number | null;
  celebracionVictoria: boolean;
  logroActual: string | null;
  logrosPendientes: readonly string[];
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

function enIndice<T>(lista: readonly T[], indice: number): T {
  const item = lista[indice];
  if (item === undefined) throw new Error(`Falta el elemento ${indice}`);
  return item;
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

function dispararStorage(clave: string | null): void {
  window.dispatchEvent(new StorageEvent("storage", { key: clave }));
}

function instantaneaDePrueba(id: string, conJugada: boolean): string {
  const base = crearPartida({
    id,
    modo: "clasica",
    nivel: "principiante",
    variante: "imperial",
    color: "blancas",
    personaje: "estratega",
  });
  let partida = base;
  if (conJugada) {
    const movimiento = movimientosLegales(base.estado)[0];
    if (!movimiento) throw new Error("Falta movimiento legal");
    const aplicada = aplicarMovimientoHumano(base, movimiento);
    if (!aplicada) throw new Error("La jugada legal debe aplicarse");
    partida = aplicada;
  }
  const memoria = crearAlmacenMemoria();
  const guardada = guardarInstantanea(memoria, {
    partida,
    serie: null,
    guardadaEn: "2026-12-24T10:00:00.000Z",
    transcurridoMs: 1000,
  });
  if (!guardada) throw new Error("No se pudo preparar la instantánea");
  const crudo = memoria.obtener(CLAVES.instantanea);
  if (!crudo) throw new Error("Falta la instantánea preparada");
  return crudo;
}

function forzarVictoria(app: VueWrapper): void {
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
}

async function cerrarDialogosDeLogro(app: VueWrapper): Promise<void> {
  for (let intento = 0; intento < 2; intento += 1) {
    if (app.find(".dialogo.desbloqueo").exists()) {
      await app.get(".dialogo.desbloqueo .boton.primario").trigger("click");
      await app.vm.$nextTick();
    }
  }
}

class WorkerDiferido {
  static instancias: WorkerDiferido[] = [];
  onmessage: ((evento: { data: unknown }) => void) | null = null;
  onerror: ((error: unknown) => void) | null = null;
  peticiones: { id: number }[] = [];
  terminado = false;
  postMessage(peticion: { id: number }): void {
    this.peticiones.push(peticion);
    WorkerDiferido.instancias.push(this);
  }
  terminate(): void {
    this.terminado = true;
  }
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
  vi.restoreAllMocks();
});

describe("portada de Jade VI", () => {
  it("muestra marca, navegación, hero editorial, cuatro cifras reales y pie con texto HTML", () => {
    sembrarPreferencias();
    const app = montar();
    expect(app.get(".marca-imagen").attributes("src")).toBe("/art/jade-vi/emblema.webp");
    expect(app.get(".marca-imagen").attributes("alt")).toContain("Jade VI");
    expect(app.get(".marca-imagen").attributes("fetchpriority")).toBe("high");
    expect(app.get(".marca-imagen").attributes("decoding")).toBe("async");
    expect(app.get(".marca-imagen").attributes("width")).toBe("442");
    expect(app.get(".marca-imagen").attributes("height")).toBe("236");
    expect(CIELOS_CABECERA).toHaveLength(5);
    expect(new Set(CIELOS_CABECERA).size).toBe(5);
    expect(CIELOS_CABECERA).toContain(app.get(".cabecera-sky").attributes("src"));
    expect(app.get(".hero-escena").attributes("aria-hidden")).toBe("true");
    expect(app.get("#titulo-inicio").text()).toBe("El arte del ajedrez en su forma esencial.");
    expect(app.get(".hero-texto .etiqueta").text()).toBe("El Palacio de Jade");
    expect(app.get(".hero-descripcion").text()).toContain("Ajedrez 6 × 6. Tres variantes");

    const acciones = app.get(".hero-acciones");
    expect(acciones.text()).toContain("Jugar ahora");
    expect(acciones.text()).toContain("Entrar en la Academia");
    expect(acciones.text()).toContain("Configurar partida");
    expect(acciones.findAll(".hero-boton-icono").map((item) => item.attributes("src"))).toEqual([
      "/art/jade-vi/portada/botones/jugar.webp",
      "/art/jade-vi/portada/botones/academia.webp",
      "/art/jade-vi/portada/botones/configurar.webp",
    ]);
    for (const icono of acciones.findAll(".hero-boton-icono")) {
      expect(icono.attributes("alt")).toBe("");
      expect(icono.attributes("width")).toBe("128");
      expect(icono.attributes("height")).toBe("128");
    }
    expect(acciones.findAll(".icono")).toHaveLength(0);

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
    const iconosNav = app.findAll(".nav-boton img.icono-menu");
    expect(iconosNav.map((imagen) => imagen.attributes("src"))).toEqual([
      "/art/jade-vi/menu/inicio.webp",
      "/art/jade-vi/portada/botones/jugar.webp",
      "/art/jade-vi/portada/botones/academia.webp",
      "/art/jade-vi/portada/honors-medallion.webp",
      "/art/jade-vi/portada/botones/configurar.webp",
    ]);
    for (const imagen of iconosNav) {
      expect(imagen.attributes("alt")).toBe("");
      expect(imagen.attributes("aria-hidden")).toBe("true");
      expect(imagen.attributes("width")).toBe("24");
      expect(imagen.attributes("height")).toBe("24");
    }
    expect(app.findAll(".nav-boton .icono")).toHaveLength(0);
    expect(app.findAll(".cabecera-acciones .icono")).toHaveLength(0);

    const indicadores = app.get(".identidad-indicadores");
    expect(indicadores.attributes("aria-label")).toBe("El palacio en cifras");
    expect(indicadores.findAll(".identidad-cifra").map((item) => item.text())).toEqual(["3", "5", "5", "8"]);
    expect(indicadores.findAll(".identidad-etiqueta").map((item) => item.text())).toEqual([
      "Variantes",
      "Personalidades",
      "Adversarios",
      "Condecoraciones",
    ]);
    expect(indicadores.findAll(".identidad-medallon img").map((item) => item.attributes("src"))).toEqual([
      "/art/jade-vi/portada/variants-medallion.webp",
      "/art/jade-vi/portada/personalities-medallion.webp",
      "/art/jade-vi/portada/opponents-medallion.webp",
      "/art/jade-vi/portada/honors-medallion.webp",
    ]);
    for (const medallon of indicadores.findAll(".identidad-medallon img")) {
      expect(medallon.attributes("alt")).toBe("");
      expect(medallon.attributes("width")).toBe("256");
      expect(medallon.attributes("height")).toBe("256");
    }
    expect(indicadores.findAll(".identidad-desc").map((item) => item.text())).toEqual([
      "Tres disposiciones iniciales sobre el mismo tablero de 6 × 6.",
      "Cinco personalidades para representar tu estilo en el palacio.",
      "Cinco rivales. Cinco niveles de dificultad.",
      "Cada victoria escribe una página de tu historia.",
    ]);
    expect(indicadores.findAll(".identidad-accion").map((item) => item.text())).toEqual([
      "Elegir en Configuración",
      "Elegir personaje",
      "Elegir adversario",
      "Consultar mi progreso",
    ]);

    expect(app.get(".pie-izquierda img").attributes("src")).toBe("/art/jade-vi/pie/izquierda.webp");
    expect(app.get(".pie-derecha img").attributes("src")).toBe("/art/jade-vi/pie/derecha.webp");
    expect(app.get(".pie-izquierda img").attributes("width")).toBe("600");
    expect(app.get(".pie-izquierda img").attributes("height")).toBe("533");
    expect(app.get(".pie-izquierda img").attributes("alt")).toBe("");
    expect(app.get(".pie-izquierda img").attributes("loading")).toBe("lazy");
    expect(app.get(".pie-centro .pie-marca").text()).toBe("JADE VI");
    expect(app.get(".pie-centro .pie-lema").text()).toBe("El Palacio de la Estrategia");
    expect(app.get(".pie-centro .pie-info").text()).toContain("se guardan solo en este navegador");
    expect(app.findAll(".pie-ornamento")).toHaveLength(2);
    expect(app.get('[aria-live="polite"]').classes()).toContain("sr-only");
  });

  it("mantiene el hero y el duelo fuera de la primitiva global de botones", () => {
    sembrarPreferencias();
    const app = montar();
    const botonesHero = app.findAll(".hero-acciones .hero-boton");
    expect(botonesHero).toHaveLength(3);
    for (const boton of botonesHero) expect(boton.classes()).not.toContain("boton");
    const nuevoCSS = leerEstilosApp();
    for (const tarjeta of [".identidad-indicador {", ".variante-vista {"]) {
      const bloque = nuevoCSS.slice(nuevoCSS.indexOf(tarjeta));
      expect(bloque.slice(0, 700)).toContain("var(--jv-ficha-contenido-1)");
      expect(bloque.slice(0, 700)).toContain("var(--jv-ficha-contenido-2)");
    }
    const inicioDuelo = nuevoCSS.indexOf(".juego-acciones .boton {");
    const finDuelo = nuevoCSS.indexOf("\n.mesa-juego {", inicioDuelo);
    const bloqueDuelo = nuevoCSS.slice(inicioDuelo, finDuelo);
    expect(bloqueDuelo).toContain("--boton-textura: var(--jv-boton-jade)");
    expect(bloqueDuelo).toContain("border-image-source: var(--boton-textura)");
    expect(bloqueDuelo).toContain("border-image-slice: 20 fill");
    expect(bloqueDuelo).toContain("min-height: 44px");
    expect(bloqueDuelo).toContain("padding: 0.08rem 0.35rem 0.3rem");
    expect(bloqueDuelo).toContain("line-height: 1;");
    for (const color of ["#f8f1df", "#f1e9d6", "#fbeadf"]) {
      expect(bloqueDuelo).not.toContain(color);
    }
    for (const variante of [
      ".accion-jade",
      ".accion-marfil",
      ".accion-oscura",
      ".accion-cinabrio",
      ".accion-abandonar",
      ":hover:not(:disabled)",
      ":active:not(:disabled)",
      ":disabled",
      ":focus-visible",
    ]) {
      expect(bloqueDuelo).toContain(variante);
    }
    const inicioHero = nuevoCSS.indexOf(".hero-boton {");
    const finHero = nuevoCSS.indexOf("\n.hero-boton-icono {", inicioHero);
    expect(nuevoCSS.slice(inicioHero, finHero)).toContain("min-height: 60px");
    const finIcono = nuevoCSS.indexOf("\n.hero-boton-etiqueta {", finHero);
    expect(nuevoCSS.slice(finHero, finIcono)).toContain("width: 36px");
    const bloqueLaca = nuevoCSS.slice(nuevoCSS.indexOf(".variante-accion,"));
    for (const propiedad of [
      "--hero-borde: var(--jv-boton-laca-borde)",
      "--hero-fondo: var(--jv-boton-laca-fondo)",
      "--hero-texto: var(--jv-boton-laca-texto)",
    ]) {
      expect(bloqueLaca.slice(0, 800)).toContain(propiedad);
    }
    const bloquePanel = nuevoCSS.slice(nuevoCSS.lastIndexOf("\n.protagonistas-accion {"));
    expect(bloquePanel.slice(0, 420)).toContain("padding: 0.7rem 2rem");
  });

  it("orienta cada panel de resumen a la sección existente relacionada", async () => {
    sembrarPreferencias();
    const app = montar();
    const paneles = app.findAll(".identidad-panel");
    expect(paneles).toHaveLength(4);
    const destinos = ["configuracion", "configuracion", "configuracion", "progreso"];
    for (const [indice, destino] of destinos.entries()) {
      await enIndice(app.findAll(".identidad-panel"), indice).trigger("click");
      expect(expuesta(app).vista).toBe(destino);
      if (indice < destinos.length - 1) {
        await app.get(".marca").trigger("click");
        expect(expuesta(app).vista).toBe("inicio");
      }
    }
  });

  it("presenta las tres entradas ilustradas, las tres variantes con tableros reales y la vitrina de honores", () => {
    sembrarPreferencias();
    const app = montar();
    const caminos = app.findAll(".camino-tarjeta");
    expect(caminos).toHaveLength(3);
    expect(caminos.map((camino) => camino.attributes("data-camino"))).toEqual([
      "jugar",
      "academia",
      "progreso",
    ]);
    expect(caminos.map((camino) => camino.get(".camino-titulo").text())).toEqual([
      "Jugar",
      "Academia",
      "Progreso",
    ]);
    expect(caminos.map((camino) => camino.get("img").attributes("src"))).toEqual([
      "/art/jade-vi/accesos/jugar.webp",
      "/art/jade-vi/accesos/academia.webp",
      "/art/jade-vi/accesos/progreso.webp",
    ]);
    for (const camino of caminos) {
      expect(camino.get("img").attributes("alt")).toBeTruthy();
      expect(camino.get(".camino-desc").text().length).toBeGreaterThan(20);
    }

    const variantes = app.findAll(".variante-vista");
    expect(variantes).toHaveLength(3);
    expect(variantes.map((variante) => variante.attributes("data-variante"))).toEqual([
      "imperial",
      "caballeria",
      "los-alamos",
    ]);
    expect(variantes.map((variante) => variante.get("h3").text())).toEqual([
      "Imperial",
      "Caballería",
      "Los Álamos",
    ]);
    for (const variante of variantes) {
      expect(variante.findAll(".tablero.compacto g.pieza")).toHaveLength(24);
      expect(variante.findAll(".chip")).toHaveLength(2);
      const accion = variante.get(".variante-accion");
      expect(accion.classes()).toEqual(expect.arrayContaining(["hero-boton", "hero-boton-laca"]));
      expect(accion.classes()).not.toContain("boton");
      expect(accion.get("img.hero-boton-icono").attributes("src")).toBe(
        "/art/jade-vi/portada/botones/configurar.webp",
      );
      expect(accion.get("img.hero-boton-icono").attributes("width")).toBe("128");
      expect(accion.get("img.hero-boton-icono").attributes("alt")).toBe("");
    }

    const accionHonores = app.get(".inicio-honores-accion");
    expect(accionHonores.classes()).toEqual(expect.arrayContaining(["hero-boton", "hero-boton-marfil"]));
    expect(accionHonores.classes()).not.toContain("boton");
    expect(accionHonores.get("img.hero-boton-icono").attributes("src")).toBe(
      "/art/jade-vi/portada/honors-medallion.webp",
    );
    expect(accionHonores.get("img.hero-boton-icono").attributes("alt")).toBe("");
    const vitrina = app.get(".inicio-honores .vitrina");
    expect(vitrina.findAll(".vitrina-logro")).toHaveLength(8);
    expect(vitrina.findAll(".vitrina-logro.bloqueada")).toHaveLength(8);
    expect(app.get(".inicio-honores-contador").text()).toBe(
      "El Estratega: 0 de 8 condecoraciones conseguidas.",
    );
  });

  it("mantiene separadores decorativos, escena de portada y hojas del hero accesibles", async () => {
    sembrarPreferencias({ nivel: "normal" });
    const app = montar();
    const separadores = app.findAll(".separador-ornamental");
    expect(separadores).toHaveLength(4);
    for (const separador of separadores) {
      expect(separador.attributes("aria-hidden")).toBe("true");
      const imagen = separador.get("img");
      expect(imagen.attributes("alt")).toBe("");
      expect(imagen.attributes("src")).toBe("/art/jade-vi/ornamentos/separador.webp");
    }
    await app.get(".hero-acciones .hero-boton-marfil").trigger("click");
    expect(app.get("#titulo-academia").text()).toBe("Academia de Estrategia");
    await app.get(".marca").trigger("click");
    expect(app.find(".inicio-honores .vitrina").exists()).toBe(true);
  });

  it("presenta los protagonistas del duelo con selección persistente y acceso a Configuración", async () => {
    sembrarPreferencias({ personaje: "estratega", nivel: "normal" });
    const app = montar();
    const seccion = app.get(".inicio-protagonistas");
    expect(seccion.get("h2").text()).toBe("Los protagonistas del duelo");
    const paneles = seccion.findAll(".protagonistas-panel");
    expect(paneles).toHaveLength(2);
    expect(paneles[0]?.classes()).toContain("personalidades");
    expect(paneles[1]?.classes()).toContain("adversarios");
    expect(paneles[0]?.findAll(".protagonista")).toHaveLength(5);
    expect(paneles[1]?.findAll(".protagonista")).toHaveLength(5);
    expect(paneles[0]?.get("h3").text()).toBe("Elige tu personalidad");
    expect(paneles[1]?.get("h3").text()).toBe("Desafía a tus adversarios");
    expect(paneles[0]?.get('.protagonista[aria-pressed="true"] .protagonista-nombre').text()).toBe(
      "El Estratega",
    );
    expect(paneles[1]?.get('.protagonista[aria-pressed="true"] .protagonista-nombre').text()).toBe(
      "El General",
    );
    const panelPersonalidades = enIndice(paneles, 0);
    const panelAdversarios = enIndice(paneles, 1);
    const personajeIngeniera = enIndice(panelPersonalidades.findAll(".protagonista"), 1);
    const adversarioEmperatriz = enIndice(panelAdversarios.findAll(".protagonista"), 4);
    expect(personajeIngeniera.attributes("aria-haspopup")).toBe("dialog");
    await personajeIngeniera.trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("La Ingeniera");
    expect(app.get(".ficha-dialogo").text()).toContain("La precisión convertida en arte.");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });
    await app.get(".ficha-elegir").trigger("click");
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "ingeniera" });

    await adversarioEmperatriz.trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("La Emperatriz");
    expect(app.get(".ficha-dialogo").text()).toContain("Experto");
    await app.get(".ficha-elegir").trigger("click");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({
      personaje: "ingeniera",
      nivel: "experto",
    });
    expect(enIndice(panelPersonalidades.findAll(".protagonista"), 1).classes()).toContain("seleccionado");
    expect(enIndice(panelAdversarios.findAll(".protagonista"), 4).classes()).toContain("seleccionado");
    for (const selector of [
      ".protagonistas-panel.personalidades .protagonistas-accion",
      ".protagonistas-panel.adversarios .protagonistas-accion",
    ]) {
      const accion = app.get(selector);
      expect(accion.classes()).toEqual(expect.arrayContaining(["hero-boton", "hero-boton-laca"]));
      expect(accion.classes()).not.toContain("boton");
      expect(accion.find("img, svg").exists()).toBe(false);
    }
    await app.get(".protagonistas-panel.personalidades .protagonistas-accion").trigger("click");
    expect(expuesta(app).vista).toBe("configuracion");
    await irA(app, "Inicio");
    await app.get(".protagonistas-panel.adversarios .protagonistas-accion").trigger("click");
    expect(expuesta(app).vista).toBe("configuracion");
  });

  it("no precarga las fichas y abre solo la del retrato pulsado con foco restaurado", async () => {
    sembrarPreferencias({ personaje: "estratega", nivel: "normal" });
    const app = montar();
    expect(app.findAll('img[src*="/fichas-personajes/"]')).toHaveLength(0);
    const panel = app.get(".protagonistas-panel.personalidades");
    const boton = panel.findAll(".protagonista")[1];
    if (!boton) throw new Error("Falta La Ingeniera");
    (boton.element as HTMLElement).focus();
    await boton.trigger("click");
    expect(app.findAll('img[src*="/fichas-personajes/"]')).toHaveLength(1);
    const dialogo = app.get(".ficha-dialogo");
    expect(dialogo.attributes("role")).toBe("dialog");
    expect(dialogo.attributes("aria-modal")).toBe("true");
    expect(app.get("img.ficha-imagen").attributes("src")).toBe(
      "/art/jade-vi/fichas-personajes/ingeniera.webp",
    );
    expect(document.activeElement).toBe(dialogo.element);
    expect(app.get("main").attributes("inert")).toBeDefined();
    expect(app.get(".cabecera").attributes("inert")).toBeDefined();
    await dialogo.trigger("keydown", { key: "Escape" });
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(app.findAll('img[src*="/fichas-personajes/"]')).toHaveLength(0);
    expect(document.activeElement).toBe(boton.element);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });
  });

  it("confirma la selección en Configuración solo desde el modal y restaura el foco", async () => {
    sembrarPreferencias({ personaje: "estratega", nivel: "normal" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-configurar").trigger("click");
    expect(app.findAll('input[name="personaje"]')).toHaveLength(0);
    expect(app.findAll('input[name="nivel"]')).toHaveLength(0);
    const capitan = app.get('[data-personaje="capitan"]');
    (capitan.element as HTMLElement).focus();
    await capitan.trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("El Capitán");
    expect(app.get(".ficha-elegir").text()).toBe("Elegir personaje");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });
    await app.get(".ficha-cerrar").trigger("click");
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });
    expect(document.activeElement).toBe(capitan.element);

    await capitan.trigger("click");
    await app.get(".ficha-fondo").trigger("click");
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });

    await capitan.trigger("click");
    await app.get(".ficha-elegir").trigger("click");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "capitan" });

    const emperatriz = app.get('[data-nivel="experto"]');
    await emperatriz.trigger("click");
    expect(app.get(".ficha-elegir").text()).toBe("Elegir adversario");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ nivel: "normal" });
    await app.get(".ficha-elegir").trigger("click");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({
      personaje: "capitan",
      nivel: "experto",
    });
  });

  it("muestra fichas informativas durante el duelo sin modificar la partida", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const partidaAntes = expuesta(app).partida;
    const retratoRival = app.get(".panel-jugador.rival .retrato-boton");
    expect(retratoRival.attributes("aria-label")).toBe("Abrir ficha de El Aprendiz");
    await retratoRival.trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("El Aprendiz");
    expect(app.get(".ficha-dialogo").text()).toContain("Principiante");
    expect(app.find(".ficha-elegir").exists()).toBe(false);
    expect(app.get(".arena").attributes("inert")).toBeDefined();
    expect(app.get(".panel-jugador.rival .retrato").attributes("src")).toBe(
      "/art/jade-vi/retratos/medallones/aprendiz.webp",
    );
    await app.get(".ficha-dialogo").trigger("keydown", { key: "Escape" });
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(expuesta(app).partida).toBe(partidaAntes);
    expect(expuesta(app).vista).toBe("juego");
    expect(app.get(".arena").attributes("inert")).toBeUndefined();

    await app.get(".panel-jugador.humano .retrato-boton").trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("El Estratega");
    expect(app.find(".ficha-elegir").exists()).toBe(false);
    await app.get(".ficha-cerrar").trigger("click");
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
  });

  it("navegar entre fichas no cambia la selección y elegir confirma la ficha mostrada", async () => {
    sembrarPreferencias({ personaje: "estratega", nivel: "normal" });
    const app = montar();
    const boton = app.get(".protagonistas-panel.personalidades .protagonista");
    (boton.element as HTMLElement).focus();
    await boton.trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("El Estratega");
    await app.get(".ficha-nav-siguiente").trigger("click");
    await app.vm.$nextTick();
    expect(app.get(".ficha-dialogo").text()).toContain("La Ingeniera");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });
    await app.get(".ficha-cerrar").trigger("click");
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "estratega" });
    expect(document.activeElement).toBe(boton.element);

    await boton.trigger("click");
    await app.get(".ficha-nav-siguiente").trigger("click");
    await app.vm.$nextTick();
    expect(app.get(".ficha-dialogo").text()).toContain("La Ingeniera");
    await app.get(".ficha-elegir").trigger("click");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ personaje: "ingeniera" });
  });

  it("en partida la ficha navegada sigue siendo informativa y no altera la partida", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const partidaAntes = expuesta(app).partida;
    await app.get(".panel-jugador.rival .retrato-boton").trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("El Aprendiz");
    await app.get(".ficha-nav-siguiente").trigger("click");
    await app.vm.$nextTick();
    expect(app.get(".ficha-dialogo").text()).toContain("El Erudito");
    expect(app.find(".ficha-elegir").exists()).toBe(false);
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ nivel: "principiante" });
    expect(expuesta(app).partida).toBe(partidaAntes);
    await app.get(".ficha-dialogo").trigger("keydown", { key: "Escape" });
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
  });

  it("presenta la Biblioteca Imperial con las ocho portadas sin leyenda y abre cada lección directamente", async () => {
    sembrarPreferencias();
    const app = montar();
    const seccion = app.get(".inicio-biblioteca");
    expect(seccion.get(".etiqueta").text()).toBe("Academia de Estrategia · La Biblioteca Imperial");
    expect(seccion.get("h2").text()).toBe("El conocimiento afina el cálculo.");
    expect(seccion.get(".inicio-biblioteca-desc").text()).toContain("Ocho tratados");
    const accionBiblioteca = seccion.get(".biblioteca-accion");
    expect(accionBiblioteca.classes()).toEqual(expect.arrayContaining(["hero-boton", "hero-boton-marfil"]));
    expect(accionBiblioteca.classes()).not.toContain("boton");
    expect(accionBiblioteca.get("img.hero-boton-icono").attributes("src")).toBe(
      "/art/jade-vi/portada/botones/academia.webp",
    );
    expect(accionBiblioteca.get("img.hero-boton-icono").attributes("alt")).toBe("");
    const tratados = seccion.findAll(".inicio-tratado");
    expect(tratados).toHaveLength(8);
    expect(seccion.findAll(".inicio-tratado img").map((img) => img.attributes("src"))).toEqual([
      "/art/jade-vi/academia-tablero-y-piezas.webp",
      "/art/jade-vi/academia-desarrollo-y-centro.webp",
      "/art/jade-vi/academia-jaque-y-jaque-mate.webp",
      "/art/jade-vi/academia-promocion-y-finales.webp",
      "/art/jade-vi/academia-ataque-doble.webp",
      "/art/jade-vi/academia-clavadas-y-enfiladas.webp",
      "/art/jade-vi/academia-estructura-de-peones.webp",
      "/art/jade-vi/academia-defensa-y-contraataque.webp",
    ]);
    expect(seccion.find(".inicio-tratado-numero").exists()).toBe(false);
    expect(seccion.find(".inicio-tratado-titulo").exists()).toBe(false);
    expect(tratados.map((boton) => boton.text().trim())).toEqual(Array(8).fill(""));
    expect(tratados[2]?.attributes("aria-label")).toBe("Abrir la lección III: Jaque y jaque mate");
    await enIndice(tratados, 2).trigger("click");
    expect(expuesta(app).vista).toBe("academia");
    expect(app.get("#titulo-leccion").text()).toBe("Jaque y jaque mate");
    await irA(app, "Inicio");
    await app.get(".inicio-biblioteca .biblioteca-accion").trigger("click");
    expect(expuesta(app).vista).toBe("academia");
    expect(app.find("#titulo-academia").exists()).toBe(true);
  });

  it("muestra la cartela de Continuar partida cuando hay una partida recuperable", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas", variante: "imperial" });
    const app = montar();
    expect(app.find(".hero-continuar").exists()).toBe(false);
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    wrapper?.unmount();
    wrapper = null;
    const otra = montar();
    const cartela = otra.get(".hero-continuar");
    expect(cartela.text()).toBe("Continuar partida");
    expect(cartela.find(".hero-boton-detalle").exists()).toBe(false);
    await cartela.trigger("click");
    expect(expuesta(otra).vista).toBe("juego");
    await irA(otra, "Inicio");
    expect(otra.find(".hero-continuar").exists()).toBe(true);
  });

  it("mantiene la cartela de Continuar partida al volver a Inicio con una partida en curso", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas", variante: "imperial" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    await irA(app, "Inicio");
    const cartela = app.get(".hero-continuar");
    expect(cartela.text()).toBe("Continuar partida");
    expect(cartela.get(".hero-continuar .hero-boton-icono").attributes("src")).toBe(
      "/art/jade-vi/portada/botones/continuar.webp",
    );
    await cartela.trigger("click");
    expect(expuesta(app).vista).toBe("juego");
  });

  it("abrir una variante desde la portada la preselecciona y abre Configuración", async () => {
    sembrarPreferencias();
    const app = montar();
    await app.get('.variante-vista[data-variante="caballeria"] .variante-accion').trigger("click");
    expect(expuesta(app).vista).toBe("configuracion");
    expect(leerRegistro("jade-vi.preferencias")?.datos).toMatchObject({ variante: "caballeria" });
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
    expect((app.get('input[name="variante"][value="caballeria"]').element as HTMLInputElement).checked).toBe(
      true,
    );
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

  it("muestra los pictogramas de sonido y apariencia según sus estados soportados", async () => {
    sembrarPreferencias({ sonido: false, apariencia: "" });
    const app = montar();
    const sonido = app.get('.cabecera-acciones .boton-icono[aria-label="Sonido"]');
    const apariencia = app.get('.cabecera-acciones .boton-icono[aria-label="Cambiar apariencia"]');
    expect(sonido.get("img.icono-menu").attributes("src")).toBe("/art/jade-vi/menu/sonido-silenciado.webp");
    expect(apariencia.get("img.icono-menu").attributes("src")).toBe("/art/jade-vi/menu/tema-automatico.webp");
    await sonido.trigger("click");
    expect(sonido.attributes("aria-pressed")).toBe("true");
    expect(sonido.get("img.icono-menu").attributes("src")).toBe("/art/jade-vi/menu/sonido-activo.webp");
    await apariencia.trigger("click");
    expect(apariencia.get("img.icono-menu").attributes("src")).toBe("/art/jade-vi/menu/tema-oscuro.webp");
    await apariencia.trigger("click");
    expect(apariencia.get("img.icono-menu").attributes("src")).toBe("/art/jade-vi/menu/tema-claro.webp");
    await apariencia.trigger("click");
    expect(apariencia.get("img.icono-menu").attributes("src")).toBe("/art/jade-vi/menu/tema-automatico.webp");
  });

  it("navega a Academia, Progreso y Configuración con estado actual anunciado", async () => {
    sembrarPreferencias({ apariencia: "light" });
    const app = montar();
    expect(document.documentElement.dataset.theme).toBe("light");
    await irA(app, "Academia");
    expect(app.get("#titulo-academia").text()).toBe("Academia de Estrategia");
    expect(app.findAll(".nav-boton")[2]?.attributes("aria-current")).toBe("page");
    const cabeceraAcademia = app.get(".academia .cabecera-seccion");
    expect(cabeceraAcademia.classes()).toContain("panel");
    expect(cabeceraAcademia.get(".cabecera-seccion-medallon").attributes("src")).toBe(
      "/art/jade-vi/portada/botones/academia.webp",
    );
    expect(cabeceraAcademia.get("h1#titulo-academia").text()).toBe("Academia de Estrategia");
    expect(app.text()).not.toContain("Capítulo IV");
    await irA(app, "Progreso");
    expect(app.get("#titulo-progreso").text()).toBe("Tu progreso");
    expect(app.find(".vista-progreso .contenedor").exists()).toBe(true);
    const cabeceraProgreso = app.get(".vista-progreso .cabecera-seccion");
    expect(cabeceraProgreso.classes()).toContain("panel");
    expect(cabeceraProgreso.get(".cabecera-seccion-medallon").attributes("src")).toBe(
      "/art/jade-vi/portada/honors-medallion.webp",
    );
    expect(cabeceraProgreso.get("h1#titulo-progreso").text()).toBe("Tu progreso");
    expect(app.text()).not.toContain("Capítulo III");
    await irA(app, "Configuración");
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
    expect(app.find(".preparacion").exists()).toBe(true);
    expect(app.find(".vista-configuracion .contenedor").exists()).toBe(true);
    expect(app.get(".vista-configuracion-escena").attributes("aria-hidden")).toBe("true");
    expect(app.get(".vista-configuracion-escena").classes()).toContain("escena-ambiental");
    const cabeceraConfiguracion = app.get(".vista-configuracion .cabecera-seccion");
    expect(cabeceraConfiguracion.classes()).toContain("panel");
    expect(cabeceraConfiguracion.get(".cabecera-seccion-medallon").attributes("src")).toBe(
      "/art/jade-vi/portada/botones/configurar.webp",
    );
    expect(cabeceraConfiguracion.get("h1#titulo-configuracion").text()).toBe("Prepara la partida");
    expect(cabeceraConfiguracion.get(".cabecera-seccion-descripcion").text()).toContain("adversario");
    expect(app.text()).not.toContain("Capítulo II");
  });
});

describe("preparación de partida", () => {
  it("presenta las tres variantes derivadas del catálogo con previsualizaciones reales", async () => {
    sembrarPreferencias();
    const app = montar();
    await app.get(".hero-acciones .hero-boton-configurar").trigger("click");
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
    const variantes = app.findAll(".tarjeta.variante");
    expect(variantes).toHaveLength(3);
    expect(variantes.map((tarjeta) => tarjeta.attributes("data-variante"))).toEqual([
      "imperial",
      "caballeria",
      "los-alamos",
    ]);
    for (const tarjeta of variantes) {
      expect(tarjeta.findAll("img.variante-pieza")).toHaveLength(6);
      expect(tarjeta.text()).not.toContain("Fila principal");
    }
    expect(variantes[2]?.text()).toContain("Sin alfiles");
    const tablero = app.get(".preparacion .previa-tablero .tablero.compacto");
    expect(tablero.findAll("g.pieza")).toHaveLength(24);
    await app.get('input[name="variante"][value="caballeria"]').setValue(true);
    expect(app.get(".preparacion .resumen legend").text()).toBe("Tu duelo");
    expect(app.get(".preparacion .resumen-datos").text()).toContain("Caballería");
    expect(app.get(".preparacion .previa-tablero .tablero.compacto").findAll("g.pieza")).toHaveLength(24);
    expect(app.get(".preparacion").text()).toContain(
      "Las blancas mueven siempre primero, elijas el color que elijas.",
    );
  });

  it("guarda los cambios de configuración y arranca la partida desde Comenzar el duelo", async () => {
    sembrarPreferencias();
    const app = montar();
    await app.get(".hero-acciones .hero-boton-configurar").trigger("click");
    await app.get('input[name="variante"][value="caballeria"]').setValue(true);
    await app.get('input[name="color"][value="negras"]').setValue(true);
    await app.get('[data-personaje="capitan"]').trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("El Capitán");
    await app.get(".ficha-elegir").trigger("click");
    await app.get('[data-nivel="experto"]').trigger("click");
    expect(app.get(".ficha-dialogo").text()).toContain("La Emperatriz");
    await app.get(".ficha-elegir").trigger("click");
    const guardado = leerRegistro("jade-vi.preferencias")?.datos;
    expect(guardado).toMatchObject({
      variante: "caballeria",
      color: "negras",
      personaje: "capitan",
      nivel: "experto",
    });
    const empezar = app.findAll(".preparacion button").find((b) => b.text() === "Comenzar el duelo");
    await empezar?.trigger("click");
    expect(expuesta(app).vista).toBe("juego");
    expect(app.get(".vista-juego-escena").classes()).toContain("escena-ambiental");
    expect(app.find(".tablero").exists()).toBe(true);
    expect(app.get(".arena-chips").text()).toContain("Caballería");
    expect(app.get(".arena-chips").text()).toContain("Experto");
    expect(app.get(".panel-jugador.humano .jugador-nombre").text()).toBe("El Capitán");
    const retratoHumano = app.get(".panel-jugador.humano .retrato");
    const retratoRival = app.get(".panel-jugador.rival .retrato");
    expect(retratoHumano.attributes("src")).toBe("/art/jade-vi/retratos/medallones/capitan.webp");
    expect(retratoRival.attributes("src")).toBe("/art/jade-vi/retratos/medallones/emperatriz.webp");
    expect(retratoHumano.attributes("width")).toBe("448");
    expect(retratoHumano.attributes("height")).toBe("448");
    expect(retratoRival.attributes("width")).toBe("448");
    expect(retratoRival.attributes("height")).toBe("448");
  });
});

describe("partida contra la máquina", () => {
  it("juega una jugada humana por el tablero, persiste y la máquina responde en asíncrono", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    expect(app.findAll(".boton-casilla")).toHaveLength(36);
    expect(app.findAll("g.pieza")).toHaveLength(24);
    expect(app.get(".estado-turno").text()).toContain("Tu turno");

    await jugarCasilla(app, "e2", "e3");
    expect(app.get(".historial-lista").text()).toContain("e2-e3");
    expect(app.get(".estado-turno-movimientos .estado-turno-valor").text()).toBe("1");
    const instantanea = leerRegistro("jade-vi.instantanea");
    expect(instantanea?.datos).toBeTruthy();
    const datos = instantanea?.datos as { partida: { historial: unknown[] } };
    expect(datos.partida.historial).toHaveLength(1);

    await asentar();
    expect(app.get(".historial-lista").findAll("li")).toHaveLength(2);
    expect(app.get(".estado-turno .estado-turno-texto").text()).toBe("Tu turno");
    expect(app.get(".arena .vitrina").findAll(".vitrina-logro")).toHaveLength(8);
  });

  it("reúne tiempo, turno y movimientos en la barra y simplifica los paneles con el rey asignado", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    expect(app.get(".panel-jugador.rival .jugador-nombre").text()).toBe("El Aprendiz");
    expect(app.get(".panel-jugador.rival .jugador-nivel").text()).toBe("Principiante");
    expect(app.get(".estado-turno .estado-turno-rol").text()).toBe("Turno del desafiante");
    expect(app.get(".estado-turno .estado-turno-texto").text()).toBe("Tu turno");
    expect(app.get(".estado-turno-tiempo .estado-turno-etiqueta").text()).toBe("Tiempo");
    expect(app.get(".estado-turno-tiempo .estado-turno-valor").text()).toMatch(/^\d+:\d{2}$/);
    expect(app.get(".estado-turno-movimientos .estado-turno-etiqueta").text()).toBe("Movimientos");
    expect(app.get(".estado-turno-movimientos .estado-turno-valor").text()).toBe("0");
    expect(app.findAll(".panel-jugador")).toHaveLength(2);
    expect(app.find(".panel-jugador .estado").exists()).toBe(false);
    expect(app.find(".panel-jugador .jugador-datos").exists()).toBe(false);
    expect(app.find(".panel-jugador .jugador-meta:not(.jugador-ayudas):not(.jugador-nivel)").exists()).toBe(
      false,
    );
    expect(app.get(".panel-jugador.humano .jugador-rey").attributes("src")).toBe(
      "/art/jade-vi/piezas/blancas-rey.webp",
    );
    expect(app.get(".panel-jugador.rival .jugador-rey").attributes("src")).toBe(
      "/art/jade-vi/piezas/negras-rey.webp",
    );
    expect(app.get(".panel-jugador.humano .jugador-ayudas-cifra").text()).toBe("0");
    expect(app.get(".bandeja-desafiante .bandeja-titulo").text()).toBe("Capturas al adversario");
    expect(app.get(".bandeja-adversario .bandeja-titulo").text()).toBe("Capturas al desafiante");
    expect(app.get(".bandeja-desafiante").attributes("aria-label")).toBe("Capturas al adversario");
    expect(app.get(".bandeja-adversario").attributes("aria-label")).toBe("Capturas al desafiante");
    expect(app.findAll(".juego-acciones .boton .icono")).toHaveLength(0);
    expect(app.get(".arena .vitrina-titulo").text()).toBe("La Vitrina de Honores");
    expect(app.get(".arena .vitrina-subtitulo").text()).toBe(
      "Cada victoria de El Estratega escribe una página de tu historia.",
    );
    expect(app.find(".arena .vitrina-pie").exists()).toBe(false);
    expect(app.get(".arena .vitrina").text()).not.toContain("condecoraciones conseguidas");
    expect(app.get(".arena .separador-duelo img").attributes("src")).toBe(
      "/art/jade-vi/ornamentos/separador.webp",
    );
  });

  it("agrupa las capturas de ambos bandos desde el historial real", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    let estado = crearEstadoInicial("imperial");
    const jugadas = [
      "c2-c3",
      "d5-d4",
      "c3-d4",
      "c5-d4",
      "e2-e3",
      "d4-e3",
      "d1-a4",
      "d6-d2",
      "b1-d2",
      "b5-b4",
    ];
    for (const jugada of jugadas) {
      const desde = indiceDeCasilla(jugada.slice(0, 2));
      const hasta = indiceDeCasilla(jugada.slice(3, 5));
      expect(desde).not.toBeNull();
      expect(hasta).not.toBeNull();
      if (desde === null || hasta === null) return;
      const movimiento = movimientosLegales(estado).find(
        (candidato) => candidato.desde === desde && candidato.hasta === hasta,
      );
      expect(movimiento).toBeDefined();
      if (!movimiento) return;
      const resultado = aplicarMovimiento(estado, movimiento);
      expect(resultado.ok).toBe(true);
      if (!resultado.ok) return;
      estado = resultado.estado;
    }
    (expuesta(app) as unknown as { partida: { estado: typeof estado } }).partida.estado = estado;
    await app.vm.$nextTick();

    const desafiante = app.findAll(".bandeja-desafiante .captura");
    const adversario = app.findAll(".bandeja-adversario .captura");
    expect(desafiante).toHaveLength(2);
    expect(adversario).toHaveLength(1);
    expect(desafiante.map((captura) => captura.get("img").attributes("src"))).toEqual([
      "/art/jade-vi/piezas/negras-dama.webp",
      "/art/jade-vi/piezas/negras-peon.webp",
    ]);
    expect(adversario[0]?.get("img").attributes("src")).toBe("/art/jade-vi/piezas/blancas-peon.webp");
    expect(adversario[0]?.get(".captura-contador").text()).toBe("×3");
    expect(adversario[0]?.get(".sr-only").text()).toBe("Peón de Blancas ×3.");
  });

  it("la sugerencia se calcula en el gestor, se muestra y contabiliza la ayuda", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const sugerir = botonTexto(app, "Sugerir jugada");
    await sugerir?.trigger("click");
    expect(app.get(".mensaje-ayuda").text()).toContain("Calculando jugada");
    await asentar();
    expect(app.get(".mensaje-ayuda").text()).toContain("Sugerencia:");
    expect(app.get(".jugador-ayudas-cifra").text()).toBe("1");
    expect(leerRegistro("jade-vi.instantanea")?.datos).toBeTruthy();
  });

  it("descarta una sugerencia obsoleta si la persona juega antes de que responda", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const sugerir = botonTexto(app, "Sugerir jugada");
    await sugerir?.trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    expect(app.get(".historial-lista").findAll("li")).toHaveLength(2);
    expect(app.find(".mensaje-ayuda").exists()).toBe(false);
    expect(app.get(".jugador-ayudas-cifra").text()).toBe("0");
  });

  it("el aviso usa el dominio, informa y contabiliza la ayuda", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const aviso = botonTexto(app, "Aviso");
    await aviso?.trigger("click");
    expect(app.get(".mensaje-ayuda").text().length).toBeGreaterThan(10);
    expect(app.get(".jugador-ayudas-cifra").text()).toBe("1");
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
      await app.get(".hero-acciones .hero-boton-jade").trigger("click");
      await asentar(3);
      expect(app.find(".error-ia").exists()).toBe(true);
      const retry = app.get(".error-ia .boton");
      delete (globalThis as { Worker?: unknown }).Worker;
      await retry.trigger("click");
      await asentar();
      expect(app.find(".error-ia").exists()).toBe(false);
      expect(app.get(".historial-lista").findAll("li")).toHaveLength(1);
      expect(app.get(".estado-turno .estado-turno-texto").text()).toBe("Tu turno");
    } finally {
      if (original === undefined) delete (globalThis as { Worker?: unknown }).Worker;
      else (globalThis as { Worker?: unknown }).Worker = original;
    }
  });

  it("el entrenamiento permite deshacer la última jugada humana y su respuesta", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas", modo: "entrenamiento" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    expect(app.get(".historial-lista").findAll("li")).toHaveLength(2);
    const deshacer = botonTexto(app, "Deshacer");
    expect(deshacer?.attributes("disabled")).toBeUndefined();
    await deshacer?.trigger("click");
    expect(app.get(".juego-historial").text()).toContain("Aún no hay jugadas.");
    expect(app.get(".jugador-ayudas-cifra").text()).toBe("1");
  });

  it("en entrenamiento no permite deshacer una partida ya terminada y cerrada", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas", modo: "entrenamiento" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const abandonar = botonTexto(app, "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((b) => b.text().includes("Sí, abandonar"));
    await confirmar?.trigger("click");
    await app.get(".dialogo.resultado").trigger("keydown", { key: "Escape" });
    const deshacer = botonTexto(app, "Deshacer");
    expect(deshacer?.attributes("disabled")).toBeDefined();
    expect(longitudHistorialGuardado()).toBe(1);
  });

  it("al pulsar Academia en la cabecera vuelve al índice aunque haya una lección abierta", async () => {
    sembrarPreferencias();
    const app = montar();
    await irA(app, "Academia");
    await app.get(".libro-accion").trigger("click");
    expect(app.find("#titulo-leccion").exists()).toBe(true);
    await irA(app, "Academia");
    expect(app.find("#titulo-leccion").exists()).toBe(false);
    expect(app.find("#titulo-academia").exists()).toBe(true);
  });
});

describe("diálogos y cierre de partida", () => {
  it("pide confirmación antes de empezar otra partida y cierra con Escape", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const abandonar = app.findAll(".juego-acciones .boton").find((b) => b.text() === "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((b) => b.text() === "Sí, abandonar");
    expect(confirmar?.classes()).toContain("destructivo");
    expect(confirmar?.classes()).not.toContain("primario");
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
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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
    expect(desbloqueo.text()).toContain("Condecoración de El Estratega");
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
    const logrosGuardados = leerRegistro("jade-vi.logros")?.datos;
    expect(logrosGuardados).toMatchObject({
      estratega: ["primera_victoria", "victoria_sin_ayudas"],
      ingeniera: [],
    });
  });

  it("restaura el foco al disparador original si el resultado se abre sobre una ficha", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const retrato = app.get(".panel-jugador.rival .retrato-boton");
    (retrato.element as HTMLElement).focus();
    await retrato.trigger("click");
    expect(document.activeElement).toBe(app.get(".ficha-dialogo").element);
    expuesta(app).partida = {
      ...(expuesta(app).partida as Record<string, unknown>),
      estado: {
        ...(expuesta(app).partida as { estado: Record<string, unknown> }).estado,
        terminacion: { resultado: "negras", motivo: "abandono" },
      },
      colorHumano: "blancas",
    } as never;
    expuesta(app).finalizarPartida();
    await app.vm.$nextTick();
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(app.find(".dialogo.resultado").exists()).toBe(true);
    expect(document.activeElement).toBe(app.get(".dialogo.resultado").element);
    await app.get(".dialogo.resultado").trigger("keydown", { key: "Escape" });
    await app.vm.$nextTick();
    expect(document.activeElement).toBe(retrato.element);
  });

  it("mantiene la prioridad del logro sobre el resultado y restaura el foco tras la cadena", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "normal", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const retrato = app.get(".panel-jugador.humano .retrato-boton");
    (retrato.element as HTMLElement).focus();
    await retrato.trigger("click");
    expect(document.activeElement).toBe(app.get(".ficha-dialogo").element);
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
    expect(app.find(".ficha-dialogo").exists()).toBe(false);
    expect(app.find(".dialogo.desbloqueo").exists()).toBe(true);
    expect(app.find(".dialogo.resultado").exists()).toBe(false);
    expect(document.activeElement).toBe(app.get(".dialogo.desbloqueo").element);
    await app.get(".dialogo.desbloqueo .boton.primario").trigger("click");
    await app.vm.$nextTick();
    expect(app.find(".dialogo.desbloqueo").exists()).toBe(true);
    await app.get(".dialogo.desbloqueo .boton.primario").trigger("click");
    await app.vm.$nextTick();
    expect(app.find(".dialogo.desbloqueo").exists()).toBe(false);
    expect(app.find(".dialogo.resultado").exists()).toBe(true);
    await app.get(".dialogo.resultado").trigger("keydown", { key: "Escape" });
    await app.vm.$nextTick();
    expect(document.activeElement).toBe(retrato.element);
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
      await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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

  it("al abandonar una partida en curso detiene el reloj y no deja celebración activa", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const reloj = expuesta(app).reloj;
    expect(reloj).not.toBeNull();
    const clearIntervalEspia = vi.spyOn(window, "clearInterval");
    await botonTexto(app, "Abandonar partida")?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((boton) => boton.text().includes("Sí, abandonar"));
    await confirmar?.trigger("click");
    await app.vm.$nextTick();
    expect(clearIntervalEspia).toHaveBeenCalledWith(reloj);
    expect(expuesta(app).reloj).toBeNull();
    expect(expuesta(app).celebracionVictoria).toBe(false);
    expect(expuesta(app).temporizadorCelebracion).toBeNull();
    expect(expuesta(app).logroActual).toBeNull();
    expect(expuesta(app).logrosPendientes).toEqual([]);
  });

  it("al abandonar tras una victoria con celebración activa limpia el temporizador", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "normal", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    forzarVictoria(app);
    await app.vm.$nextTick();
    expect(expuesta(app).celebracionVictoria).toBe(true);
    const temporizador = expuesta(app).temporizadorCelebracion;
    expect(temporizador).not.toBeNull();
    await cerrarDialogosDeLogro(app);
    if (app.find(".dialogo.resultado").exists()) {
      await app.get(".dialogo.resultado").trigger("keydown", { key: "Escape" });
      await app.vm.$nextTick();
    }
    expect(expuesta(app).celebracionVictoria).toBe(true);
    const clearTimeoutEspia = vi.spyOn(window, "clearTimeout");
    await botonTexto(app, "Abandonar partida")?.trigger("click");
    await app.vm.$nextTick();
    expect(clearTimeoutEspia).toHaveBeenCalledWith(temporizador);
    expect(expuesta(app).vista).toBe("inicio");
    expect(expuesta(app).celebracionVictoria).toBe(false);
    expect(expuesta(app).temporizadorCelebracion).toBeNull();
    expect(expuesta(app).logroActual).toBeNull();
    expect(expuesta(app).logrosPendientes).toEqual([]);
  });

  it("al empezar otra partida desde una partida en curso limpia el intervalo anterior", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const relojAnterior = expuesta(app).reloj;
    expect(relojAnterior).not.toBeNull();
    const clearIntervalEspia = vi.spyOn(window, "clearInterval");
    await botonTexto(app, "Nueva partida")?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((boton) => boton.text().includes("Sí, empezar"));
    await confirmar?.trigger("click");
    await app.vm.$nextTick();
    expect(clearIntervalEspia).toHaveBeenCalledWith(relojAnterior);
    expect(expuesta(app).reloj).not.toBeNull();
    expect(expuesta(app).reloj).not.toBe(relojAnterior);
  });

  it("al empezar otra partida con celebración activa limpia el temporizador y arranca el reloj", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "normal", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    forzarVictoria(app);
    await app.vm.$nextTick();
    await cerrarDialogosDeLogro(app);
    expect(app.find(".dialogo.resultado").exists()).toBe(true);
    const temporizador = expuesta(app).temporizadorCelebracion;
    expect(temporizador).not.toBeNull();
    const clearTimeoutEspia = vi.spyOn(window, "clearTimeout");
    await app.get(".dialogo.resultado .boton.primario").trigger("click");
    await app.vm.$nextTick();
    expect(clearTimeoutEspia).toHaveBeenCalledWith(temporizador);
    expect(expuesta(app).celebracionVictoria).toBe(false);
    expect(expuesta(app).temporizadorCelebracion).toBeNull();
    expect(expuesta(app).logroActual).toBeNull();
    expect(expuesta(app).logrosPendientes).toEqual([]);
    expect(expuesta(app).reloj).not.toBeNull();
    expect(expuesta(app).vista).toBe("juego");
  });

  it("al desmontar con el reloj activo se limpia el intervalo", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const reloj = expuesta(app).reloj;
    expect(reloj).not.toBeNull();
    const clearIntervalEspia = vi.spyOn(window, "clearInterval");
    app.unmount();
    wrapper = null;
    expect(clearIntervalEspia).toHaveBeenCalledWith(reloj);
    expect(expuesta(app).reloj).toBeNull();
  });

  it("al desmontar con celebración activa se limpia el temporizador", async () => {
    vi.useFakeTimers();
    sembrarPreferencias({ nivel: "normal", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    forzarVictoria(app);
    await app.vm.$nextTick();
    const temporizador = expuesta(app).temporizadorCelebracion;
    expect(temporizador).not.toBeNull();
    const clearTimeoutEspia = vi.spyOn(window, "clearTimeout");
    app.unmount();
    wrapper = null;
    expect(clearTimeoutEspia).toHaveBeenCalledWith(temporizador);
    expect(expuesta(app).celebracionVictoria).toBe(false);
    expect(expuesta(app).temporizadorCelebracion).toBeNull();
    expect(expuesta(app).logroActual).toBeNull();
    expect(expuesta(app).logrosPendientes).toEqual([]);
  });
});

describe("aspecto de aplicación", () => {
  it("conserva el alcance y el orden de las hojas externas y los selectores Vue de App y componentes extraídos", () => {
    const app = readFileSync("src/interfaz/app/App.vue", "utf8");
    const { descriptor } = parseSfc(app);
    expect(descriptor.styles.map((estilo) => estilo.scoped)).toEqual(Array(3).fill(true));
    expect(descriptor.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/app-base.css",
      "../estilos/comunes.css",
      "../estilos/app-dialogs-responsive.css",
    ]);
    expect(descriptor.styles.filter((estilo) => !estilo.src)).toEqual([]);

    const dialogoConfirmacion = readFileSync("src/interfaz/comun/DialogoConfirmacion.vue", "utf8");
    const { descriptor: descriptorConfirmacion } = parseSfc(dialogoConfirmacion);
    expect(descriptorConfirmacion.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorConfirmacion.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/dialogos.css",
    ]);

    const dialogoDesbloqueo = readFileSync("src/interfaz/progreso/DialogoDesbloqueo.vue", "utf8");
    const { descriptor: descriptorDesbloqueo } = parseSfc(dialogoDesbloqueo);
    expect(descriptorDesbloqueo.styles.map((estilo) => estilo.scoped)).toEqual([true, true, true]);
    expect(descriptorDesbloqueo.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/dialogos.css",
      "../estilos/dialogo-desbloqueo.css",
    ]);

    const dialogoResultado = readFileSync("src/interfaz/juego/DialogoResultado.vue", "utf8");
    const { descriptor: descriptorResultado } = parseSfc(dialogoResultado);
    expect(descriptorResultado.styles.map((estilo) => estilo.scoped)).toEqual([true, true, true]);
    expect(descriptorResultado.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/dialogos.css",
      "../estilos/dialogo-resultado.css",
    ]);

    const vistaJuego = readFileSync("src/interfaz/juego/VistaJuego.vue", "utf8");
    const { descriptor: descriptorVistaJuego } = parseSfc(vistaJuego);
    expect(descriptorVistaJuego.styles.map((estilo) => estilo.scoped)).toEqual([true, true, true]);
    expect(descriptorVistaJuego.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/juego-vista.css",
      null,
    ]);
    expect(
      descriptorVistaJuego.styles.filter((estilo) => !estilo.src).map((estilo) => estilo.content),
    ).toEqual([expect.stringContaining(".mesa-tablero :deep(.tablero.tablero)")]);

    const cronicaJuego = readFileSync("src/interfaz/juego/CronicaJuego.vue", "utf8");
    const { descriptor: descriptorCronicaJuego } = parseSfc(cronicaJuego);
    expect(descriptorCronicaJuego.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorCronicaJuego.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/juego-cronica.css",
    ]);

    const accionesJuego = readFileSync("src/interfaz/juego/AccionesJuego.vue", "utf8");
    const { descriptor: descriptorAccionesJuego } = parseSfc(accionesJuego);
    expect(descriptorAccionesJuego.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorAccionesJuego.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/juego-acciones.css",
    ]);

    const inicio = readFileSync("src/interfaz/inicio/VistaInicio.vue", "utf8");
    const { descriptor: descriptorInicio } = parseSfc(inicio);
    expect(descriptorInicio.styles.map((estilo) => estilo.scoped)).toEqual(Array(6).fill(true));
    expect(descriptorInicio.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/inicio-base.css",
      null,
      "../estilos/inicio-portada.css",
      null,
      "../estilos/inicio-responsive.css",
    ]);
    expect(descriptorInicio.styles.filter((estilo) => !estilo.src).map((estilo) => estilo.content)).toEqual([
      expect.stringContaining(".variante-previa :deep(.tablero)"),
      expect.stringContaining(".inicio-honores :deep(.vitrina)"),
    ]);

    const configuracion = readFileSync("src/interfaz/app/VistaConfiguracion.vue", "utf8");
    const { descriptor: descriptorConfiguracion } = parseSfc(configuracion);
    expect(descriptorConfiguracion.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorConfiguracion.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/configuracion.css",
    ]);

    const preparacion = readFileSync("src/interfaz/preparacion/PreparacionPartida.vue", "utf8");
    const { descriptor: descriptorPreparacion } = parseSfc(preparacion);
    expect(descriptorPreparacion.styles.map((estilo) => estilo.scoped)).toEqual([true]);
    expect(descriptorPreparacion.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/preparacion-base.css",
    ]);

    const preferencias = readFileSync("src/interfaz/preparacion/PreferenciasPartida.vue", "utf8");
    const { descriptor: descriptorPreferencias } = parseSfc(preferencias);
    expect(descriptorPreferencias.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorPreferencias.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/preparacion-comun.css",
      "../estilos/preparacion-preferencias.css",
    ]);

    const elenco = readFileSync("src/interfaz/preparacion/ElencoPartida.vue", "utf8");
    const { descriptor: descriptorElenco } = parseSfc(elenco);
    expect(descriptorElenco.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorElenco.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/preparacion-comun.css",
      "../estilos/preparacion-elenco.css",
    ]);

    const previa = readFileSync("src/interfaz/preparacion/PreviaPartida.vue", "utf8");
    const { descriptor: descriptorPrevia } = parseSfc(previa);
    expect(descriptorPrevia.styles.map((estilo) => estilo.scoped)).toEqual([true, true, true]);
    expect(descriptorPrevia.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/preparacion-comun.css",
      "../estilos/preparacion-previa.css",
      null,
    ]);
    expect(descriptorPrevia.styles.filter((estilo) => !estilo.src).map((estilo) => estilo.content)).toEqual([
      expect.stringContaining(".previa-tablero :deep(.tablero)"),
    ]);
    const preparacionComun = readFileSync("src/interfaz/estilos/preparacion-comun.css", "utf8");
    for (const selector of [".seccion {", ".rejilla {", ".tarjeta,", ".distintivo {"]) {
      expect(preparacionComun).toContain(selector);
    }

    const academia = readFileSync("src/interfaz/academia/Academia.vue", "utf8");
    const { descriptor: descriptorAcademia } = parseSfc(academia);
    expect(descriptorAcademia.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorAcademia.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/academia-comun.css",
      "../estilos/academia-base.css",
    ]);

    const indiceAcademia = readFileSync("src/interfaz/academia/IndiceAcademia.vue", "utf8");
    const { descriptor: descriptorIndiceAcademia } = parseSfc(indiceAcademia);
    expect(descriptorIndiceAcademia.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorIndiceAcademia.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/academia-comun.css",
      "../estilos/academia-indice.css",
    ]);

    const lecturaLeccion = readFileSync("src/interfaz/academia/LecturaLeccion.vue", "utf8");
    const { descriptor: descriptorLecturaLeccion } = parseSfc(lecturaLeccion);
    expect(descriptorLecturaLeccion.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorLecturaLeccion.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/academia-comun.css",
      "../estilos/academia-lectura.css",
    ]);

    const tallerLeccion = readFileSync("src/interfaz/academia/TallerLeccion.vue", "utf8");
    const { descriptor: descriptorTallerLeccion } = parseSfc(tallerLeccion);
    expect(descriptorTallerLeccion.styles.map((estilo) => estilo.scoped)).toEqual([true, true, true]);
    expect(descriptorTallerLeccion.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/academia-comun.css",
      "../estilos/academia-taller.css",
      null,
    ]);
    expect(
      descriptorTallerLeccion.styles.filter((estilo) => !estilo.src).map((estilo) => estilo.content),
    ).toEqual([expect.stringContaining(".tablero-zona :deep(.tablero)")]);
    const academiaComun = readFileSync("src/interfaz/estilos/academia-comun.css", "utf8");
    for (const selector of [
      ":where(.academia *, .academia *::before, .academia *::after) {",
      "h1,",
      "h2 {",
      "p {",
    ]) {
      expect(academiaComun).toContain(selector);
    }

    const vistaProgreso = readFileSync("src/interfaz/progreso/VistaProgreso.vue", "utf8");
    const { descriptor: descriptorVistaProgreso } = parseSfc(vistaProgreso);
    expect(descriptorVistaProgreso.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorVistaProgreso.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/progreso-comun.css",
      "../estilos/progreso-base.css",
    ]);

    const progresoCondecoraciones = readFileSync("src/interfaz/progreso/ProgresoCondecoraciones.vue", "utf8");
    const { descriptor: descriptorCondecoraciones } = parseSfc(progresoCondecoraciones);
    expect(descriptorCondecoraciones.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorCondecoraciones.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/progreso-comun.css",
      "../estilos/progreso-condecoraciones.css",
    ]);

    const progresoHistorial = readFileSync("src/interfaz/progreso/ProgresoHistorial.vue", "utf8");
    const { descriptor: descriptorHistorial } = parseSfc(progresoHistorial);
    expect(descriptorHistorial.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorHistorial.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/progreso-comun.css",
      "../estilos/progreso-historial.css",
    ]);

    const progresoComun = readFileSync("src/interfaz/estilos/progreso-comun.css", "utf8");
    for (const selector of [".bloque {", ".bloque h2 {", ".filtros {", ".filtro.activo,"]) {
      expect(progresoComun).toContain(selector);
    }

    const pie = readFileSync("src/interfaz/app/PieJade.vue", "utf8");
    const { descriptor: descriptorPie } = parseSfc(pie);
    expect(descriptorPie.styles.map((estilo) => estilo.scoped)).toEqual([true, true]);
    expect(descriptorPie.styles.map((estilo) => estilo.src ?? null)).toEqual([
      "../estilos/comunes.css",
      "../estilos/pie.css",
    ]);
    const comunes = readFileSync("src/interfaz/estilos/comunes.css", "utf8");
    for (const selector of [
      "h1:where(:not(.etiqueta)),",
      "h2:where(:not(.etiqueta)) {",
      "h3:where(:not(.etiqueta)) {",
      "p {",
    ]) {
      expect(comunes).toContain(selector);
    }
  });

  it("suprime el menú contextual en toda la aplicación", () => {
    const entrada = readFileSync("src/main.ts", "utf8");
    expect(entrada).toContain('window.addEventListener("contextmenu", (evento) => evento.preventDefault());');
    const escritorio = readFileSync("desktop/main.go", "utf8");
    expect(escritorio).toContain("DefaultContextMenuDisabled: true");
  });

  it("impide seleccionar texto salvo en campos editables y usa el estilo normal en los botones de diálogo", () => {
    const tema = readFileSync("src/interfaz/tema.css", "utf8");
    const inicioCuerpo = tema.indexOf("\nbody {");
    const cuerpo = tema.slice(inicioCuerpo, tema.indexOf("}", inicioCuerpo));
    expect(cuerpo).toContain("-webkit-user-select: none");
    expect(cuerpo).toContain("user-select: none");
    expect(tema).toContain(
      'input,\ntextarea,\n[contenteditable]:not([contenteditable="false"]) {\n  -webkit-user-select: text;\n  user-select: text;',
    );
    for (const selector of [
      ".dialogo .boton {",
      ".dialogo .boton::before {",
      ".dialogo .boton::after {",
      ".dialogo .boton:hover:not(:disabled) {",
      ".dialogo .boton:active:not(:disabled) {",
    ]) {
      expect(tema).toContain(selector);
    }
    const inicioBotones = tema.indexOf(".academia .boton,");
    const bloqueBotones = tema.slice(inicioBotones, tema.indexOf("}", inicioBotones));
    expect(bloqueBotones).toContain(".dialogo .boton");
    expect(bloqueBotones).toContain("border-image: none");
    expect(bloqueBotones).toContain("color: var(--jv-boton-laca-texto)");
  });

  it("centra todos los diálogos en el viewport, incluido el resultado y la promoción", () => {
    const nuevoCSS = leerEstilosApp();
    const inicioDialogo = nuevoCSS.indexOf("\n.dialogo {");
    const bloqueDialogo = nuevoCSS.slice(inicioDialogo, nuevoCSS.indexOf("}", inicioDialogo));
    expect(bloqueDialogo).toContain("position: fixed");
    expect(bloqueDialogo).toContain("top: 50%");
    expect(bloqueDialogo).toContain("left: 50%");
    expect(bloqueDialogo).toContain("transform: translate(-50%, -50%)");
    expect(nuevoCSS).toContain(
      ".dialogo .boton {\n  /* Niramit apoya los glifos bajos en la caja de línea: el relleno inferior extra los sube al centro visible. */\n  padding: 0.5rem 1.4rem 0.7rem;\n}",
    );
    const inicioResultado = nuevoCSS.indexOf("\n.dialogo.resultado {");
    const bloqueResultado = nuevoCSS.slice(inicioResultado, nuevoCSS.indexOf("}", inicioResultado));
    expect(bloqueResultado).not.toContain("top: auto");
    expect(bloqueResultado).not.toContain("bottom:");
    expect(bloqueResultado).not.toContain("translateX(-50%)");
    const tablero = readFileSync("src/interfaz/juego/TableroAjedrez.vue", "utf8");
    const inicioPromocion = tablero.indexOf("\n.overlay-promocion {");
    const bloquePromocion = tablero.slice(inicioPromocion, tablero.indexOf("}", inicioPromocion));
    expect(bloquePromocion).toContain("position: fixed");
    expect(bloquePromocion).toContain("place-items: center");
  });
});

describe("recuperación tras recargar", () => {
  it("recupera la partida en curso y continúa desde el tablero", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const historialAntes = app.get(".historial-lista").findAll("li").length;
    expect(historialAntes).toBe(2);
    wrapper?.unmount();
    wrapper = null;

    const otra = montar();
    const continuar = otra.get(".hero-continuar");
    expect(continuar.text()).toContain("Continuar partida");
    await continuar.trigger("click");
    expect(expuesta(otra).vista).toBe("juego");
    expect(otra.get(".historial-lista").findAll("li")).toHaveLength(2);
  });

  it("recupera una partida al recargar durante el turno de la máquina y la máquina retoma", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "d2", "d3");
    wrapper?.unmount();
    wrapper = null;

    const otra = montar();
    const continuar = otra.get(".hero-continuar");
    await continuar.trigger("click");
    await asentar();
    expect(otra.get(".historial-lista").findAll("li")).toHaveLength(2);
    expect(otra.get(".estado-turno .estado-turno-texto").text()).toBe("Tu turno");
  });

  it("ante un fallo al guardar el historial conserva la instantánea y repara el cierre al recargar", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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

  it("si el cierre sigue fallando al recargar conserva la instantánea y reintenta", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    fallarClave = "jade-vi.historial";
    const abandonar = app.findAll(".juego-acciones .boton").find((b) => b.text() === "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((b) => b.text() === "Sí, abandonar");
    await confirmar?.trigger("click");
    expect(app.find(".aviso-almacen").exists()).toBe(true);
    wrapper?.unmount();
    wrapper = null;

    const segunda = montar();
    expect(segunda.find(".aviso-almacen").exists()).toBe(true);
    expect(window.localStorage.getItem("jade-vi.historial")).toBeNull();
    expect(window.localStorage.getItem("jade-vi.instantanea")).not.toBeNull();
    segunda.unmount();
    wrapper = null;
    fallarClave = null;

    const tercera = montar();
    expect(longitudHistorialGuardado()).toBe(1);
    expect(window.localStorage.getItem("jade-vi.instantanea")).toBeNull();
    expect(tercera.find(".aviso-almacen").exists()).toBe(false);
  });

  it("recupera una serie tras recargar la partida terminal sin duplicar ronda ni historial", async () => {
    sembrarPreferencias({
      nivel: "principiante",
      color: "blancas",
      modo: "mejor_de_tres",
    });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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
    await otra.get(".hero-continuar").trigger("click");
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
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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

  it("siguiente ronda usa el nivel y la variante de la serie aunque cambien las preferencias", async () => {
    sembrarPreferencias({
      nivel: "principiante",
      variante: "imperial",
      color: "blancas",
      modo: "mejor_de_tres",
    });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const idInicial = expuesta(app).partida?.id;
    expect(idInicial).toMatch(/-r1$/);
    await irA(app, "Configuración");
    await app.get('input[name="variante"][value="caballeria"]').setValue(true);
    await app.get('.preparacion [data-nivel="experto"]').trigger("click");
    await app.get(".ficha-elegir").trigger("click");
    expect(expuesta(app).variante).toBe("caballeria");
    expect(expuesta(app).nivel).toBe("experto");
    expect(expuesta(app).partida?.id).toBe(idInicial);
    await irA(app, "Jugar");
    forzarVictoria(app);
    await app.vm.$nextTick();
    await cerrarDialogosDeLogro(app);
    const siguiente = app
      .get(".dialogo.resultado")
      .findAll(".boton")
      .find((boton) => boton.text() === "Siguiente ronda");
    await siguiente?.trigger("click");
    expect(expuesta(app).partida?.id).toMatch(/-r2$/);
    const nueva = leerRegistro("jade-vi.instantanea")?.datos as {
      partida: { nivel: string; variante: string };
    };
    expect(nueva.partida.nivel).toBe("principiante");
    expect(nueva.partida.variante).toBe("imperial");
  });
});

describe("integraciones de Academia y Progreso", () => {
  it("la Academia muestra las ocho lecciones y «Jugar una partida» abre la configuración", async () => {
    sembrarPreferencias();
    const app = montar();
    await irA(app, "Academia");
    expect(app.findAll(".libro")).toHaveLength(8);
    await app.findAll(".libro-accion")[0]?.trigger("click");
    expect(app.get("#titulo-leccion").text()).toBe("El tablero y las piezas");
    const practicar = app.findAll(".practicar .boton").find((b) => b.text().includes("Jugar una partida"));
    await practicar?.trigger("click");
    expect(expuesta(app).vista).toBe("configuracion");
    expect(app.get("#titulo-configuracion").text()).toBe("Prepara la partida");
  });

  it("muestra las condecoraciones del personaje activo y las del personaje de la partida", async () => {
    sembrarPreferencias({ personaje: "ingeniera", nivel: "normal", color: "blancas" });
    const base = {
      fecha: "2026-12-24T10:00:00.000Z",
      variante: "imperial",
      modo: "clasica",
      nivel: "normal",
      resultado: "victoria",
      duracionMs: 60_000,
      movimientos: 12,
      ayudas: 0,
      serie: null,
    };
    window.localStorage.setItem(
      "jade-vi.historial",
      JSON.stringify({
        version: 1,
        datos: [
          { ...base, partidaId: "jv-estratega-1", personaje: "estratega" },
          { ...base, partidaId: "jv-ingeniera-1", personaje: "ingeniera" },
        ],
      }),
    );
    const app = montar();
    const vitrina = app.get(".inicio-honores .vitrina");
    expect(vitrina.findAll(".vitrina-logro.desbloqueada")).toHaveLength(2);
    expect(app.get(".inicio-honores-contador").text()).toBe(
      "La Ingeniera: 2 de 8 condecoraciones conseguidas.",
    );
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    expect(app.get(".arena .vitrina-subtitulo").text()).toBe(
      "Cada victoria de La Ingeniera escribe una página de tu historia.",
    );
    await irA(app, "Progreso");
    expect(app.get(".logros-cabecera .logros-contador").text()).toBe("2 / 8");
    await app.findAll(".logros-personajes .filtro")[0]?.trigger("click");
    expect(app.get(".logros-cabecera .logros-contador").text()).toBe("2 / 8");
    expect(app.get(".logros-cabecera .sr-only").text().trim()).toBe("El Estratega: 2 de 8 desbloqueadas.");
  });

  it("Progreso deriva datos reales del historial guardado", async () => {
    sembrarPreferencias();
    const registro = {
      fecha: "2026-12-24T10:00:00.000Z",
      partidaId: "jv-seed-1",
      personaje: "estratega",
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
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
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

describe("sincronización entre pestañas", () => {
  it("sincroniza historial y logros remotos sin reescribirlos", async () => {
    sembrarPreferencias();
    const app = montar();
    const registro = {
      fecha: "2026-12-24T10:00:00.000Z",
      partidaId: "jv-remota-1",
      personaje: "estratega",
      variante: "imperial",
      modo: "clasica",
      nivel: "normal",
      resultado: "victoria",
      duracionMs: 60_000,
      movimientos: 12,
      ayudas: 0,
      serie: null,
    };
    const logros = {
      ...LOGROS_POR_PERSONAJE_VACIO,
      estratega: ["serie_ganada"],
    };
    const historialCrudo = JSON.stringify({ version: 1, datos: [registro] });
    const logrosCrudo = JSON.stringify({ version: 1, datos: logros });
    window.localStorage.setItem(CLAVES.historial, historialCrudo);
    window.localStorage.setItem(CLAVES.logros, logrosCrudo);
    const espia = vi.spyOn(window.localStorage, "setItem");
    dispararStorage(CLAVES.historial);
    dispararStorage(CLAVES.logros);
    await asentar();
    expect(espia).not.toHaveBeenCalled();
    expect(expuesta(app).historial).toHaveLength(1);
    expect(expuesta(app).logros.estratega).toEqual(["serie_ganada"]);
    expect(window.localStorage.getItem(CLAVES.historial)).toBe(historialCrudo);
    expect(window.localStorage.getItem(CLAVES.logros)).toBe(logrosCrudo);
    await irA(app, "Progreso");
    expect(app.findAll(".tabla-historial tbody tr")).toHaveLength(1);
    expect(app.get(".logros-cabecera .logros-contador").text()).toBe("3 / 8");
  });

  it("no borra ni reescribe registros ajenos corruptos al sincronizar", async () => {
    sembrarPreferencias();
    const app = montar();
    const historialRoto = "{roto";
    window.localStorage.setItem(CLAVES.historial, historialRoto);
    const espia = vi.spyOn(window.localStorage, "setItem");
    dispararStorage(CLAVES.historial);
    await asentar();
    expect(espia).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(CLAVES.historial)).toBe(historialRoto);
    expect(expuesta(app).historial).toEqual([]);
  });

  it("aplica preferencias remotas sin eco de watchers ni reescritura", async () => {
    sembrarPreferencias({
      apariencia: "",
      sonido: false,
      nivel: "principiante",
      modo: "clasica",
      variante: "imperial",
      color: "blancas",
      ayudas: true,
      personaje: "estratega",
    });
    const app = montar();
    const remotas = {
      apariencia: "dark",
      sonido: true,
      nivel: "normal",
      modo: "clasica",
      variante: "caballeria",
      color: "blancas",
      ayudas: false,
      personaje: "ingeniera",
    };
    const crudo = JSON.stringify({ version: 1, datos: remotas });
    window.localStorage.setItem(CLAVES.preferencias, crudo);
    const espia = vi.spyOn(window.localStorage, "setItem");
    dispararStorage(CLAVES.preferencias);
    await asentar();
    expect(espia).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(CLAVES.preferencias)).toBe(crudo);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(app.get('.cabecera-acciones .boton-icono[aria-label="Sonido"]').attributes("aria-pressed")).toBe(
      "true",
    );
    expect(expuesta(app).nivel).toBe("normal");
    expect(expuesta(app).variante).toBe("caballeria");
    expect(expuesta(app).color).toBe("blancas");
    expect(expuesta(app).ayudasActivas).toBe(false);
    expect(expuesta(app).personaje).toBe("ingeniera");
  });

  it("en una partida sin jugadas adopta las preferencias remotas y arranca la IA sin escribir ni bloquearse", async () => {
    const original = (globalThis as { Worker?: unknown }).Worker;
    WorkerDiferido.instancias = [];
    (globalThis as { Worker?: unknown }).Worker = WorkerDiferido;
    try {
      sembrarPreferencias({ color: "blancas", nivel: "principiante", personaje: "estratega" });
      const app = montar();
      await app.get(".hero-acciones .hero-boton-jade").trigger("click");
      const idInicial = expuesta(app).partida?.id;
      expect(idInicial).toBeTruthy();
      const remotas = {
        apariencia: "",
        sonido: true,
        nivel: "normal",
        modo: "clasica",
        variante: "imperial",
        color: "negras",
        ayudas: true,
        personaje: "capitan",
      };
      const crudo = JSON.stringify({ version: 1, datos: remotas });
      window.localStorage.setItem(CLAVES.preferencias, crudo);
      const instantaneaAntes = window.localStorage.getItem(CLAVES.instantanea);
      const espia = vi.spyOn(window.localStorage, "setItem");
      dispararStorage(CLAVES.preferencias);
      await asentar();
      expect(espia).not.toHaveBeenCalled();
      expect(window.localStorage.getItem(CLAVES.preferencias)).toBe(crudo);
      expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(instantaneaAntes);
      expect(expuesta(app).partida?.id).not.toBe(idInicial);
      expect(expuesta(app).partida?.colorHumano).toBe("negras");
      expect(expuesta(app).personaje).toBe("capitan");
      expect(app.find(".aviso-almacen").exists()).toBe(false);

      const trabajador = WorkerDiferido.instancias[0];
      expect(trabajador).toBeDefined();
      const peticion = trabajador?.peticiones[0];
      expect(peticion).toBeDefined();
      expect(trabajador?.terminado).toBe(false);
      expect(app.get(".panel-jugador.rival .jugador-nombre").text()).toBe("El General");
      const estadoInicial = crearEstadoInicial("imperial");
      const movimientoIa = movimientosLegales(estadoInicial)[0];
      if (!movimientoIa) throw new Error("Falta movimiento legal de la máquina");
      espia.mockClear();
      trabajador?.onmessage?.({
        data: {
          tipo: "resultado",
          id: peticion?.id,
          resultado: {
            movimiento: movimientoIa,
            nodos: 1,
            profundidad: 1,
            tiempoMs: 1,
            motivoFin: "completada",
            valor: 0,
          },
        },
      });
      await asentar();
      expect(espia.mock.calls.map(([clave]) => clave)).toEqual([CLAVES.instantanea]);
      expect(window.localStorage.getItem(CLAVES.preferencias)).toBe(crudo);
      expect(expuesta(app).partida?.estado.historial).toHaveLength(1);
      expect(app.get(".historial-lista").text()).toContain("-");
    } finally {
      if (original === undefined) delete (globalThis as { Worker?: unknown }).Worker;
      else (globalThis as { Worker?: unknown }).Worker = original;
    }
  });

  it("un cambio local de configuración en partida sin jugadas actualiza la instantánea", async () => {
    sembrarPreferencias({ color: "blancas", nivel: "principiante", personaje: "estratega" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const idInicial = expuesta(app).partida?.id;
    await irA(app, "Configuración");
    await app.get('input[name="color"][value="negras"]').setValue(true);
    await asentar();
    expect(expuesta(app).partida?.id).not.toBe(idInicial);
    expect(expuesta(app).partida?.colorHumano).toBe("negras");
    const guardada = leerRegistro(CLAVES.instantanea)?.datos as {
      partida: { id: string; colorHumano: string; historial: unknown[] };
    };
    expect(guardada.partida.id).toBe(expuesta(app).partida?.id);
    expect(guardada.partida.colorHumano).toBe("negras");
    expect(guardada.partida.historial).toHaveLength(0);
  });

  it("protege la instantánea externa, cancelar no sobrescribe y confirmar recupera el guardado", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const externa = instantaneaDePrueba("jv-otra", true);
    window.localStorage.setItem(CLAVES.instantanea, externa);
    dispararStorage(CLAVES.instantanea);
    await app.vm.$nextTick();
    const aviso = app.find(".aviso-almacen");
    expect(aviso.exists()).toBe(true);
    expect(aviso.text()).toContain("Otra pestaña");
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externa);
    const estado = (expuesta(app).partida as unknown as { estado: Parameters<typeof movimientosLegales>[0] })
      .estado;
    const movimientoLocal = movimientosLegales(estado)[0];
    if (!movimientoLocal) throw new Error("Falta movimiento legal local");
    await jugarCasilla(
      app,
      casillaDeIndice(movimientoLocal.desde) ?? "",
      casillaDeIndice(movimientoLocal.hasta) ?? "",
    );
    await asentar();
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externa);

    const abrirNueva = botonTexto(app, "Nueva partida");
    await abrirNueva?.trigger("click");
    expect(app.find(".dialogo.confirmacion").exists()).toBe(true);
    const cancelar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((boton) => boton.text().includes("Seguir jugando"));
    await cancelar?.trigger("click");
    expect(app.find(".dialogo.confirmacion").exists()).toBe(false);
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externa);
    expect(app.find(".aviso-almacen").exists()).toBe(true);

    await botonTexto(app, "Nueva partida")?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((boton) => boton.text().includes("Sí, empezar"));
    await confirmar?.trigger("click");
    await asentar();
    expect(app.find(".aviso-almacen").exists()).toBe(false);
    const guardada = leerRegistro(CLAVES.instantanea)?.datos as { partida: { id: string } };
    expect(guardada.partida.id).not.toBe("jv-otra");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const trasJugada = leerRegistro(CLAVES.instantanea)?.datos as {
      partida: { id: string; historial: unknown[] };
    };
    expect(trasJugada.partida.id).toBe(guardada.partida.id);
    expect(trasJugada.partida.historial.length).toBeGreaterThan(0);
  });

  it("sin jugadas ni serie no bloquea, ni al eliminar la instantánea; con serie en curso sí protege", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas", modo: "clasica" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const externa = instantaneaDePrueba("jv-externa", false);
    window.localStorage.setItem(CLAVES.instantanea, externa);
    dispararStorage(CLAVES.instantanea);
    await asentar();
    expect(app.find(".aviso-almacen").exists()).toBe(false);
    window.localStorage.removeItem(CLAVES.instantanea);
    dispararStorage(CLAVES.instantanea);
    await asentar();
    expect(app.find(".aviso-almacen").exists()).toBe(false);
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const local = leerRegistro(CLAVES.instantanea)?.datos as { partida: { id: string } };
    expect(local.partida.id).not.toBe("jv-externa");
    wrapper?.unmount();
    wrapper = null;

    sembrarPreferencias({ nivel: "principiante", color: "blancas", modo: "mejor_de_tres" });
    window.localStorage.removeItem(CLAVES.instantanea);
    const serie = montar();
    await serie.get(".hero-acciones .hero-boton-jade").trigger("click");
    const externaSerie = instantaneaDePrueba("jv-externa-serie", false);
    window.localStorage.setItem(CLAVES.instantanea, externaSerie);
    dispararStorage(CLAVES.instantanea);
    await serie.vm.$nextTick();
    expect(serie.find(".aviso-almacen").text()).toContain("Otra pestaña");
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externaSerie);
    serie.unmount();
    wrapper = null;
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externaSerie);
  });

  it("el cierre de la partida y el desmontaje tras cambio externo conservan la instantánea ajena", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    const externa = instantaneaDePrueba("jv-otra", true);
    window.localStorage.setItem(CLAVES.instantanea, externa);
    dispararStorage(CLAVES.instantanea);
    await app.vm.$nextTick();
    const abandonar = botonTexto(app, "Abandonar partida");
    await abandonar?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((boton) => boton.text().includes("Sí, abandonar"));
    await confirmar?.trigger("click");
    await asentar();
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externa);
    expect(longitudHistorialGuardado()).toBe(1);
    wrapper?.unmount();
    wrapper = null;
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(externa);
  });

  it("conserva una instantánea incompatible recibida al confirmar una partida nueva", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    const semilla = JSON.stringify({ version: 2, datos: { futura: true } });
    window.localStorage.setItem(CLAVES.instantanea, semilla);
    dispararStorage(CLAVES.instantanea);
    await asentar();
    await botonTexto(app, "Nueva partida")?.trigger("click");
    const confirmar = app
      .get(".dialogo.confirmacion")
      .findAll(".boton")
      .find((boton) => boton.text().includes("Sí, empezar"));
    expect(confirmar).toBeDefined();
    await confirmar?.trigger("click");
    await asentar();
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(semilla);
    expect(app.find(".aviso-almacen").text()).toContain("versión no admitida");
  });

  it("conserva una instantánea incompatible al iniciar y jugar una partida nueva", async () => {
    const semilla = JSON.stringify({ version: 2, datos: { futura: true } });
    window.localStorage.setItem(CLAVES.instantanea, semilla);
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    expect(app.find(".aviso-almacen").text()).toContain("versión no admitida");
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBe(semilla);
    expect(app.find(".aviso-almacen").exists()).toBe(true);
  });

  it("una eliminación externa de la instantánea con jugadas bloquea y desmontar no la recrea", async () => {
    sembrarPreferencias({ nivel: "principiante", color: "blancas" });
    const app = montar();
    await app.get(".hero-acciones .hero-boton-jade").trigger("click");
    await jugarCasilla(app, "e2", "e3");
    await asentar();
    window.localStorage.removeItem(CLAVES.instantanea);
    dispararStorage(CLAVES.instantanea);
    await app.vm.$nextTick();
    expect(app.find(".aviso-almacen").text()).toContain("Otra pestaña");
    wrapper?.unmount();
    wrapper = null;
    expect(window.localStorage.getItem(CLAVES.instantanea)).toBeNull();
  });

  it("la IA tardía de la partida sustituida no se aplica al adoptar preferencias remotas", async () => {
    const original = (globalThis as { Worker?: unknown }).Worker;
    WorkerDiferido.instancias = [];
    (globalThis as { Worker?: unknown }).Worker = WorkerDiferido;
    try {
      sembrarPreferencias({ color: "negras", nivel: "principiante", personaje: "estratega" });
      const app = montar();
      await app.get(".hero-acciones .hero-boton-jade").trigger("click");
      const idInicial = expuesta(app).partida?.id;
      const trabajadorViejo = WorkerDiferido.instancias[0];
      expect(trabajadorViejo).toBeDefined();
      expect(trabajadorViejo?.terminado).toBe(false);
      const remotas = {
        apariencia: "",
        sonido: true,
        nivel: "normal",
        modo: "clasica",
        variante: "imperial",
        color: "blancas",
        ayudas: true,
        personaje: "estratega",
      };
      const crudo = JSON.stringify({ version: 1, datos: remotas });
      window.localStorage.setItem(CLAVES.preferencias, crudo);
      dispararStorage(CLAVES.preferencias);
      await asentar();
      expect(trabajadorViejo?.terminado).toBe(true);
      expect(trabajadorViejo?.onmessage).toBeNull();
      expect(expuesta(app).partida?.id).not.toBe(idInicial);
      expect(expuesta(app).partida?.colorHumano).toBe("blancas");
      expect(expuesta(app).nivel).toBe("normal");
      expect(app.find(".error-ia").exists()).toBe(false);
      expect(window.localStorage.getItem(CLAVES.preferencias)).toBe(crudo);
      expect(expuesta(app).partida?.estado.historial).toHaveLength(0);
    } finally {
      if (original === undefined) delete (globalThis as { Worker?: unknown }).Worker;
      else (globalThis as { Worker?: unknown }).Worker = original;
    }
  });
});

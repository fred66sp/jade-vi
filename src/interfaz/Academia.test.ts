// @vitest-environment jsdom
/**
 * Pruebas de la Academia de Estrategia: índice de lecciones, demostración
 * guiada con el motor, ejercicio interactivo, pestañas accesibles y ausencia
 * de persistencia.
 */
import { readFileSync } from "node:fs";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  aMovimiento,
  esJugadaCorrecta,
  estadoDemostracion,
  estadoEjercicio,
  LECCIONES,
  type Leccion,
  solucionesValidas,
} from "../academia/index.ts";
import {
  aplicarMovimiento,
  type EstadoPartida,
  type Movimiento,
  movimientosLegales,
} from "../motor/index.ts";
import Academia from "./academia/Academia.vue";
import TableroAjedrez from "./juego/TableroAjedrez.vue";
import { t } from "./textos.ts";

let wrapper: VueWrapper | null = null;
let host: HTMLElement | null = null;

function montar(): VueWrapper {
  wrapper?.unmount();
  host?.remove();
  host = document.createElement("div");
  document.body.appendChild(host);
  wrapper = mount(Academia, { attachTo: host });
  return wrapper;
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  host?.remove();
  host = null;
  vi.restoreAllMocks();
});

function noNulo<T>(valor: T | null): T {
  if (valor === null) throw new Error("El motor no construyó el valor de prueba");
  return valor;
}

function aplicar(estado: EstadoPartida, movimiento: Movimiento): EstadoPartida {
  const resultado = aplicarMovimiento(estado, movimiento);
  if (!resultado.ok) throw new Error("El movimiento de prueba debía ser legal");
  return resultado.estado;
}

function nombreCasilla(indice: number): string {
  const fila = Math.floor(indice / 6);
  const columna = indice % 6;
  return `${"abcdef"[columna] ?? "a"}${fila + 1}`;
}

async function abrir(app: VueWrapper, indice = 0): Promise<void> {
  const libro = app.findAll(".libro")[indice];
  if (!libro) throw new Error(`No existe el libro ${indice}`);
  const accion = libro.find(".libro-accion");
  if (!accion.exists()) throw new Error(`No existe el botón de abrir en el libro ${indice}`);
  await accion.trigger("click");
}

async function irAPractica(app: VueWrapper): Promise<void> {
  await app.get("#tab-practica").trigger("click");
}

async function jugar(app: VueWrapper, movimiento: Movimiento): Promise<void> {
  await app.get(`button[data-casilla="${nombreCasilla(movimiento.desde)}"]`).trigger("click");
  await app.get(`button[data-casilla="${nombreCasilla(movimiento.hasta)}"]`).trigger("click");
  if (movimiento.promocion !== null) {
    await app.get(`.opcion-promocion[data-promocion="${movimiento.promocion}"]`).trigger("click");
  }
}

function botonPorTexto(app: VueWrapper, texto: string): ReturnType<VueWrapper["get"]> {
  const boton = app.findAll("#panel-practica button").find((candidato) => candidato.text().trim() === texto);
  if (!boton) throw new Error(`No existe el botón «${texto}»`);
  return boton;
}

function estadoInicialEjercicio(leccion: Leccion): EstadoPartida {
  return noNulo(estadoEjercicio(leccion.ejercicio));
}

function solucionDe(leccion: Leccion): Movimiento {
  const soluciones = solucionesValidas(estadoInicialEjercicio(leccion), leccion.ejercicio.paso.criterio);
  const solucion = soluciones[0];
  if (!solucion) throw new Error(`La lección ${leccion.id} no tiene solución`);
  return solucion;
}

function jugadaIncorrecta(leccion: Leccion): Movimiento {
  const legal = movimientosLegales(estadoInicialEjercicio(leccion));
  const incorrecta = legal.find((movimiento) => !esJugadaCorrecta(leccion.ejercicio, movimiento));
  if (!incorrecta) throw new Error(`La lección ${leccion.id} no tiene jugada incorrecta`);
  return incorrecta;
}

describe("Academia de Estrategia", () => {
  it("comparte el acabado de laca y oro cálido con Progreso y Configuración", () => {
    const fuente = readFileSync("src/interfaz/tema.css", "utf8");
    const bloque = fuente.slice(fuente.indexOf(".academia .boton,"));
    for (const ambito of [".academia .boton", ".vista-progreso .boton", ".vista-configuracion .boton"]) {
      expect(bloque).toContain(ambito);
    }
    expect(bloque).toContain("border-image: none");
    expect(bloque).toContain("color: var(--jv-boton-laca-texto)");
    expect(bloque).toContain("background: var(--jv-boton-laca-fondo)");
    expect(bloque.slice(0, 1000)).toContain("padding: 0.6rem 1.4rem");
    expect(bloque).toContain(".academia .boton:hover:not(:disabled)");
    expect(bloque).toContain(".academia .boton:active:not(:disabled)");
    const primario = fuente.slice(fuente.indexOf(".boton.primario {"));
    expect(primario).toContain("radial-gradient(120% 100% at 50% 0%, #25755f");
    expect(primario).toContain("color: #f0d48e");
    expect(primario.slice(0, 1000)).toContain("border-image: none");
    const academia = readFileSync("src/interfaz/estilos/academia-indice.css", "utf8");
    const tarjeta = academia.slice(academia.indexOf(".libro {"));
    expect(tarjeta.slice(0, 800)).toContain("var(--jv-ficha-contenido-1)");
    expect(tarjeta.slice(0, 800)).toContain("var(--jv-ficha-contenido-2)");
  });

  it("vuelve arriba al abrir una lección y al navegar a otra", async () => {
    const app = montar();
    document.documentElement.scrollTop = 300;
    await abrir(app);
    expect(document.documentElement.scrollTop).toBe(0);
    const siguiente = app.findAll(".navegacion button")[1];
    document.documentElement.scrollTop = 300;
    await siguiente?.trigger("click");
    expect(document.documentElement.scrollTop).toBe(0);
    expect(app.get("h1").text()).toBe(LECCIONES[1]?.titulo);
  });

  it("presenta el índice con ocho libros, portadas, botones reales y sin paneles redundantes", () => {
    const app = montar();
    expect(app.get("h1").text()).toBe(t("academia.titulo"));
    expect(app.get(".cabecera-seccion-descripcion").text()).toBe(
      "Ocho tratados de estrategia con demostraciones y ejercicios interactivos",
    );
    expect(app.get(".cabecera-seccion-medallon").attributes("src")).toBe(
      "/art/jade-vi/portada/botones/academia.webp",
    );
    const libros = app.findAll(".libro");
    expect(libros).toHaveLength(8);
    expect(app.findAll(".libro-portada img").map((img) => img.attributes("src"))).toEqual(
      LECCIONES.map((leccion) => `/art/jade-vi/academia-${leccion.id}.webp`),
    );
    expect(app.findAll(".libro-titulo").map((titulo) => titulo.text())).toEqual(
      LECCIONES.map((leccion) => leccion.titulo),
    );
    expect(app.findAll(".libro-numero").map((numero) => numero.text())).toEqual(
      LECCIONES.map((leccion) => leccion.numero),
    );
    expect(app.find(".introduccion").exists()).toBe(false);
    expect(app.find(".indice-cabecera").exists()).toBe(false);
    expect(app.find(".indice .chip").exists()).toBe(false);
    expect(app.get(".indice").element.tagName).toBe("SECTION");
    expect(app.get(".indice").attributes("aria-label")).toBe(t("academia.indice"));
    for (const [indice, leccion] of LECCIONES.entries()) {
      const libro = libros[indice];
      expect(libro?.element.tagName).toBe("ARTICLE");
      const accion = libro?.find("button.libro-accion");
      expect(accion?.exists()).toBe(true);
      expect(accion?.text()).toBe(t("academia.abrirLeccion"));
      expect(accion?.classes()).toContain("boton");
      expect(accion?.classes()).toContain("primario");
      expect(accion?.attributes("aria-label")).toBe(
        `${t("academia.abrirLeccion")} ${leccion.numero}: ${leccion.titulo}`,
      );
      expect(accion?.attributes("aria-label")?.startsWith(t("academia.abrirLeccion"))).toBe(true);
      expect(libro?.findAll(".chip")).toHaveLength(0);
    }
  });

  it("muestra la escena ambiental y la navegación con los títulos de destino", async () => {
    const app = montar();
    expect(app.get(".academia-escena").attributes("aria-hidden")).toBe("true");
    expect(app.get(".academia-escena").classes()).toContain("escena-ambiental");
    expect(app.find(".academia > .contenedor").exists()).toBe(true);
    await abrir(app, 0);
    expect(app.get(".academia-escena").attributes("aria-hidden")).toBe("true");
    const navegacion = app.get(".navegacion").findAll("button");
    expect(navegacion).toHaveLength(2);
    expect(navegacion[0]?.text()).toContain(t("academia.anterior"));
    expect(navegacion[0]?.attributes("disabled")).toBeDefined();
    expect(navegacion[1]?.text()).toContain(t("academia.siguiente"));
    expect(navegacion[1]?.text()).toContain(LECCIONES[1]?.titulo ?? "");
    await navegacion[1]?.trigger("click");
    const trasNavegar = app.get(".navegacion").findAll("button");
    expect(trasNavegar[0]?.text()).toContain(t("academia.anterior"));
    expect(trasNavegar[0]?.text()).toContain(LECCIONES[0]?.titulo ?? "");
    expect(trasNavegar[1]?.text()).toContain(t("academia.siguiente"));
    expect(trasNavegar[1]?.text()).toContain(LECCIONES[2]?.titulo ?? "");
  });

  it("abre una lección con portada, variante, explicación, principio y vuelve al índice", async () => {
    const app = montar();
    const leccion = LECCIONES[0];
    if (!leccion) throw new Error("Falta la primera lección");
    await abrir(app, 0);
    expect(app.get("h1").text()).toBe(leccion.titulo);
    expect(app.get(".leccion-portada").attributes("src")).toBe(`/art/jade-vi/academia-${leccion.id}.webp`);
    expect(app.get(".leccion-resumen").text()).toBe(leccion.resumen);
    expect(app.get(".leccion-variante").text()).toContain("Variante: Imperial");
    expect(app.get(".leccion-numero").text()).toBe(t("academia.leccion", { numero: leccion.numero }));
    expect(app.find(".leccion-cabecera .conceptos .chip").exists()).toBe(false);
    expect(app.find(".leccion-cabecera .chip").exists()).toBe(false);
    const volver = app.get(".volver");
    expect(volver.element.tagName).toBe("BUTTON");
    expect(volver.classes()).toContain("boton");
    expect(volver.classes()).toContain("secundario");
    expect(volver.text()).toBe("Volver al índice");
    expect(app.get(".lectura").attributes("aria-label")).toBe(leccion.titulo);
    const parrafos = app.findAll(".lectura .prosa p");
    expect(parrafos).toHaveLength(leccion.explicacion.length);
    expect(parrafos[0]?.get(".sr-only").text()).toBe(leccion.explicacion[0]);
    expect(parrafos[0]?.get('span[aria-hidden="true"]').text()).toBe(leccion.explicacion[0]?.slice(1));
    for (let i = 1; i < leccion.explicacion.length; i += 1) {
      expect(parrafos[i]?.text()).toBe(leccion.explicacion[i]);
    }
    expect(app.get(".principio").text()).toContain(leccion.principio);
    expect(app.get(".principio").text()).toContain(t("academia.principio"));
    expect(app.get(".conclusion-leccion").text()).toContain(leccion.conclusion);
    expect(app.get(".conclusion-leccion").text()).toContain(t("academia.conclusion"));
    expect(app.find(".lectura > .etiqueta").exists()).toBe(false);
    expect(app.get(".lectura").text()).not.toContain("Nota didáctica");
    const bloques = Array.from(app.get(".lectura").element.children).map(
      (hijo) => (hijo as HTMLElement).className,
    );
    expect(bloques).toEqual(["prosa", "principio", "conclusion-leccion"]);

    await app.get(".navegacion").findAll("button")[1]?.trigger("click");
    expect(app.get("h1").text()).toBe(LECCIONES[1]?.titulo);
    await app.findAll(".navegacion button")[0]?.trigger("click");
    expect(app.get("h1").text()).toBe(leccion.titulo);

    await app.get(".volver").trigger("click");
    expect(app.findAll(".libro")).toHaveLength(8);
    expect(app.get("h1").text()).toBe(t("academia.titulo"));
  });

  it("elige la capitular por la letra inicial del primer párrafo sin duplicar la letra ni alterar el texto accesible", async () => {
    const esperadas = [
      "/art/jade-vi/capitulares/e.webp",
      "/art/jade-vi/capitulares/e.webp",
      "/art/jade-vi/capitulares/u.webp",
      "/art/jade-vi/capitulares/c.webp",
      "/art/jade-vi/capitulares/a.webp",
      "/art/jade-vi/capitulares/l.webp",
      "/art/jade-vi/capitulares/p.webp",
      "/art/jade-vi/capitulares/d.webp",
    ];
    for (const [indice, leccion] of LECCIONES.entries()) {
      const app = montar();
      await abrir(app, indice);
      const parrafos = app.findAll(".lectura .prosa p");
      const primero = parrafos[0];
      if (!primero) throw new Error("Falta el primer párrafo de explicación");
      expect(primero.classes()).toContain("parrafo-capitular");
      const imagen = primero.get("img.capitular");
      expect(imagen.attributes("src")).toBe(esperadas[indice]);
      expect(imagen.attributes("alt")).toBe("");
      expect(imagen.attributes("aria-hidden")).toBe("true");
      expect(imagen.attributes("width")).toBe("256");
      expect(imagen.attributes("height")).toBe("256");
      const original = leccion.explicacion[0] ?? "";
      expect(primero.get(".sr-only").text()).toBe(original);
      const visible = primero.get('span[aria-hidden="true"]');
      expect(visible.attributes("aria-hidden")).toBe("true");
      expect(visible.text()).toBe(original.slice(1));
      expect(visible.text().startsWith(original.charAt(0))).toBe(false);

      for (let i = 1; i < parrafos.length; i += 1) {
        expect(parrafos[i]?.find("img.capitular").exists()).toBe(false);
        expect(parrafos[i]?.classes()).not.toContain("parrafo-capitular");
        expect(parrafos[i]?.text()).toBe(leccion.explicacion[i]);
      }
    }
  });

  it("inicia la demostración en la posición inicial y avanza, retrocede, reinicia y salta de paso", async () => {
    const app = montar();
    const leccion = LECCIONES[0];
    if (!leccion) throw new Error("Falta la primera lección");
    await abrir(app, 0);
    const inicial = noNulo(estadoDemostracion(leccion.demostracion));
    const tablero = app.findComponent(TableroAjedrez);
    expect(tablero.props("soloLectura")).toBe(true);
    expect(tablero.props("estado")).toEqual(inicial);
    expect(app.get(".demo-texto").text()).toBe(t("academia.demoInicio"));
    expect(app.get(".demo-anterior").attributes("disabled")).toBeDefined();
    expect(app.get(".demo-reiniciar").attributes("disabled")).toBeDefined();
    expect(app.get(".demo-reiniciar").classes()).toContain("secundario");
    expect(app.get(".paso").text()).toBe(
      t("academia.paso", { n: 0, total: leccion.demostracion.pasos.length }),
    );
    expect(app.find(".demo-completa").exists()).toBe(false);

    const segmentos = app.findAll(".segmento");
    expect(segmentos).toHaveLength(leccion.demostracion.pasos.length);
    expect(segmentos[0]?.attributes("aria-label")).toBe(
      t("academia.verPaso", { n: 1, total: leccion.demostracion.pasos.length }),
    );

    const primerPaso = leccion.demostracion.pasos[0];
    if (!primerPaso) throw new Error("Falta el primer paso");
    await app.get(".demo-principal").trigger("click");
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(
      aplicar(inicial, noNulo(aMovimiento(primerPaso.jugada))),
    );
    expect(app.get(".demo-texto").text()).toContain(primerPaso.texto);
    expect(app.get(".demo-anterior").attributes("disabled")).toBeUndefined();
    expect(app.findAll(".segmento").at(0)?.attributes("aria-current")).toBe("step");
    expect(app.get(".paso").text()).toBe(
      t("academia.paso", { n: 1, total: leccion.demostracion.pasos.length }),
    );

    await app.get(".demo-anterior").trigger("click");
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(inicial);
    expect(app.get(".demo-texto").text()).toBe(t("academia.demoInicio"));

    await app.findAll(".segmento")[2]?.trigger("click");
    let esperado = inicial;
    for (const paso of leccion.demostracion.pasos) {
      esperado = aplicar(esperado, noNulo(aMovimiento(paso.jugada)));
    }
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(esperado);
    expect(app.get(".paso").text()).toBe(
      t("academia.paso", { n: leccion.demostracion.pasos.length, total: leccion.demostracion.pasos.length }),
    );
    expect(app.get(".demo-cierre").text()).toContain(t("academia.demoCompleta"));
    expect(app.get(".demo-cierre").text()).toContain(leccion.demostracion.cierre);
    expect(app.find(".demo-cierre .demo-completa").exists()).toBe(true);
    expect(app.get(".demo-completa").text()).toBe(t("academia.demoCompleta"));
    expect(app.get(".demo-principal").text()).toBe(t("academia.practicarLoAprendido"));

    await app.get(".demo-reiniciar").trigger("click");
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(inicial);
    expect(app.get(".demo-reiniciar").attributes("disabled")).toBeDefined();
    expect(app.find(".demo-cierre").exists()).toBe(false);
  });

  it("al completar la demostración, «Practicar lo aprendido» cambia a Práctica", async () => {
    const app = montar();
    const leccion = LECCIONES[0];
    if (!leccion) throw new Error("Falta la primera lección");
    await abrir(app, 0);
    expect(app.get(".demo-principal").text()).toBe(t("academia.siguientePaso"));
    for (let paso = 0; paso < leccion.demostracion.pasos.length; paso += 1) {
      await app.get(".demo-principal").trigger("click");
    }
    expect(app.find(".demo-cierre").exists()).toBe(true);
    expect(app.get(".demo-principal").text()).toBe(t("academia.practicarLoAprendido"));
    await app.get(".demo-principal").trigger("click");
    expect(app.get("#tab-practica").attributes("aria-selected")).toBe("true");
    expect(app.find("#panel-practica").exists()).toBe(true);
    expect(app.find(".tablero").exists()).toBe(true);
    const tablero = app.findComponent(TableroAjedrez);
    expect(tablero.props("estado")).toEqual(estadoInicialEjercicio(leccion));
    expect(tablero.props("deshabilitado")).toBe(false);
  });

  it("en práctica, una jugada incorrecta no muta el estado, muestra error y permite reintentar", async () => {
    const app = montar();
    const leccion = LECCIONES[0];
    if (!leccion) throw new Error("Falta la primera lección");
    await abrir(app, 0);
    await irAPractica(app);
    const inicial = estadoInicialEjercicio(leccion);
    const incorrecta = jugadaIncorrecta(leccion);
    await jugar(app, incorrecta);
    const tablero = app.findComponent(TableroAjedrez);
    expect(tablero.props("estado")).toEqual(inicial);
    expect(tablero.props("deshabilitado")).toBe(false);
    const mensaje = app.get(".mensaje");
    expect(mensaje.classes()).toContain("mensaje-error");
    expect(mensaje.classes()).not.toContain("mensaje-acierto");
    expect(mensaje.find(".mensaje-etiqueta").text()).toBe(t("academia.etiquetaError"));
    expect(mensaje.text()).toContain(t("academia.eligeOtra"));
    expect(app.find(".conclusion").exists()).toBe(false);

    await jugar(app, solucionDe(leccion));
    const acierto = app.get(".mensaje");
    expect(acierto.classes()).toContain("mensaje-acierto");
    expect(acierto.find(".mensaje-etiqueta").text()).toBe(t("academia.etiquetaAcierto"));
    expect(acierto.text()).toContain(leccion.ejercicio.paso.textoAcierto);
    expect(app.get(".controles .boton.primario").text()).toBe(t("academia.solucion"));
    expect(acierto.text()).not.toContain(leccion.ejercicio.conclusion);
    expect(acierto.text()).not.toContain(t("academia.demoCompleta"));
  });

  it("en práctica, cada lección acepta su solución, aplica la jugada y marca resuelto", async () => {
    for (const [indice, leccion] of LECCIONES.entries()) {
      const app = montar();
      await abrir(app, indice);
      await irAPractica(app);
      const inicial = estadoInicialEjercicio(leccion);
      const solucion = solucionDe(leccion);
      await jugar(app, solucion);
      const tablero = app.findComponent(TableroAjedrez);
      expect(tablero.props("estado")).toEqual(aplicar(inicial, solucion));
      expect(tablero.props("deshabilitado")).toBe(true);
      const mensaje = app.get(".mensaje");
      expect(mensaje.classes()).toContain("mensaje-acierto");
      expect(mensaje.find(".mensaje-etiqueta").text()).toBe(t("academia.etiquetaAcierto"));
      expect(mensaje.text()).toContain(leccion.ejercicio.paso.textoAcierto);
      expect(mensaje.text()).not.toContain(leccion.ejercicio.conclusion);
      expect(app.get(".conclusion").text()).toContain(leccion.ejercicio.conclusion);
      const panel = app.get("#panel-practica").text();
      expect(panel.split(leccion.ejercicio.conclusion)).toHaveLength(2);
    }
  });

  it("muestra la pista sin resolver, aplica la solución y reinicia el ejercicio", async () => {
    const app = montar();
    const leccion = LECCIONES[0];
    if (!leccion) throw new Error("Falta la primera lección");
    await abrir(app, 0);
    await irAPractica(app);
    const inicial = estadoInicialEjercicio(leccion);
    expect(app.get(".enunciado").text()).toBe(leccion.ejercicio.paso.enunciado);

    await jugar(app, jugadaIncorrecta(leccion));
    expect(app.get(".mensaje").classes()).toContain("mensaje-error");
    await botonPorTexto(app, t("academia.reiniciar")).trigger("click");
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(inicial);
    expect(app.find(".mensaje").exists()).toBe(false);
    expect(app.find(".pista").exists()).toBe(false);

    await botonPorTexto(app, t("academia.pista")).trigger("click");
    expect(app.get(".pista").text()).toContain(leccion.ejercicio.paso.pista);
    expect(app.findComponent(TableroAjedrez).props("deshabilitado")).toBe(false);
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(inicial);
    expect(app.find(".conclusion").exists()).toBe(false);
    expect(app.find(".mensaje").exists()).toBe(false);

    await botonPorTexto(app, t("academia.solucion")).trigger("click");
    const solucion = solucionDe(leccion);
    const tablero = app.findComponent(TableroAjedrez);
    expect(tablero.props("estado")).toEqual(aplicar(inicial, solucion));
    expect(tablero.props("deshabilitado")).toBe(true);
    const mensajeSolucion = app.get(".mensaje");
    expect(mensajeSolucion.classes()).toContain("mensaje-info");
    expect(mensajeSolucion.classes()).not.toContain("mensaje-acierto");
    expect(mensajeSolucion.find(".mensaje-etiqueta").text()).toBe(t("academia.etiquetaInfo"));
    expect(mensajeSolucion.text()).toContain(t("academia.solucionMostrada"));
    expect(mensajeSolucion.text()).toContain(leccion.ejercicio.paso.textoAcierto);
    expect(botonPorTexto(app, t("academia.pista")).attributes("disabled")).toBeDefined();
    expect(botonPorTexto(app, t("academia.solucion")).attributes("disabled")).toBeDefined();
    expect(app.get(".conclusion").text()).toContain(leccion.ejercicio.conclusion);

    await botonPorTexto(app, t("academia.reiniciar")).trigger("click");
    expect(app.findComponent(TableroAjedrez).props("estado")).toEqual(inicial);
    expect(app.findComponent(TableroAjedrez).props("deshabilitado")).toBe(false);
    expect(app.find(".mensaje").exists()).toBe(false);
    expect(app.find(".pista").exists()).toBe(false);
    expect(app.find(".conclusion").exists()).toBe(false);
  });

  it("expone pestañas accesibles y las cambia con flechas moviendo el foco", async () => {
    const app = montar();
    await abrir(app, 0);
    const tabDemo = app.get("#tab-demostracion");
    const tabPractica = app.get("#tab-practica");
    expect(tabDemo.attributes("role")).toBe("tab");
    expect(tabDemo.attributes("aria-controls")).toBe("panel-demostracion");
    expect(tabDemo.attributes("aria-selected")).toBe("true");
    expect(tabDemo.attributes("tabindex")).toBe("0");
    expect(tabPractica.attributes("role")).toBe("tab");
    expect(tabPractica.attributes("aria-controls")).toBe("panel-practica");
    expect(tabPractica.attributes("aria-selected")).toBe("false");
    expect(tabPractica.attributes("tabindex")).toBe("-1");
    expect(app.get("#panel-demostracion").attributes("role")).toBe("tabpanel");
    expect(app.get("#panel-demostracion").attributes("aria-labelledby")).toBe("tab-demostracion");

    (tabDemo.element as HTMLElement).focus();
    await tabDemo.trigger("keydown", { key: "ArrowRight" });
    expect(tabPractica.attributes("aria-selected")).toBe("true");
    expect(tabDemo.attributes("aria-selected")).toBe("false");
    expect(app.find("#panel-practica").attributes("role")).toBe("tabpanel");
    expect(document.activeElement).toBe(tabPractica.element);

    await tabPractica.trigger("keydown", { key: "ArrowLeft" });
    expect(tabDemo.attributes("aria-selected")).toBe("true");
    expect(app.find("#panel-demostracion").exists()).toBe(true);
    expect(document.activeElement).toBe(tabDemo.element);
  });

  it("emite practicar desde el botón de la lección", async () => {
    const app = montar();
    await abrir(app, 0);
    const practicar = app.get(".practicar");
    expect(practicar.classes()).not.toContain("panel");
    expect(app.find(".practicar-desc").exists()).toBe(false);
    const boton = practicar.find("button");
    expect(boton.text()).toBe("Jugar una partida");
    expect(boton.text()).toBe(t("academia.practicar"));
    expect(boton.classes()).toContain("boton");
    expect(boton.classes()).toContain("primario");
    await boton.trigger("click");
    expect(app.emitted("practicar")).toHaveLength(1);
  });

  it("abre la lección y vuelve al índice cuando cambia leccionInicial", async () => {
    const app = montar();
    const segunda = LECCIONES[1];
    if (!segunda) throw new Error("Falta la segunda lección");
    await app.setProps({ leccionInicial: segunda.id });
    expect(app.get("#titulo-leccion").text()).toBe(segunda.titulo);
    await app.setProps({ leccionInicial: null });
    expect(app.find("#titulo-academia").exists()).toBe(true);
  });

  it("no usa persistencia ni conceptos heredados CONNECT IV / --c4-", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    const removeItem = vi.spyOn(Storage.prototype, "removeItem");
    const app = montar();
    await abrir(app, 0);
    await app.get(".demo-principal").trigger("click");
    await irAPractica(app);
    const leccion = LECCIONES[0];
    if (!leccion) throw new Error("Falta la primera lección");
    await jugar(app, solucionDe(leccion));
    expect(setItem).not.toHaveBeenCalled();
    expect(getItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(app.text()).not.toContain("CONNECT IV");
    expect(app.html()).not.toContain("--c4-");
    expect(document.head.innerHTML).not.toContain("--c4-");
  });
});

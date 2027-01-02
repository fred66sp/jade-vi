// @vitest-environment jsdom
/** Pruebas del tablero 6×6: pintura, selección, jugadas, promoción y accesibilidad. */
import { readFileSync } from "node:fs";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import {
  abandonar,
  aplicarMovimiento,
  crearEstadoDesdePosicion,
  crearEstadoInicial,
  type EstadoPartida,
  type Movimiento,
} from "../motor/index.ts";
import TableroAjedrez from "./juego/TableroAjedrez.vue";

function montar(props: Record<string, unknown> = {}) {
  return mount(TableroAjedrez, {
    props: {
      estado: crearEstadoInicial("imperial"),
      ...props,
    },
  });
}

let montados: ReturnType<typeof montar>[] = [];

function montarFijado(props: Record<string, unknown> = {}) {
  const wrapper = mount(TableroAjedrez, {
    attachTo: document.body,
    props: {
      estado: crearEstadoInicial("imperial"),
      ...props,
    },
  });
  montados.push(wrapper as ReturnType<typeof montar>);
  return wrapper;
}

afterEach(() => {
  for (const wrapper of montados) wrapper.unmount();
  montados = [];
  document.body.innerHTML = "";
});

function estadoDesde(posicion: string, variante: "imperial" | "los-alamos" = "imperial"): EstadoPartida {
  const estado = crearEstadoDesdePosicion(variante, posicion);
  if (estado === null) throw new Error(`Posición inválida: ${posicion}`);
  return estado;
}

describe("TableroAjedrez", () => {
  it("pinta SVG 600×600, 36 casillas, coordenadas, piezas con detalle y etiquetas", () => {
    const wrapper = montar();
    const svg = wrapper.get("svg");
    expect(svg.attributes("viewBox")).toBe("0 0 600 600");
    expect(svg.attributes("role")).toBe("img");
    expect(svg.get("title").text()).toBe("Tablero de ajedrez 6 × 6");
    expect(svg.get("desc").text()).toContain("Imperial");
    expect(svg.get("desc").text()).toContain("Mueven las blancas");
    expect(wrapper.findAll(".casilla-svg")).toHaveLength(36);
    expect(wrapper.findAll(".coordenada-archivo").map((coord) => coord.text())).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
    ]);
    expect(wrapper.findAll(".coordenada-rango").map((coord) => coord.text())).toEqual([
      "6",
      "5",
      "4",
      "3",
      "2",
      "1",
    ]);

    expect(wrapper.findAll("g.pieza")).toHaveLength(24);
    expect(wrapper.findAll("g.pieza-blancas")).toHaveLength(12);
    expect(wrapper.findAll("g.pieza-negras")).toHaveLength(12);
    for (const tipo of ["K", "Q", "R", "B", "N", "P"]) {
      expect(wrapper.findAll(`g.pieza[data-pieza="${tipo}"]`).length).toBeGreaterThan(0);
    }
    const imagenes = wrapper.findAll("g.pieza image.pieza-imagen");
    expect(imagenes).toHaveLength(24);
    expect(wrapper.findAll("g.pieza-blancas image.pieza-imagen")).toHaveLength(12);
    expect(wrapper.findAll("g.pieza-negras image.pieza-imagen")).toHaveLength(12);
    const rutas = imagenes.map((imagen) => imagen.attributes("href"));
    expect(rutas).toContain("/art/jade-vi/piezas/blancas-rey.webp");
    expect(rutas).toContain("/art/jade-vi/piezas/negras-caballo.webp");
    for (const ruta of rutas) {
      expect(ruta).toMatch(
        /^\/art\/jade-vi\/piezas\/(blancas|negras)-(rey|dama|torre|alfil|caballo|peon)\.webp$/,
      );
    }

    const botones = wrapper.findAll("button.boton-casilla");
    expect(botones).toHaveLength(36);
    expect(botones[0]?.attributes("data-casilla")).toBe("a6");
    expect(botones[35]?.attributes("data-casilla")).toBe("f1");
    expect(wrapper.get('button[data-casilla="a6"]').attributes("aria-label")).toBe("a6, Torre negras");
    expect(wrapper.get('button[data-casilla="e1"]').attributes("aria-label")).toBe("e1, Rey blancas");
    expect(wrapper.get("g.pieza[data-pieza='P'] title").text()).toContain("Peón");
  });

  it("pinta las casillas con texturas de jade y marfil en variantes deterministas", () => {
    const primero = montar();
    const segundo = montar();
    const jade = primero.findAll("rect.casilla-oscura").map((rect) => rect.attributes("fill"));
    const marfil = primero.findAll("rect.casilla-clara").map((rect) => rect.attributes("fill"));
    expect(jade).toHaveLength(18);
    expect(marfil).toHaveLength(18);
    expect(new Set(jade).size).toBeGreaterThan(3);
    expect(new Set(marfil).size).toBeGreaterThan(3);
    for (const fill of [...jade, ...marfil]) {
      expect(fill).toMatch(/^url\(#tablero-(jade|marfil)-\d+-\d+\)$/);
    }
    expect(primero.findAll("pattern")).toHaveLength(16);
    const imagenes = primero.findAll("pattern image").map((imagen) => imagen.attributes("href"));
    expect(imagenes).toContain("/art/jade-vi/duelo/casilla-jade.webp");
    expect(imagenes).toContain("/art/jade-vi/duelo/casilla-marfil.webp");
    const variantes = (wrapper: ReturnType<typeof montar>) =>
      [...wrapper.findAll("rect.casilla-oscura"), ...wrapper.findAll("rect.casilla-clara")].map(
        (rect) => rect.attributes("fill")?.match(/-(\d+)\)$/)?.[1],
      );
    expect(variantes(primero)).toEqual(variantes(segundo));
  });

  it("selecciona, muestra legales, cambia selección, cancela ilegales y emite mover sin mutar props", async () => {
    const estado = crearEstadoInicial("imperial");
    const antes = JSON.stringify(estado);
    const wrapper = montar({ estado });

    await wrapper.get('button[data-casilla="a2"]').trigger("click");
    expect(wrapper.get('button[data-casilla="a2"]').attributes("aria-label")).toContain("seleccionada");
    expect(wrapper.get('button[data-casilla="a3"]').attributes("aria-label")).toContain("movimiento legal");
    expect(wrapper.get('button[data-casilla="a4"]').attributes("aria-label")).not.toContain(
      "movimiento legal",
    );
    expect(wrapper.findAll(".marca-seleccion")).toHaveLength(1);
    expect(wrapper.findAll(".marca-legal")).toHaveLength(1);
    expect(wrapper.get(".sr-only").text()).toContain("Pieza seleccionada en a2");
    expect(wrapper.get(".sr-only").text()).toContain("a3");

    await wrapper.get('button[data-casilla="b2"]').trigger("click");
    expect(wrapper.get('button[data-casilla="b2"]').attributes("aria-label")).toContain("seleccionada");
    expect(wrapper.get('button[data-casilla="a2"]').attributes("aria-label")).not.toContain("seleccionada");
    expect(wrapper.findAll(".boton-seleccionado")).toHaveLength(1);

    await wrapper.get('button[data-casilla="a5"]').trigger("click");
    expect(wrapper.findAll(".boton-seleccionado")).toHaveLength(0);
    expect(wrapper.emitted("mover")).toBeUndefined();

    await wrapper.get('button[data-casilla="a2"]').trigger("click");
    await wrapper.get('button[data-casilla="a3"]').trigger("click");
    expect(wrapper.emitted("mover")).toEqual([[{ desde: 6, hasta: 12, promocion: null }]]);
    expect(wrapper.findAll(".boton-seleccionado")).toHaveLength(0);
    expect(JSON.stringify(estado)).toBe(antes);
  });

  it("marca la captura legal como diana y emite el movimiento de captura", async () => {
    const estado = estadoDesde("k5/6/6/p5/1P4/5K w");
    const wrapper = montar({ estado });
    await wrapper.get('button[data-casilla="b2"]').trigger("click");
    expect(wrapper.findAll(".marca-captura")).toHaveLength(1);
    expect(wrapper.get('button[data-casilla="a3"]').attributes("aria-label")).toContain("captura de Peón");
    expect(wrapper.get('button[data-casilla="b3"]').attributes("aria-label")).toContain("movimiento legal");
    await wrapper.get('button[data-casilla="a3"]').trigger("click");
    expect(wrapper.emitted("mover")).toEqual([[{ desde: 7, hasta: 12, promocion: null }]]);
  });

  it("no emite con ilegales, deshabilitado ni posición terminal", async () => {
    const deshabilitado = montar({ deshabilitado: true });
    const botonesDeshabilitados = deshabilitado.findAll("button.boton-casilla");
    expect(botonesDeshabilitados.every((boton) => boton.attributes("disabled") !== undefined)).toBe(true);
    await deshabilitado.get('button[data-casilla="a2"]').trigger("click");
    await deshabilitado.get('button[data-casilla="a3"]').trigger("click");
    expect(deshabilitado.emitted("mover")).toBeUndefined();

    const resultado = abandonar(crearEstadoInicial("imperial"), "blancas");
    if (!resultado.ok) throw new Error("No se pudo abandonar la partida");
    const terminal = montar({ estado: resultado.estado });
    const botonesTerminal = terminal.findAll("button.boton-casilla");
    expect(botonesTerminal.every((boton) => boton.attributes("disabled") !== undefined)).toBe(true);
    await terminal.get('button[data-casilla="a2"]').trigger("click");
    await terminal.get('button[data-casilla="a3"]').trigger("click");
    expect(terminal.emitted("mover")).toBeUndefined();

    const normal = montar();
    await normal.get('button[data-casilla="a2"]').trigger("click");
    await normal.get('button[data-casilla="a5"]').trigger("click");
    expect(normal.emitted("mover")).toBeUndefined();
    await normal.get('button[data-casilla="a6"]').trigger("click");
    expect(normal.find(".boton-seleccionado").exists()).toBe(false);
  });

  it("gira 180 con orientación negras", async () => {
    const wrapper = montar({ orientacion: "negras" });
    const botones = wrapper.findAll("button.boton-casilla");
    expect(botones[0]?.attributes("data-casilla")).toBe("f1");
    expect(botones[35]?.attributes("data-casilla")).toBe("a6");
    expect(wrapper.findAll(".coordenada-archivo").map((coord) => coord.text())).toEqual([
      "f",
      "e",
      "d",
      "c",
      "b",
      "a",
    ]);
    expect(wrapper.findAll(".coordenada-rango").map((coord) => coord.text())).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
    ]);
    const casillaF1 = wrapper.get('rect.casilla-svg[data-casilla="f1"]');
    expect(casillaF1.attributes("x")).toBe("30");
    expect(casillaF1.attributes("y")).toBe("30");
    expect(casillaF1.attributes("width")).toBe("90");
    expect(Number(casillaF1.attributes("width")) * 6).toBeGreaterThanOrEqual(600 * 0.85);
    await wrapper.get('button[data-casilla="f1"]').trigger("click");
    expect(wrapper.get('button[data-casilla="f1"]').attributes("aria-label")).toContain("Torre blancas");
    expect(wrapper.get('button[data-casilla="f1"]').attributes("aria-label")).toContain("seleccionada");
  });

  it("marca última jugada y jaque al rey del bando que mueve", () => {
    const conUltima = montar({
      ultimoMovimiento: { desde: 6, hasta: 12, promocion: null },
    });
    expect(conUltima.findAll(".marca-ultima")).toHaveLength(2);
    expect(conUltima.get('button[data-casilla="a2"]').attributes("aria-label")).toContain("última jugada");
    expect(conUltima.get('button[data-casilla="a3"]').attributes("aria-label")).toContain("última jugada");

    const enJaque = montar({
      estado: estadoDesde("k3r1/6/6/6/6/4K1 w"),
    });
    expect(enJaque.findAll(".marca-jaque")).toHaveLength(1);
    expect(enJaque.findAll(".casilla-jaque")).toHaveLength(1);
    expect(enJaque.get('button[data-casilla="e1"]').attributes("aria-label")).toContain("rey en jaque");
  });

  it("abre promoción restringida en los-alamos, atrapa foco, cierra con Escape y emite la pieza", async () => {
    const estado = estadoDesde("5k/1P4/6/6/6/K5 w", "los-alamos");
    const wrapper = montarFijado({ estado });

    await wrapper.get('button[data-casilla="b5"]').trigger("click");
    await wrapper.get('button[data-casilla="b6"]').trigger("click");
    await nextTick();

    const dialogo = wrapper.get('[role="dialog"]');
    expect(dialogo.attributes("aria-modal")).toBe("true");
    expect(dialogo.text()).toContain("Promoción");
    expect(dialogo.text()).toContain("Elige la pieza de la promoción");
    expect(wrapper.findAll(".opcion-promocion")).toHaveLength(3);
    expect(wrapper.findAll(".opcion-promocion").map((boton) => boton.attributes("aria-label"))).toEqual([
      "Promocionar a Dama",
      "Promocionar a Torre",
      "Promocionar a Caballo",
    ]);
    expect(wrapper.find('.opcion-promocion[data-promocion="B"]').exists()).toBe(false);
    expect(dialogo.text()).not.toContain("Alfil");
    expect(wrapper.findAll(".opcion-promocion img").map((imagen) => imagen.attributes("src"))).toEqual([
      "/art/jade-vi/piezas/blancas-dama.webp",
      "/art/jade-vi/piezas/blancas-torre.webp",
      "/art/jade-vi/piezas/blancas-caballo.webp",
    ]);
    expect(
      wrapper.findAll("button.boton-casilla").every((boton) => boton.attributes("disabled") !== undefined),
    ).toBe(true);

    const primera = wrapper.get('.opcion-promocion[data-promocion="Q"]').element as HTMLElement;
    const cancelar = wrapper.get(".boton-cancelar").element as HTMLElement;
    expect(document.activeElement).toBe(primera);

    cancelar.focus();
    await wrapper.get(".boton-cancelar").trigger("keydown", { key: "Tab" });
    expect(document.activeElement).toBe(primera);
    await wrapper.get('.opcion-promocion[data-promocion="Q"]').trigger("keydown", {
      key: "Tab",
      shiftKey: true,
    });
    expect(document.activeElement).toBe(cancelar);

    primera.focus();
    await wrapper.get('.opcion-promocion[data-promocion="Q"]').trigger("keydown", { key: "Escape" });
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    const origen = wrapper.get('button[data-casilla="b5"]').element as HTMLButtonElement;
    expect(document.activeElement).toBe(origen);
    expect(wrapper.emitted("mover")).toBeUndefined();

    await wrapper.get('button[data-casilla="b6"]').trigger("click");
    await nextTick();
    await wrapper.get('.opcion-promocion[data-promocion="Q"]').trigger("click");
    expect(wrapper.emitted("mover")).toEqual([[{ desde: 25, hasta: 31, promocion: "Q" }]]);
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });

  it("permite cerrar la promoción con el botón cancelar", async () => {
    const estado = estadoDesde("5k/1P4/6/6/6/K5 w", "los-alamos");
    const wrapper = montarFijado({ estado });
    await wrapper.get('button[data-casilla="b5"]').trigger("click");
    await wrapper.get('button[data-casilla="b6"]').trigger("click");
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    await wrapper.get(".boton-cancelar").trigger("click");
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(
      wrapper.get('button[data-casilla="b5"]').element as HTMLButtonElement,
    );
  });

  it("mueve el foco con flechas, activa con Enter/Espacio y limpia con Escape", async () => {
    const wrapper = montarFijado();
    const a1 = wrapper.get('button[data-casilla="a1"]').element as HTMLButtonElement;
    const a2 = wrapper.get('button[data-casilla="a2"]');
    const a3 = wrapper.get('button[data-casilla="a3"]');
    const b1 = wrapper.get('button[data-casilla="b1"]');
    const b2 = wrapper.get('button[data-casilla="b2"]');

    a1.focus();
    expect(document.activeElement).toBe(a1);
    await wrapper.get('button[data-casilla="a1"]').trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(b1.element);
    await b1.trigger("keydown", { key: "ArrowUp" });
    expect(document.activeElement).toBe(b2.element);
    await b2.trigger("keydown", { key: "ArrowLeft" });
    expect(document.activeElement).toBe(a2.element);

    await a2.trigger("keydown", { key: "Enter" });
    expect(a2.attributes("aria-label")).toContain("seleccionada");
    (a3.element as HTMLButtonElement).focus();
    await a3.trigger("keydown", { key: " " });
    expect(wrapper.emitted("mover")).toEqual([[{ desde: 6, hasta: 12, promocion: null }]]);

    (a2.element as HTMLButtonElement).focus();
    await a2.trigger("keydown", { key: "Enter" });
    expect(a2.attributes("aria-label")).toContain("seleccionada");
    await a2.trigger("keydown", { key: "Escape" });
    expect(a2.attributes("aria-label")).not.toContain("seleccionada");
  });

  it("en soloLectura no renderiza botones enfocables y en compacto conserva el contenido", () => {
    const solo = montar({ soloLectura: true });
    expect(solo.findAll("button")).toHaveLength(0);
    expect(solo.findAll("[tabindex]")).toHaveLength(0);
    expect(solo.get("svg").attributes("role")).toBe("img");
    expect(solo.get("svg").get("title").text()).toBe("Tablero de ajedrez 6 × 6");
    expect(solo.find(".cuadricula").exists()).toBe(false);
    expect(solo.emitted("mover")).toBeUndefined();

    const compacto = montar({ compacto: true });
    expect(compacto.classes()).toContain("compacto");
    expect(compacto.findAll(".casilla-svg")).toHaveLength(36);
    expect(compacto.findAll("button.boton-casilla")).toHaveLength(36);
    expect(compacto.findAll(".coordenada")).toHaveLength(12);
  });

  it("anima solo la última pieza cuando animar está activo y anula el movimiento reducido", () => {
    const resultado = aplicarMovimiento(crearEstadoInicial("imperial"), {
      desde: 6,
      hasta: 12,
      promocion: null,
    });
    if (!resultado.ok) throw new Error("Movimiento inicial inválido");
    const ultimo: Movimiento = { desde: 6, hasta: 12, promocion: null };

    const conAnimacion = montar({
      estado: resultado.estado,
      ultimoMovimiento: ultimo,
      animar: true,
    });
    const animadas = conAnimacion.findAll("g.pieza.pieza-animada");
    expect(animadas).toHaveLength(1);
    expect(animadas[0]?.attributes("data-pieza")).toBe("P");
    expect(animadas[0]?.attributes("data-bando")).toBe("blancas");
    expect(animadas[0]?.attributes("transform")).toBe("translate(75, 345)");
    expect(animadas[0]?.attributes("style")).toContain("--pieza-dx: 0px");
    expect(animadas[0]?.attributes("style")).toContain("--pieza-dy: 90px");

    const giradas = montar({
      estado: resultado.estado,
      ultimoMovimiento: ultimo,
      animar: true,
      orientacion: "negras",
    });
    const girada = giradas.find("g.pieza.pieza-animada");
    expect(girada.attributes("transform")).toBe("translate(525, 255)");
    expect(girada.attributes("style")).toContain("--pieza-dx: 0px");
    expect(girada.attributes("style")).toContain("--pieza-dy: -90px");

    const sinAnimacion = montar({
      estado: resultado.estado,
      ultimoMovimiento: ultimo,
      animar: false,
    });
    expect(sinAnimacion.findAll("g.pieza.pieza-animada")).toHaveLength(0);

    const fuente = readFileSync("src/interfaz/juego/TableroAjedrez.vue", "utf8");
    expect(fuente).toContain("@media (prefers-reduced-motion: reduce)");
    expect(fuente).toContain("animation: none");
    expect(fuente).toContain("translate(var(--pieza-dx, 0px), var(--pieza-dy, 0px))");
    expect(fuente).toContain(':key="pieza.clave"');
    expect(fuente).not.toContain("--c4-");
    expect(fuente.toUpperCase()).not.toContain("CONNECT IV");
    expect(conAnimacion.html()).not.toContain("--c4-");
    expect(conAnimacion.html().toUpperCase()).not.toContain("CONNECT IV");
  });
});

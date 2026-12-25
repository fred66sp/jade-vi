// @vitest-environment jsdom
/**
 * Pruebas de la preparación de partida: catálogo real de variantes con sus
 * previsualizaciones, opciones controladas que emiten cambios parciales,
 * retratos, resumen, ayudas y arranque de partida.
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { PERSONAJES_HUMANOS } from "../dominio/index.ts";
import { NIVELES_IA } from "../ia/index.ts";
import { crearEstadoInicial, VARIANTES } from "../motor/index.ts";
import { PREFERENCIAS_POR_DEFECTO, type Preferencias } from "../persistencia/index.ts";
import PreparacionPartida from "./PreparacionPartida.vue";
import TableroAjedrez from "./TableroAjedrez.vue";
import { type TEXTOS, t } from "./textos.ts";

let wrapper: VueWrapper | null = null;

function texto(clave: string, valores?: Record<string, string | number>): string {
  return t(clave as keyof typeof TEXTOS, valores);
}

function montar(cambios: Partial<Preferencias> = {}): VueWrapper {
  wrapper = mount(PreparacionPartida, {
    props: { preferencias: { ...PREFERENCIAS_POR_DEFECTO, ...cambios } },
  });
  return wrapper;
}

function ultimoCambio(app: VueWrapper): unknown {
  const cambios = app.emitted("cambiar") ?? [];
  return cambios[cambios.length - 1];
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

describe("Preparación de partida", () => {
  it("muestra las tres variantes del catálogo con fila, promociones y previa real única", () => {
    const app = montar();
    const variantes = Object.values(VARIANTES);
    expect(app.findAll('input[name="variante"]')).toHaveLength(variantes.length);

    const tableros = app.findAllComponents(TableroAjedrez);
    expect(tableros).toHaveLength(1);
    expect(tableros[0]?.props("estado")).toEqual(crearEstadoInicial("imperial"));
    expect(tableros[0]?.props("orientacion")).toBe("blancas");
    expect(tableros[0]?.props("soloLectura")).toBe(true);
    expect(tableros[0]?.props("compacto")).toBe(true);

    variantes.forEach((variante) => {
      const tarjeta = app.get(`[data-variante="${variante.id}"]`);
      expect(tarjeta.text()).toContain(variante.nombre);
      expect(tarjeta.text()).toContain(texto(`config.variante.desc.${variante.id}`));
      expect(tarjeta.text()).toContain(texto("config.variante.fila", { fila: variante.filaPrincipal }));
      const piezas = variante.promociones.map((pieza) => texto(`pieza.${pieza}`)).join(", ");
      expect(tarjeta.text()).toContain(texto("config.variante.promociones", { piezas }));
      expect(tarjeta.findComponent(TableroAjedrez).exists()).toBe(false);
    });

    const imperial = app.get('[data-variante="imperial"]');
    expect(imperial.classes()).toContain("seleccionada");
    expect(imperial.text()).toContain(t("inicio.seleccionado"));
    expect(app.get('[data-variante="caballeria"]').classes()).not.toContain("seleccionada");
  });

  it("actualiza la previa del tablero según la variante y el color elegidos", () => {
    const app = montar({ variante: "caballeria", color: "negras" });
    const tablero = app.getComponent(TableroAjedrez);
    expect(tablero.props("estado")).toEqual(crearEstadoInicial("caballeria"));
    expect(tablero.props("orientacion")).toBe("negras");
    expect(app.get(".resumen-cabecera").text()).toContain(VARIANTES.caballeria.nombre);
    expect(app.get(".previa-tablero").attributes("aria-label")).toBe(
      texto("config.variante.previa", { nombre: VARIANTES.caballeria.nombre }),
    );
  });

  it("emite cambiar con cada opción modificada sin mutar las preferencias", async () => {
    const preferencias: Preferencias = { ...PREFERENCIAS_POR_DEFECTO };
    const app = montar(preferencias);

    await app.get('input[name="variante"][value="caballeria"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ variante: "caballeria" }]);

    await app.get('input[name="color"][value="negras"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ color: "negras" }]);

    await app.get('input[name="modo"][value="mejor_de_tres"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ modo: "mejor_de_tres" }]);

    await app.get('input[name="personaje"][value="profesor"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ personaje: "profesor" }]);

    await app.get('input[name="nivel"][value="experto"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ nivel: "experto" }]);

    await app.get('input[name="ayudas"]').setValue(false);
    expect(ultimoCambio(app)).toEqual([{ ayudas: false }]);

    await app.get('input[name="sonido"]').setValue(false);
    expect(ultimoCambio(app)).toEqual([{ sonido: false }]);

    await app.get('input[name="apariencia"][value="dark"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ apariencia: "dark" }]);

    expect(preferencias).toEqual(PREFERENCIAS_POR_DEFECTO);
    expect(app.emitted("cambiar")).toHaveLength(8);
  });

  it("muestra los cinco retratos de personaje y los cinco de rival con sus alts", () => {
    const app = montar();
    const imagenes = app.findAll("img.retrato-opcion");
    expect(imagenes).toHaveLength(PERSONAJES_HUMANOS.length + NIVELES_IA.length);

    const personajes = imagenes.slice(0, PERSONAJES_HUMANOS.length);
    expect(personajes.map((img) => img.attributes("src"))).toEqual([
      "/art/jade-vi/retratos/estratega.webp",
      "/art/jade-vi/retratos/ingeniera.webp",
      "/art/jade-vi/retratos/profesor.webp",
      "/art/jade-vi/retratos/aristocrata.webp",
      "/art/jade-vi/retratos/capitan.webp",
    ]);
    personajes.forEach((img, indice) => {
      const personaje = PERSONAJES_HUMANOS[indice] ?? "estratega";
      expect(img.attributes("alt")).toBe(
        texto("retrato.personaje", { personaje: texto(`personaje.${personaje}`) }),
      );
    });

    const rivales = imagenes.slice(PERSONAJES_HUMANOS.length);
    expect(rivales.map((img) => img.attributes("src"))).toEqual([
      "/art/jade-vi/retratos/aprendiz.webp",
      "/art/jade-vi/retratos/erudito.webp",
      "/art/jade-vi/retratos/general.webp",
      "/art/jade-vi/retratos/emperador.webp",
      "/art/jade-vi/retratos/emperatriz.webp",
    ]);
    rivales.forEach((img, indice) => {
      const nivel = NIVELES_IA[indice] ?? "normal";
      expect(img.attributes("alt")).toBe(texto("retrato.rival", { rival: texto(`rival.${nivel}`) }));
    });

    expect(app.findAll("img.retrato-opcion").every((img) => (img.attributes("alt") ?? "").length > 0)).toBe(
      true,
    );
    expect(app.get(".resumen").text()).not.toMatch(/CONNECT\s+IV/i);
    expect(app.html()).not.toContain("--c" + "4-");
  });

  it("actualiza las previas de personaje y rival según la selección", () => {
    const app = montar({ personaje: "capitan", nivel: "experto" });
    const previas = app.findAll("img.previa-retrato");
    expect(previas).toHaveLength(2);
    expect(previas[0]?.attributes("src")).toBe("/art/jade-vi/retratos/capitan.webp");
    expect(previas[0]?.attributes("alt")).toBe(
      texto("retrato.personaje", { personaje: texto("personaje.capitan") }),
    );
    expect(previas[1]?.attributes("src")).toBe("/art/jade-vi/retratos/emperatriz.webp");
    expect(previas[1]?.attributes("alt")).toBe(texto("retrato.rival", { rival: texto("rival.experto") }));
  });

  it("muestra la nota de color, el resumen y quién empieza según el color", () => {
    const app = montar();
    expect(app.text()).toContain(t("config.colorNota"));
    expect(app.get(".resumen-texto").text()).toBe(
      texto("config.resumen", {
        variante: VARIANTES.imperial.nombre,
        nivel: texto("nivel.normal"),
        modo: texto("modo.clasica"),
        color: texto("config.color.blancas"),
      }),
    );
    expect(app.get(".resumen-comienza").text()).toContain(t("config.comienza"));
    expect(app.get(".resumen-comienza").text()).toContain(t("config.comienza.humano"));

    const negras = montar({
      color: "negras",
      variante: "caballeria",
      nivel: "dificil",
      modo: "mejor_de_tres",
    });
    expect(negras.get(".resumen-comienza").text()).toContain(t("config.comienza.maquina"));
    expect(negras.get(".resumen-texto").text()).toBe(
      texto("config.resumen", {
        variante: VARIANTES.caballeria.nombre,
        nivel: texto("nivel.dificil"),
        modo: texto("modo.mejor_de_tres"),
        color: texto("config.color.negras"),
      }),
    );
    expect(negras.text()).toContain(t("config.rondaSerie"));

    const aleatorio = montar({ color: "aleatorio" });
    expect(aleatorio.get(".resumen-comienza").text()).toContain(t("config.comienza.aleatorio"));
  });

  it("emite empezar al pulsar el botón principal y no muestra texto de Connect IV", async () => {
    const app = montar();
    const boton = app.get(".boton.primario");
    expect(boton.text()).toBe(t("config.empezar"));
    await boton.trigger("click");
    expect(app.emitted("empezar")).toHaveLength(1);
    expect(app.emitted("cambiar")).toBeUndefined();
    expect(app.html()).not.toMatch(/CONNECT\s+IV/i);
  });
});

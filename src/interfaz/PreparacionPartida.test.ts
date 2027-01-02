// @vitest-environment jsdom
/**
 * Pruebas de la preparación de partida: catálogo real de variantes con sus
 * previsualizaciones, opciones controladas que emiten cambios parciales,
 * retratos, resumen, ayudas y arranque de partida.
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { MODOS_JUEGO, PERSONAJES_HUMANOS } from "../dominio/index.ts";
import { NIVELES_IA } from "../ia/index.ts";
import { crearEstadoInicial, type TipoPieza, VARIANTES } from "../motor/index.ts";
import { PREFERENCIAS_POR_DEFECTO, type Preferencias } from "../persistencia/index.ts";
import { imagenPieza } from "./arte.ts";
import TableroAjedrez from "./juego/TableroAjedrez.vue";
import PreparacionPartida from "./preparacion/PreparacionPartida.vue";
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
  it("muestra las tres variantes del catálogo con piezas, promociones y previa real única", () => {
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
      expect(tarjeta.text()).not.toContain("Fila principal");
      const piezas = variante.promociones.map((pieza) => texto(`pieza.${pieza}`)).join(", ");
      expect(tarjeta.text()).toContain(texto("config.variante.promociones", { piezas }));
      expect(tarjeta.findAll(".etiquetas .chip")).toHaveLength(1);
      expect(tarjeta.findComponent(TableroAjedrez).exists()).toBe(false);

      const piezasFila = tarjeta.findAll("img.variante-pieza");
      expect(piezasFila).toHaveLength(6);
      expect(piezasFila.map((img) => img.attributes("src"))).toEqual(
        [...variante.filaPrincipal].map((tipo) => imagenPieza("blancas", tipo as TipoPieza)),
      );
      expect(piezasFila.every((img) => img.attributes("alt") === "")).toBe(true);
      expect(tarjeta.get(".variante-fila").attributes("aria-hidden")).toBe("true");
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
    expect(app.get(".resumen legend").text()).toBe(texto("config.duelo"));
    expect(app.get(".resumen-datos").text()).toContain(VARIANTES.caballeria.nombre);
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

    await app.get('input[name="ayudas"]').setValue(false);
    expect(ultimoCambio(app)).toEqual([{ ayudas: false }]);

    await app.get('input[name="sonido"]').setValue(false);
    expect(ultimoCambio(app)).toEqual([{ sonido: false }]);

    await app.get('input[name="apariencia"][value="dark"]').setValue(true);
    expect(ultimoCambio(app)).toEqual([{ apariencia: "dark" }]);

    expect(preferencias).toEqual(PREFERENCIAS_POR_DEFECTO);
    expect(app.emitted("cambiar")).toHaveLength(6);
  });

  it("abre la ficha desde los retratos sin cambiar la selección", async () => {
    const app = montar({ personaje: "estratega", nivel: "normal" });
    expect(app.findAll('input[name="personaje"]')).toHaveLength(0);
    expect(app.findAll('input[name="nivel"]')).toHaveLength(0);

    const personaje = app.get('[data-personaje="profesor"]');
    expect(personaje.attributes("aria-haspopup")).toBe("dialog");
    await personaje.trigger("click");
    expect(app.emitted("abrir-ficha")).toEqual([[{ tipo: "personaje", id: "profesor" }]]);

    const rival = app.get('[data-nivel="experto"]');
    expect(rival.attributes("aria-haspopup")).toBe("dialog");
    await rival.trigger("click");
    expect(app.emitted("abrir-ficha")?.at(-1)).toEqual([{ tipo: "rival", id: "experto" }]);

    await app.get(".previa-humano .previa-retrato-boton").trigger("click");
    expect(app.emitted("abrir-ficha")?.at(-1)).toEqual([{ tipo: "personaje", id: "estratega" }]);
    await app.get(".previa-rival .previa-retrato-boton").trigger("click");
    expect(app.emitted("abrir-ficha")?.at(-1)).toEqual([{ tipo: "rival", id: "normal" }]);

    expect(app.emitted("cambiar")).toBeUndefined();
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

  it("representa blancas, negras y aleatorio con las piezas originales", () => {
    const app = montar();
    const tarjetas = app.findAll(".color-tarjeta");
    expect(tarjetas).toHaveLength(3);
    expect(tarjetas.map((tarjeta) => tarjeta.attributes("data-color"))).toEqual([
      "blancas",
      "negras",
      "aleatorio",
    ]);
    expect(
      tarjetas.map((tarjeta) => tarjeta.findAll("img.color-pieza").map((img) => img.attributes("src"))),
    ).toEqual([
      [imagenPieza("blancas", "K")],
      [imagenPieza("negras", "K")],
      [imagenPieza("blancas", "K"), imagenPieza("negras", "K")],
    ]);
    const piezas = app.findAll("img.color-pieza");
    expect(piezas.every((img) => img.attributes("alt") === "")).toBe(true);
    expect(tarjetas[0]?.classes()).toContain("seleccionada");
    expect(tarjetas[0]?.text()).toContain(t("inicio.seleccionado"));
  });

  it("presenta las cuatro modalidades con su icono y sin nota duplicada", () => {
    const app = montar({ modo: "mejor_de_tres" });
    const tarjetas = app.findAll(".modo-tarjeta");
    expect(tarjetas).toHaveLength(4);
    expect(tarjetas.map((tarjeta) => tarjeta.attributes("data-modo"))).toEqual([...MODOS_JUEGO]);
    tarjetas.forEach((tarjeta, indice) => {
      const modo = MODOS_JUEGO[indice] ?? "clasica";
      expect(tarjeta.text()).toContain(texto(`modo.${modo}`));
      expect(tarjeta.text()).toContain(texto(`modo.${modo}.desc`));
      expect(tarjeta.find("svg.icono").exists()).toBe(true);
    });
    expect(app.findAll(".nota")).toHaveLength(1);
    expect(app.get(".nota").text()).toBe(texto("config.colorNota"));
    expect(app.text()).not.toContain("al mejor de tres partidas");
  });

  it("resume personaje y rival elegidos con su descripción ampliada y su nivel", () => {
    const app = montar({ personaje: "capitan", nivel: "experto" });
    expect(app.get(".personalidades legend").text()).toBe(texto("config.personaje"));
    expect(app.get(".adversarios legend").text()).toBe(texto("config.nivel"));
    expect(texto("config.nivel")).toBe("Adversario");
    expect(app.get(".resumen legend").text()).toBe(texto("config.duelo"));
    expect(texto("config.duelo")).toBe("Tu duelo");

    const figuras = app.findAll(".previa-personaje");
    expect(figuras).toHaveLength(2);
    expect(figuras[0]?.text()).toContain(texto("personaje.capitan"));
    expect(figuras[0]?.text()).toContain(texto("personaje.capitan.previa"));
    expect(figuras[0]?.text()).not.toContain(texto("personaje.capitan.desc"));
    expect(figuras[0]?.text()).not.toContain("Personaje elegido");
    expect(figuras[1]?.text()).toContain(texto("rival.experto"));
    expect(figuras[1]?.text()).toContain(texto("nivel.experto"));
    expect(figuras[1]?.text()).toContain(texto("nivel.experto.desc"));
    expect(figuras[1]?.text()).not.toContain("Adversario elegido");

    const personaje = app.get('[data-personaje="capitan"]');
    expect(personaje.classes()).toContain("seleccionada");
    expect(personaje.find(".distintivo").text()).toBe("◆");
    expect(personaje.text()).toContain(t("inicio.seleccionado"));
    expect(personaje.text()).not.toContain(texto("personaje.capitan.desc"));
    expect(personaje.text()).not.toContain(texto("personaje.capitan.previa"));

    for (const personajeId of PERSONAJES_HUMANOS) {
      const tarjeta = app.get(`[data-personaje="${personajeId}"]`);
      expect(tarjeta.text()).not.toContain(texto(`personaje.${personajeId}.desc`));
      expect(tarjeta.text()).not.toContain(texto(`personaje.${personajeId}.previa`));
    }

    const rival = app.get('[data-nivel="experto"]');
    expect(rival.classes()).toContain("seleccionada");
    expect(rival.find(".distintivo").text()).toBe("◆");
    expect(rival.text()).toContain(t("inicio.seleccionado"));
    expect(rival.text()).toContain(texto("nivel.experto"));
    expect(rival.text()).not.toContain(texto("nivel.experto.desc"));
  });

  it("usa interruptores accesibles y un selector segmentado de apariencia", () => {
    const app = montar({ ayudas: true, sonido: false, apariencia: "light" });
    const ayudas = app.get('input[name="ayudas"]');
    const sonido = app.get('input[name="sonido"]');
    expect(ayudas.attributes("role")).toBe("switch");
    expect(sonido.attributes("role")).toBe("switch");
    expect((ayudas.element as HTMLInputElement).checked).toBe(true);
    expect((sonido.element as HTMLInputElement).checked).toBe(false);
    expect(ayudas.attributes("aria-checked")).toBe("true");
    expect(sonido.attributes("aria-checked")).toBe("false");
    expect(app.findAll(".interruptor")).toHaveLength(2);
    expect(app.find(".interruptor-estado").exists()).toBe(false);
    expect(app.findAll(".interruptor")[0]?.text()).not.toContain("Activado");
    expect(app.findAll(".interruptor")[1]?.text()).not.toContain("Desactivado");

    const segmentos = app.findAll(".segmentado .segmento");
    expect(segmentos).toHaveLength(3);
    expect(segmentos.map((segmento) => segmento.find("input").attributes("value"))).toEqual([
      "",
      "light",
      "dark",
    ]);
    expect(segmentos.map((segmento) => segmento.text())).toEqual([
      texto("config.apariencia.auto"),
      texto("config.apariencia.claro"),
      texto("config.apariencia.oscuro"),
    ]);
    const seleccionado = app.get(".segmento.seleccionada");
    expect(seleccionado.classes()).toContain("seleccionada");
    expect((seleccionado.get("input").element as HTMLInputElement).checked).toBe(true);
  });

  it("resume variante, modalidad, dificultad y color en una banda compacta y se actualiza al cambiar", async () => {
    const app = montar({ color: "negras", variante: "caballeria", nivel: "dificil", modo: "mejor_de_tres" });
    const datos = app.findAll(".resumen-dato");
    expect(datos).toHaveLength(4);
    expect(datos.map((dato) => dato.find("dt").text())).toEqual([
      texto("config.resumen.variante"),
      texto("config.resumen.modalidad"),
      texto("config.resumen.dificultad"),
      texto("config.resumen.color"),
    ]);
    expect(datos.map((dato) => dato.find("dd").text())).toEqual([
      VARIANTES.caballeria.nombre,
      texto("modo.mejor_de_tres"),
      texto("nivel.dificil"),
      texto("config.color.negras"),
    ]);
    expect(app.find(".resumen-cabecera").exists()).toBe(false);
    expect(app.find(".resumen-comienza").exists()).toBe(false);
    expect(app.find(".resumen-texto").exists()).toBe(false);
    expect(app.find(".variante-chip").exists()).toBe(false);
    expect(app.find(".previa-cruce").exists()).toBe(false);
    expect(app.get(".resumen").text()).not.toMatch(/Empiezan|Personaje elegido|Adversario elegido/);

    await app.setProps({
      preferencias: {
        ...PREFERENCIAS_POR_DEFECTO,
        variante: "los-alamos",
        color: "blancas",
        modo: "rapida",
        nivel: "facil",
      },
    });
    const tablero = app.getComponent(TableroAjedrez);
    expect(tablero.props("estado")).toEqual(crearEstadoInicial("los-alamos"));
    expect(tablero.props("orientacion")).toBe("blancas");
    expect(app.findAll(".resumen-dato dd").map((dato) => dato.text())).toEqual([
      VARIANTES["los-alamos"].nombre,
      texto("modo.rapida"),
      texto("nivel.facil"),
      texto("config.color.blancas"),
    ]);
    expect(app.get(".resumen-datos").text()).toContain(VARIANTES["los-alamos"].nombre);
    expect(app.get(".previa-tablero").attributes("aria-label")).toBe(
      texto("config.variante.previa", { nombre: VARIANTES["los-alamos"].nombre }),
    );
    expect(app.get('[data-variante="los-alamos"]').classes()).toContain("seleccionada");
  });

  it("muestra la nota de color y el resumen compacto según el color elegido", () => {
    const app = montar();
    expect(app.text()).toContain(t("config.colorNota"));
    expect(app.get(".resumen legend").text()).toBe(texto("config.duelo"));
    expect(app.get(".resumen-datos").text()).toContain(texto("config.color.blancas"));
    expect(app.text()).not.toMatch(
      /Personaje elegido|Adversario elegido|Empiezan|Previsualización del duelo/,
    );

    const negras = montar({
      color: "negras",
      variante: "caballeria",
      nivel: "dificil",
      modo: "mejor_de_tres",
    });
    expect(negras.get(".resumen-datos").text()).toContain(texto("config.color.negras"));
    expect(negras.findAll(".nota")).toHaveLength(1);

    const aleatorio = montar({ color: "aleatorio" });
    expect(aleatorio.get(".resumen-datos").text()).toContain(texto("config.color.aleatorio"));
  });

  it("emite empezar al pulsar el botón principal y no muestra texto de Connect IV", async () => {
    const app = montar();
    const boton = app.get(".boton.primario");
    expect(boton.text()).toBe(t("config.empezar"));
    expect(boton.text()).toBe("Comenzar el duelo");
    await boton.trigger("click");
    expect(app.emitted("empezar")).toHaveLength(1);
    expect(app.emitted("cambiar")).toBeUndefined();
    expect(app.html()).not.toMatch(/CONNECT\s+IV/i);
  });
});

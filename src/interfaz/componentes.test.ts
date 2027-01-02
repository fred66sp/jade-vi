// @vitest-environment jsdom
/** Pruebas de los componentes visuales de interfaz y su accesibilidad básica. */
import { readFileSync } from "node:fs";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { imagenCondecoracion } from "./arte.ts";
import Icono, { type NombreIcono } from "./comun/Icono.vue";
import MedallaLogro from "./progreso/MedallaLogro.vue";
import ProgresoActividad from "./progreso/ProgresoActividad.vue";
import ProgresoBarras from "./progreso/ProgresoBarras.vue";
import ProgresoDonut from "./progreso/ProgresoDonut.vue";
import ProgresoLinea from "./progreso/ProgresoLinea.vue";
import VitrinaLogros, { type LogroVitrina } from "./progreso/VitrinaLogros.vue";

describe("Icono", () => {
  const nombres: NombreIcono[] = [
    "inicio",
    "jugar",
    "configuracion",
    "progreso",
    "claro",
    "oscuro",
    "sonido",
    "silencio",
    "deshacer",
    "pista",
    "cerrar",
    "reiniciar",
    "flecha",
    "clasica",
    "rapida",
    "mejor_de_tres",
    "entrenamiento",
  ];

  it("dibuja cada nombre como SVG decorativo de 24 con trazo uniforme", () => {
    for (const nombre of nombres) {
      const wrapper = mount(Icono, { props: { nombre } });
      const svg = wrapper.get("svg");
      expect(svg.attributes("width")).toBe("24");
      expect(svg.attributes("height")).toBe("24");
      expect(svg.attributes("viewBox")).toBe("0 0 24 24");
      expect(svg.attributes("stroke")).toBe("currentColor");
      expect(svg.attributes("stroke-width")).toBe("1.75");
      expect(svg.attributes("aria-hidden")).toBe("true");
      expect(svg.attributes("focusable")).toBe("false");
      expect(svg.findAll("path, circle").length).toBeGreaterThan(0);
    }
  });
});

describe("ProgresoDonut", () => {
  it("pinta arcos proporcionales, total, porcentaje y cifras en el aria-label", () => {
    const wrapper = mount(ProgresoDonut, {
      props: { victorias: 5, derrotas: 3, empates: 2, etiqueta: "Resultados" },
    });
    const svg = wrapper.get("svg");
    expect(svg.attributes("role")).toBe("img");
    expect(wrapper.findAll(".donut-arco")).toHaveLength(3);
    expect(wrapper.get(".donut-total").text()).toBe("10");
    expect(wrapper.get(".donut-porcentaje").text()).toBe("50%");
    const etiqueta = svg.attributes("aria-label") ?? "";
    expect(etiqueta).toContain("Resultados");
    expect(etiqueta).toContain("5");
    expect(etiqueta).toContain("3");
    expect(etiqueta).toContain("2");
    expect(etiqueta).toContain("50");
    expect(etiqueta).toContain("tablas");
  });

  it("sin partidas muestra 0 y 0 % sin arcos", () => {
    const wrapper = mount(ProgresoDonut, {
      props: { victorias: 0, derrotas: 0, empates: 0, etiqueta: "Resultados" },
    });
    expect(wrapper.findAll(".donut-arco")).toHaveLength(0);
    expect(wrapper.get(".donut-total").text()).toBe("0");
    expect(wrapper.get(".donut-porcentaje").text()).toBe("0%");
    expect(wrapper.get("svg").attributes("aria-label")).toContain("0%");
  });
});

describe("ProgresoBarras", () => {
  it("no renderiza nada con la lista vacía", () => {
    const wrapper = mount(ProgresoBarras, { props: { items: [] } });
    expect(wrapper.find(".barras").exists()).toBe(false);
  });

  it("usa el porcentaje real sobre escala 0-100 con formato homogéneo y pie de escala", () => {
    const wrapper = mount(ProgresoBarras, {
      props: {
        items: [
          { etiqueta: "Fácil", victorias: 1, total: 4 },
          { etiqueta: "Difícil", victorias: 3, total: 4 },
          { etiqueta: "Experto", victorias: 2, total: 10 },
        ],
      },
    });
    const rellenos = wrapper.findAll(".barra-relleno");
    expect(rellenos).toHaveLength(3);
    expect(rellenos[0]?.attributes("style")).toContain("width: 25%");
    expect(rellenos[1]?.attributes("style")).toContain("width: 75%");
    expect(rellenos[2]?.attributes("style")).toContain("width: 20%");
    expect(wrapper.text()).toContain("Fácil");
    expect(wrapper.text()).toContain("1/4 · 25 %");
    expect(wrapper.text()).toContain("3/4 · 75 %");
    expect(wrapper.text()).toContain("2/10 · 20 %");
    const escala = wrapper.get(".escala").text();
    expect(escala).toContain("0 %");
    expect(escala).toContain("50 %");
    expect(escala).toContain("100 %");
  });

  it("limpia porcentajes nulos y limita la barra al rango 0-100", () => {
    const wrapper = mount(ProgresoBarras, {
      props: {
        items: [
          { etiqueta: "Sin partidas", victorias: 0, total: 0 },
          { etiqueta: "Exceso", victorias: 5, total: 2 },
          { etiqueta: "Negativo", victorias: -2, total: 4 },
        ],
      },
    });
    const rellenos = wrapper.findAll(".barra-relleno");
    expect(rellenos[0]?.attributes("style")).toContain("width: 0%");
    expect(rellenos[1]?.attributes("style")).toContain("width: 100%");
    expect(rellenos[2]?.attributes("style")).toContain("width: 0%");
    expect(wrapper.text()).toContain("0/0 · 0 %");
    expect(wrapper.text()).toContain("5/2 · 100 %");
    expect(wrapper.text()).toContain("0/4 · 0 %");
  });
});

describe("ProgresoLinea", () => {
  it("no renderiza nada sin puntos", () => {
    const wrapper = mount(ProgresoLinea, { props: { puntos: [], etiqueta: "Evolución" } });
    expect(wrapper.find("svg").exists()).toBe(false);
  });

  it("dibuja polilínea y área con etiqueta y número de puntos", () => {
    const wrapper = mount(ProgresoLinea, { props: { puntos: [0, 0.5, 1], etiqueta: "Evolución" } });
    const svg = wrapper.get("svg");
    expect(svg.attributes("role")).toBe("img");
    expect(svg.attributes("aria-label")).toContain("Evolución");
    expect(svg.attributes("aria-label")).toContain("3");
    expect(svg.attributes("aria-label")).toContain("De la más antigua a la más reciente");
    expect(wrapper.find("polyline.trazo").exists()).toBe(true);
    expect(wrapper.find("path.area").exists()).toBe(true);
    expect(wrapper.find("line.eje").exists()).toBe(true);
  });

  it("identifica los niveles, colorea los puntos por resultado real e indica fechas y sentido", () => {
    const wrapper = mount(ProgresoLinea, {
      props: {
        puntos: [1, 0.5, 0],
        resultados: ["victoria", "tablas", "derrota"] as const,
        fechaInicio: "01/12 12:00",
        fechaFin: "03/12 12:00",
        etiqueta: "Evolución",
      },
    });
    const svg = wrapper.get("svg");
    expect(svg.text()).toContain("Victoria");
    expect(svg.text()).toContain("Tablas");
    expect(svg.text()).toContain("Derrota");
    expect(svg.text()).toContain("01/12 12:00");
    expect(svg.text()).toContain("03/12 12:00");
    expect(wrapper.find(".flecha-tiempo").exists()).toBe(true);
    const puntos = wrapper.findAll("circle.punto-linea");
    expect(puntos).toHaveLength(3);
    expect(puntos[0]?.classes()).toContain("resultado-victoria");
    expect(puntos[1]?.classes()).toContain("resultado-tablas");
    expect(puntos[2]?.classes()).toContain("resultado-derrota");
    const etiqueta = svg.attributes("aria-label") ?? "";
    expect(etiqueta).toContain("De la más antigua a la más reciente");
    expect(etiqueta).toContain("De 01/12 12:00 a 03/12 12:00");
  });

  it("soporta un único punto", () => {
    const wrapper = mount(ProgresoLinea, {
      props: { puntos: [0.75], resultados: ["victoria"], etiqueta: "Evolución" },
    });
    expect(wrapper.findAll("circle.punto")).toHaveLength(1);
    expect(wrapper.get("circle.punto").classes()).toContain("resultado-victoria");
    expect(wrapper.find("polyline").exists()).toBe(false);
    expect(wrapper.get("svg").attributes("aria-label")).toContain("1 puntos");
  });
});

describe("ProgresoActividad", () => {
  it("pinta 14 barras con título accesible, altura mínima y opacidad creciente", () => {
    const dias = Array.from({ length: 14 }, (_, indice) => ({
      dia: `2026-12-${String(indice + 1).padStart(2, "0")}`,
      partidas: indice === 13 ? 4 : indice === 0 ? 0 : indice % 3,
    }));
    const wrapper = mount(ProgresoActividad, { props: { dias, etiqueta: "Actividad" } });
    const svg = wrapper.get("svg");
    expect(svg.attributes("role")).toBe("img");
    expect(svg.attributes("aria-label")).toBe("Actividad");
    const barras = wrapper.findAll("rect.barra-actividad");
    expect(barras).toHaveLength(14);
    const primera = barras[0] as (typeof barras)[number];
    const ultima = barras[13] as (typeof barras)[number];
    expect(Number(primera.attributes("height"))).toBeGreaterThan(0);
    expect(primera.get("title").text()).toContain("2026-12-01");
    expect(primera.get("title").text()).toContain("0");
    expect(ultima.get("title").text()).toContain("2026-12-14");
    expect(ultima.get("title").text()).toContain("4");
    expect(primera.attributes("aria-label")).toContain("2026-12-01");
    expect(Number(ultima.attributes("height"))).toBeGreaterThan(Number(primera.attributes("height")));
    expect(Number(ultima.attributes("opacity"))).toBeGreaterThan(Number(primera.attributes("opacity")));
    expect(wrapper.findAll("text.etiqueta-fecha").map((etiqueta) => etiqueta.text())).toEqual([
      "01/12",
      "04/12",
      "07/12",
      "10/12",
      "14/12",
    ]);
    expect(wrapper.findAll("line.marca-fecha")).toHaveLength(5);
  });
});

describe("MedallaLogro", () => {
  const estilos = readFileSync("src/interfaz/progreso/MedallaLogro.vue", "utf8");

  it("muestra la ilustración a color y el estado desbloqueado en texto, sin candado ni filtro", () => {
    const wrapper = mount(MedallaLogro, {
      props: {
        logro: "primera_victoria",
        nombre: "Primera victoria",
        descripcion: "Gana tu primera partida.",
        desbloqueado: true,
        progresoTexto: "1 de 1",
      },
    });
    expect(wrapper.classes()).toContain("desbloqueada");
    expect(wrapper.text()).toContain("Desbloqueado");
    expect(wrapper.text()).toContain("Primera victoria");
    expect(wrapper.text()).toContain("Gana tu primera partida.");
    expect(wrapper.text()).toContain("1 de 1");
    expect(wrapper.find(".candado").exists()).toBe(false);
    expect(wrapper.find("svg").exists()).toBe(false);
    const img = wrapper.get("img.medalla-imagen");
    expect(img.attributes("src")).toBe("/art/jade-vi/condecoraciones/primera_victoria.webp");
    expect(img.attributes("alt")).toBe("");
    expect(img.attributes("aria-hidden")).toBe("true");
    expect(img.attributes("width")).toBe("128");
    expect(img.attributes("height")).toBe("128");
    expect(img.attributes("style")).toBeUndefined();
    expect(estilos).not.toMatch(/\.bloqueada \.medalla-imagen\s*\{[^}]*filter:/);
    expect(estilos).not.toMatch(/\.desbloqueada \.medalla-imagen\s*\{[^}]*filter:/);
  });

  it("bloqueada muestra candado pequeño, ilustración bloqueada y estado en texto", () => {
    const wrapper = mount(MedallaLogro, {
      props: {
        logro: "racha_tres",
        nombre: "En racha",
        descripcion: "Gana tres partidas seguidas.",
        desbloqueado: false,
        progresoTexto: "1 de 3",
      },
    });
    expect(wrapper.classes()).toContain("bloqueada");
    expect(wrapper.text()).toContain("Bloqueado");
    expect(wrapper.get("img.medalla-imagen").attributes("src")).toBe(
      "/art/jade-vi/condecoraciones/racha_tres-bloqueada.webp",
    );
    const candado = wrapper.get(".candado");
    expect(candado.attributes("aria-hidden")).toBe("true");
    expect(candado.attributes("viewBox")).toBe("0 0 24 24");
  });

  it("asigna una ilustración original distinta y coherente a cada logro", () => {
    const ids = [
      "primera_victoria",
      "racha_tres",
      "victoria_facil",
      "victoria_dificil",
      "victoria_experto",
      "victoria_sin_ayudas",
      "diez_partidas",
      "serie_ganada",
    ] as const;
    const srcs = ids.map((logro) => {
      const wrapper = mount(MedallaLogro, {
        props: {
          logro,
          nombre: "Logro",
          descripcion: "Descripción",
          desbloqueado: true,
          progresoTexto: "1 de 1",
        },
      });
      expect(wrapper.classes()).toContain(`logro-${logro}`);
      const img = wrapper.get(".medalla-imagen");
      expect(img.attributes("width")).toBe("128");
      expect(img.attributes("height")).toBe("128");
      const src = img.attributes("src");
      expect(src).toBe(imagenCondecoracion(logro, true));
      expect(src).toMatch(/^\/art\/jade-vi\/condecoraciones\/[a-z_]+\.webp$/);
      return src;
    });
    expect(new Set(srcs).size).toBe(ids.length);
  });
});

describe("VitrinaLogros", () => {
  const definiciones: readonly { id: LogroVitrina["id"]; nombre: string }[] = [
    { id: "primera_victoria", nombre: "Primera victoria" },
    { id: "racha_tres", nombre: "En racha" },
    { id: "victoria_facil", nombre: "Rival domado" },
    { id: "victoria_dificil", nombre: "Cabeza fría" },
    { id: "victoria_experto", nombre: "Maestro de la máquina" },
    { id: "victoria_sin_ayudas", nombre: "A pulso" },
    { id: "diez_partidas", nombre: "Veterano" },
    { id: "serie_ganada", nombre: "Serie ganada" },
  ];

  function logros(desbloqueados: readonly LogroVitrina["id"][]): LogroVitrina[] {
    return definiciones.map((definicion) => ({
      id: definicion.id,
      nombre: definicion.nombre,
      descripcion: `Descripción de ${definicion.nombre}.`,
      desbloqueado: desbloqueados.includes(definicion.id),
      progresoTexto: desbloqueados.includes(definicion.id) ? "1 de 1" : "0 de 1",
    }));
  }

  it("muestra las ocho condecoraciones en orden, con estado, candado y contador real", () => {
    const wrapper = mount(VitrinaLogros, {
      props: { logros: logros(["primera_victoria", "racha_tres"]), desbloqueados: 2 },
    });
    expect(wrapper.get(".vitrina-titulo").text().toLowerCase()).toBe("vitrina de honores");
    expect(wrapper.find(".vitrina-subtitulo").exists()).toBe(false);
    expect(wrapper.attributes("aria-label")).toBe("Vitrina de honores");
    expect(wrapper.get(".vitrina-contador").text()).toContain("2 / 8");
    const items = wrapper.findAll(".vitrina-logro");
    expect(items).toHaveLength(8);
    expect(items.map((item) => item.get(".vitrina-tooltip-nombre").text())).toEqual(
      definiciones.map((definicion) => definicion.nombre),
    );
    expect(items.map((item) => item.get("img.vitrina-imagen").attributes("src"))).toEqual(
      definiciones.map((definicion) =>
        imagenCondecoracion(
          definicion.id,
          definicion.id === "primera_victoria" || definicion.id === "racha_tres",
        ),
      ),
    );
    expect(wrapper.findAll(".vitrina-logro.desbloqueada")).toHaveLength(2);
    expect(wrapper.findAll(".vitrina-logro.bloqueada")).toHaveLength(6);
    expect(wrapper.findAll(".candado")).toHaveLength(6);
    for (const item of items) {
      const img = item.get("img.vitrina-imagen");
      expect(img.attributes("alt")).toBe("");
      expect(img.attributes("aria-hidden")).toBe("true");
      expect(img.attributes("width")).toBe("128");
      expect(img.attributes("height")).toBe("128");
      const ficha = item.get("button.vitrina-ficha");
      expect(ficha.attributes("type")).toBe("button");
      const tooltip = item.get(".vitrina-tooltip");
      expect(tooltip.attributes("role")).toBe("tooltip");
      expect(ficha.attributes("aria-describedby")).toBe(tooltip.attributes("id"));
      expect(tooltip.text()).toContain(item.get(".vitrina-tooltip-nombre").text());
      expect(tooltip.text()).toContain("Descripción de");
      expect(tooltip.text()).toMatch(/Desbloqueado|Bloqueado/);
      expect(tooltip.text()).toMatch(/[01] de 1/);
    }
    expect(items[0]?.get(".vitrina-tooltip-estado").text()).toBe("Desbloqueado");
    expect(items[2]?.get(".vitrina-tooltip-estado").text()).toBe("Bloqueado");
    expect(items[0]?.find(".candado").exists()).toBe(false);
    expect(items[2]?.find(".candado").exists()).toBe(true);
  });

  it("no crea el pie sin slot y lo renderiza dentro de la vitrina cuando se le pasa", () => {
    const sinPie = mount(VitrinaLogros, {
      props: { logros: logros([]), desbloqueados: 0 },
    });
    expect(sinPie.find(".vitrina-pie").exists()).toBe(false);
    expect(sinPie.find(".vitrina-cuerpo").exists()).toBe(true);

    const conPie = mount(VitrinaLogros, {
      props: { logros: logros([]), desbloqueados: 0 },
      slots: { pie: '<p class="prueba-pie">Pie de prueba</p>' },
    });
    const cuerpo = conPie.get(".vitrina .vitrina-cuerpo");
    const pie = cuerpo.get(".vitrina-pie");
    expect(pie.get(".prueba-pie").text()).toBe("Pie de prueba");
    expect(conPie.get(".vitrina").element.contains(pie.element)).toBe(true);
    expect(cuerpo.element.lastElementChild).toBe(pie.element);
  });

  it("acepta título y subtítulo opcionales sin alterar el estado por defecto", () => {
    const wrapper = mount(VitrinaLogros, {
      props: {
        logros: logros(["primera_victoria"]),
        desbloqueados: 1,
        titulo: "La vitrina de honores.",
        subtitulo: "Cada victoria escribe una página de tu historia.",
      },
    });
    expect(wrapper.get(".vitrina-titulo").text()).toBe("La vitrina de honores.");
    expect(wrapper.get(".vitrina-subtitulo").text()).toBe("Cada victoria escribe una página de tu historia.");
    expect(wrapper.attributes("aria-label")).toBe("La vitrina de honores.");
    expect(wrapper.findAll(".vitrina-logro")).toHaveLength(8);
    expect(wrapper.get(".vitrina-contador").text()).toContain("1 / 8");
  });

  it("marca solo las medallas resaltadas y mantiene el marco sin tarjetas", () => {
    const wrapper = mount(VitrinaLogros, {
      props: {
        logros: logros(["primera_victoria", "victoria_sin_ayudas"]),
        desbloqueados: 2,
        resaltados: ["victoria_sin_ayudas"],
      },
    });
    const resaltados = wrapper.findAll(".vitrina-logro.resplandor");
    expect(resaltados).toHaveLength(1);
    expect(resaltados[0]?.get(".vitrina-tooltip-nombre").text()).toBe("A pulso");
    expect(wrapper.find("article").exists()).toBe(false);
    expect(wrapper.findAll(".vitrina-medallas > li")).toHaveLength(8);
  });

  it("declara las tres rejillas por container query, clamp fluido y movimiento reducido", () => {
    const componente = readFileSync("src/interfaz/progreso/VitrinaLogros.vue", "utf8");
    expect(componente).toContain("container-type: inline-size");
    expect(componente).toContain("@container vitrina (width < 350px)");
    expect(componente).toContain("@container vitrina (width >= 500px)");
    const angosta = componente.slice(
      componente.indexOf("@container vitrina (width < 350px)"),
      componente.indexOf("@container vitrina (width >= 500px)"),
    );
    const ancha = componente.slice(componente.indexOf("@container vitrina (width >= 500px)"));
    expect(componente).toMatch(
      /\.vitrina-medallas \{[\s\S]*?grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/,
    );
    expect(angosta).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
    expect(ancha).toContain("grid-template-columns: repeat(8, minmax(0, 1fr))");
    expect(componente).toMatch(/--vitrina-medalla: clamp\(\d+px, [\d.]+cqi, \d+px\)/);
    expect(componente).toMatch(/--vitrina-sep-x: clamp\(\d+px, [\d.]+cqi, \d+px\)/);
    expect(componente).toMatch(/--vitrina-sep-y: clamp\(\d+px, [\d.]+cqi, \d+px\)/);
    expect(componente).toContain("@media (prefers-reduced-motion: reduce)");
    expect(componente).not.toContain("--c4-");
    expect(componente).not.toContain("CONNECT IV");
  });
});

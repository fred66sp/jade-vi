// @vitest-environment jsdom
/** Pruebas de la vista de Progreso: datos reales derivados, estados y accesibilidad. */
import { readFileSync } from "node:fs";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { PERSONAJES_HUMANOS, type PersonajeHumano } from "../dominio/index.ts";
import {
  IDS_LOGROS,
  LOGROS_POR_PERSONAJE_VACIO,
  type LogrosPorPersonaje,
  type RegistroPartida,
} from "../progresion/index.ts";
import { imagenCondecoracion } from "./arte.ts";
import { formatearFecha } from "./formato.ts";
import ProgresoLinea from "./progreso/ProgresoLinea.vue";
import VistaProgreso from "./progreso/VistaProgreso.vue";

let wrapper: VueWrapper | null = null;

function montar(props: {
  historial: readonly RegistroPartida[];
  logros?: LogrosPorPersonaje;
  personaje?: PersonajeHumano;
  hoy?: string;
}): VueWrapper {
  wrapper = mount(VistaProgreso, {
    props: {
      logros: LOGROS_POR_PERSONAJE_VACIO,
      personaje: "estratega",
      ...props,
    },
  });
  return wrapper;
}

function registro(id: number, fecha: string, extra: Partial<RegistroPartida> = {}): RegistroPartida {
  return {
    fecha: `${fecha}T12:00:00.000Z`,
    partidaId: `p-${id}`,
    personaje: "estratega",
    variante: "imperial",
    modo: "clasica",
    nivel: "normal",
    resultado: "derrota",
    duracionMs: 60_000,
    movimientos: 20,
    ayudas: 0,
    serie: null,
    ...extra,
  };
}

const HISTORIAL: readonly RegistroPartida[] = [
  registro(1, "2026-12-01", { nivel: "facil", resultado: "derrota" }),
  registro(2, "2026-12-02", { nivel: "facil", resultado: "victoria", duracionMs: 120_000 }),
  registro(3, "2026-12-03", {
    variante: "caballeria",
    modo: "rapida",
    nivel: "normal",
    resultado: "victoria",
    duracionMs: 180_000,
    movimientos: 40,
    ayudas: 1,
  }),
  registro(4, "2026-12-04", {
    variante: "caballeria",
    modo: "rapida",
    nivel: "normal",
    resultado: "victoria",
    duracionMs: 0,
    movimientos: 25,
  }),
  registro(5, "2026-12-05", {
    modo: "clasica",
    nivel: "normal",
    resultado: "tablas",
    duracionMs: 90_000,
    movimientos: 15,
    ayudas: 2,
  }),
  registro(6, "2026-12-06", {
    modo: "mejor_de_tres",
    nivel: "experto",
    resultado: "derrota",
    duracionMs: 30_000,
    movimientos: 10,
  }),
  registro(7, "2026-12-07", {
    modo: "mejor_de_tres",
    nivel: "normal",
    resultado: "victoria",
    duracionMs: 150_000,
    movimientos: 50,
  }),
  registro(8, "2026-12-08", {
    modo: "mejor_de_tres",
    nivel: "normal",
    resultado: "victoria",
    duracionMs: 120_000,
    movimientos: 45,
    serie: "ganada",
  }),
  registro(9, "2026-12-09", {
    nivel: "experto",
    resultado: "victoria",
    duracionMs: 240_000,
    movimientos: 60,
  }),
  registro(10, "2026-12-10", { ayudas: 1 }),
];

function kpi(app: VueWrapper, etiqueta: string): string {
  const kpiEncontrado = app.findAll(".kpi").find((item) => item.get("dt").text() === etiqueta);
  if (!kpiEncontrado) throw new Error(`KPI ausente: ${etiqueta}`);
  return kpiEncontrado.get("dd").text();
}

function textoBloque(app: VueWrapper, titulo: string): string {
  const encontrado = app.findAll(".bloque").find((item) => item.get("h2").text() === titulo);
  if (!encontrado) throw new Error(`Bloque ausente: ${titulo}`);
  return encontrado.text();
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

describe("VistaProgreso sin partidas", () => {
  it("muestra el estado vacío honesto sin cifras ni gráficos y emite jugar", async () => {
    const app = montar({ historial: [], logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    expect(app.get(".vista-progreso-escena").classes()).toContain("escena-ambiental");
    expect(app.get("h1").text()).toBe("Tu progreso");
    expect(app.text()).toContain("Aún no hay partidas registradas");
    expect(app.find(".kpis").exists()).toBe(false);
    expect(app.find(".donut").exists()).toBe(false);
    expect(app.find(".tabla-historial").exists()).toBe(false);
    expect(app.find(".vitrina").exists()).toBe(false);
    expect(app.text()).not.toContain("Sin datos todavía");
    const cta = app.get(".vacio .boton.primario");
    expect(cta.text()).toContain("Jugar la primera");
    await cta.trigger("click");
    expect(app.emitted("jugar")).toHaveLength(1);
  });
});

describe("VistaProgreso con historial real", () => {
  it("deriva KPIs, rachas, porcentaje, duración media y partidas con ayudas", () => {
    const app = montar({ historial: HISTORIAL, logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    expect(kpi(app, "Partidas")).toBe("10");
    expect(kpi(app, "Victorias")).toBe("6");
    expect(kpi(app, "% victorias")).toBe("60 %");
    expect(kpi(app, "Mejor racha")).toBe("3");
    expect(kpi(app, "Racha actual")).toBe("0");
    expect(kpi(app, "Duración media")).toBe("1:56");
    expect(kpi(app, "Con ayudas")).toBe("3");
  });

  it("alimenta donut, evolución y actividad con los datos del historial", () => {
    const app = montar({ historial: HISTORIAL, logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    expect(app.get(".donut-total").text()).toBe("10");
    expect(app.get(".donut-porcentaje").text()).toBe("60%");
    expect(app.findAll(".donut-arco")).toHaveLength(3);

    const linea = app.findComponent(ProgresoLinea);
    expect(linea.props("puntos")).toEqual([0, 1, 1, 1, 0.5, 0, 1, 1, 1, 0]);
    expect(linea.props("resultados")).toEqual([
      "derrota",
      "victoria",
      "victoria",
      "victoria",
      "tablas",
      "derrota",
      "victoria",
      "victoria",
      "victoria",
      "derrota",
    ]);
    const primero = HISTORIAL[0];
    const ultimo = HISTORIAL.at(-1);
    expect(primero && ultimo).toBeTruthy();
    expect(linea.props("fechaInicio")).toBe(formatearFecha(primero?.fecha ?? ""));
    expect(linea.props("fechaFin")).toBe(formatearFecha(ultimo?.fecha ?? ""));
    expect(linea.props("etiqueta")).toBe("Evolución");
    const puntosLinea = app.findAll(".linea circle.punto-linea");
    expect(puntosLinea).toHaveLength(10);
    expect(puntosLinea[0]?.classes()).toContain("resultado-derrota");
    expect(puntosLinea[1]?.classes()).toContain("resultado-victoria");
    expect(puntosLinea[4]?.classes()).toContain("resultado-tablas");

    expect(app.findAll("rect.barra-actividad")).toHaveLength(14);
    const actividad = app.get(".actividad svg");
    expect(actividad.attributes("aria-label")).toBe("Actividad");
    expect(actividad.findAll("title").at(-1)?.text()).toContain("2026-12-10: 1 partida");
  });

  it("usa la fecha UTC de hoy cuando no se pasa hoy", () => {
    const app = montar({ historial: [], logros: LOGROS_POR_PERSONAJE_VACIO });
    expect(app.find(".actividad").exists()).toBe(false);
    wrapper?.unmount();
    const conHistorial = montar({ historial: HISTORIAL, logros: LOGROS_POR_PERSONAJE_VACIO });
    const hoyUtc = new Date().toISOString().slice(0, 10);
    expect(conHistorial.get(".actividad svg").findAll("title").at(-1)?.text()).toContain(hoyUtc);
  });

  it("muestra barras solo con los grupos reales por variante, nivel y modo", () => {
    const app = montar({ historial: HISTORIAL, logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    const variante = textoBloque(app, "Por variante");
    expect(variante).toContain("Imperial");
    expect(variante).toContain("4/8 · 50 %");
    expect(variante).toContain("Caballería");
    expect(variante).toContain("2/2 · 100 %");
    expect(variante).not.toContain("Los Álamos");

    const nivel = textoBloque(app, "Por nivel");
    expect(nivel).toContain("Fácil");
    expect(nivel).toContain("1/2 · 50 %");
    expect(nivel).toContain("Normal");
    expect(nivel).toContain("4/6 · 67 %");
    expect(nivel).toContain("Experto");
    expect(nivel).toContain("1/2 · 50 %");
    expect(nivel).not.toContain("Principiante");
    expect(nivel).not.toContain("Difícil");

    const modo = textoBloque(app, "Por modo");
    expect(modo).toContain("Clásica");
    expect(modo).toContain("2/5 · 40 %");
    expect(modo).toContain("Rápida");
    expect(modo).toContain("2/2 · 100 %");
    expect(modo).toContain("Mejor de tres");
    expect(modo).toContain("2/3 · 67 %");
    expect(modo).not.toContain("Entrenamiento");
  });

  it("pinta las ocho condecoraciones detalladas sin duplicar la fila de medallones", () => {
    const app = montar({ historial: HISTORIAL, logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    expect(app.find(".vitrina").exists()).toBe(false);
    expect(app.findAll(".vitrina-logro")).toHaveLength(0);
    const medallas = app.findAll(".medallas-detalle .medalla");
    expect(medallas).toHaveLength(8);
    expect(app.findAll(".medallas-detalle .medalla.desbloqueada")).toHaveLength(7);
    expect(app.findAll(".medallas-detalle .medalla.bloqueada")).toHaveLength(1);
    const cabecera = app.get(".logros .logros-cabecera");
    expect(cabecera.get("h2").text()).toBe("Vitrina de honores");
    expect(cabecera.get(".logros-contador").text()).toBe("7 / 8");
    expect(cabecera.get(".logros-contador").attributes("aria-hidden")).toBe("true");
    expect(cabecera.text()).toContain("7 de 8 desbloqueadas.");
    const nombres = medallas.map((medalla) => medalla.get(".medalla-nombre").text());
    expect(nombres).toEqual([
      "Primera victoria",
      "En racha",
      "Rival domado",
      "Cabeza fría",
      "Maestro de la máquina",
      "A pulso",
      "Veterano",
      "Serie ganada",
    ]);
    const bloqueada = medallas[3];
    expect(bloqueada?.classes()).toContain("bloqueada");
    expect(bloqueada?.text()).toContain("Bloqueado");
    expect(bloqueada?.text()).toContain("0 de 1");
    const imagenes = medallas.map((medalla) => medalla.get("img.medalla-imagen").attributes("src"));
    expect(imagenes).toEqual(IDS_LOGROS.map((id) => imagenCondecoracion(id, id !== "victoria_dificil")));
    expect(imagenes[3]).toContain("-bloqueada.webp");
  });

  it("permite consultar las condecoraciones de cada personaje de forma independiente", async () => {
    const historial = [
      ...HISTORIAL,
      registro(11, "2026-12-11", { personaje: "ingeniera", resultado: "victoria", ayudas: 0 }),
    ];
    const app = montar({ historial, personaje: "estratega", hoy: "2026-12-10" });
    expect(app.get(".logros-cabecera .logros-contador").text()).toBe("7 / 8");
    const selector = app.findAll(".logros-personajes .filtro");
    expect(selector).toHaveLength(PERSONAJES_HUMANOS.length);
    expect(selector.map((boton) => boton.text())).toEqual([
      "El Estratega",
      "La Ingeniera",
      "El Profesor",
      "La Aristócrata",
      "El Capitán",
    ]);
    expect(selector.map((boton) => boton.attributes("aria-pressed"))).toEqual([
      "true",
      "false",
      "false",
      "false",
      "false",
    ]);
    expect(app.get(".logros-personajes").attributes("aria-label")).toBe(
      "Elegir personaje para las condecoraciones",
    );
    await selector[1]?.trigger("click");
    expect(app.get(".logros-cabecera .logros-contador").text()).toBe("2 / 8");
    expect(app.findAll(".medallas-detalle .medalla.desbloqueada")).toHaveLength(2);
    expect(app.get(".logros-cabecera .sr-only").text().trim()).toBe("La Ingeniera: 2 de 8 desbloqueadas.");
    expect(
      app.findAll(".logros-personajes .filtro").map((boton) => boton.attributes("aria-pressed")),
    ).toEqual(["false", "true", "false", "false", "false"]);
  });

  it("pinta el historial más reciente primero, con columnas, filtros y paginación de 8", async () => {
    const app = montar({ historial: HISTORIAL, logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    const cabeceras = app.findAll(".tabla-historial thead th").map((th) => th.text());
    expect(cabeceras).toEqual(["Fecha", "Variante", "Modo", "Nivel", "Resultado", "Duración", "Movimientos"]);
    const filas = app.findAll(".tabla-historial tbody tr");
    expect(filas).toHaveLength(8);
    expect(filas[0]?.get("time").attributes("datetime")).toBe("2026-12-10T12:00:00.000Z");
    expect(filas[7]?.get("time").attributes("datetime")).toBe("2026-12-03T12:00:00.000Z");
    expect(filas[0]?.text()).toContain("Derrota");
    expect(filas[0]?.text()).toContain("Imperial");
    expect(filas[0]?.text()).toContain("Clásica");
    expect(filas[0]?.text()).toContain("Normal");
    expect(filas[0]?.text()).toContain("1:00");
    expect(filas[0]?.text()).toContain("20");

    const filtros = app.findAll(".historial-controles .filtro");
    expect(filtros.map((boton) => boton.text())).toEqual(["Todas", "Victorias", "Derrotas", "Tablas"]);
    expect(filtros[0]?.attributes("aria-pressed")).toBe("true");
    expect(filtros[1]?.attributes("aria-pressed")).toBe("false");

    const nav = app.get("nav.paginacion");
    const anterior = nav.findAll("button")[0];
    const siguiente = nav.findAll("button")[1];
    expect(anterior?.text()).toBe("Anterior");
    expect(siguiente?.text()).toBe("Siguiente");
    expect(anterior?.attributes("disabled")).toBeDefined();
    expect(siguiente?.attributes("disabled")).toBeUndefined();
    const indicador = app.get(".pagina");
    expect(indicador.attributes("aria-live")).toBe("polite");
    expect(indicador.text()).toBe("Página 1 de 2");

    expect(app.find(".nota").exists()).toBe(false);
    expect(app.text()).not.toContain("Datos locales de este navegador");

    await siguiente?.trigger("click");
    expect(app.findAll(".tabla-historial tbody tr")).toHaveLength(2);
    expect(app.get(".pagina").text()).toBe("Página 2 de 2");
    expect(nav.findAll("button")[0]?.attributes("disabled")).toBeUndefined();
    expect(nav.findAll("button")[1]?.attributes("disabled")).toBeDefined();

    await filtros[3]?.trigger("click");
    expect(indicador.text()).toBe("Página 1 de 1");
    expect(app.findAll(".tabla-historial tbody tr")).toHaveLength(1);
    expect(app.get(".tabla-historial tbody").text()).toContain("Tablas");
    expect(app.findAll(".historial-controles .filtro")[3]?.attributes("aria-pressed")).toBe("true");
    expect(app.findAll(".historial-controles .filtro")[0]?.attributes("aria-pressed")).toBe("false");
  });

  it("filtra por victorias y derrotas y muestra el aviso cuando no hay coincidencias", async () => {
    const soloVictoria = [registro(1, "2026-12-01", { resultado: "victoria" })];
    const app = montar({ historial: soloVictoria, logros: LOGROS_POR_PERSONAJE_VACIO, hoy: "2026-12-10" });
    await app.findAll(".historial-controles .filtro")[1]?.trigger("click");
    expect(app.findAll(".tabla-historial tbody tr")).toHaveLength(1);
    await app.findAll(".historial-controles .filtro")[2]?.trigger("click");
    expect(app.find(".tabla-historial").exists()).toBe(false);
    expect(app.get(".filtro-vacio").text()).toBe("No hay partidas con este resultado.");
    expect(app.get(".pagina").text()).toBe("Página 1 de 1");
  });
});

describe("VistaProgreso límites técnicos", () => {
  const fuente = readFileSync("src/interfaz/progreso/VistaProgreso.vue", "utf8");

  it("no depende de capas heredadas, Connect IV ni tokens ajenos", () => {
    expect(fuente).not.toMatch(/heredado/);
    expect(fuente).not.toContain("CONNECT IV");
    expect(fuente).not.toContain("--c4-");
  });

  it("diferencia por color el filtro activo y la paginación sin cambiar el diseño", () => {
    const comun = readFileSync("src/interfaz/estilos/progreso-comun.css", "utf8");
    const activo = comun.slice(comun.indexOf(".filtro.activo,"));
    expect(activo.slice(0, 800)).toContain("var(--jv-jade-vivo-1)");
    expect(activo.slice(0, 800)).toContain("var(--jv-jade-vivo-2)");
    expect(activo.slice(0, 800)).toContain("var(--jv-jade-vivo-3)");
    const historial = readFileSync("src/interfaz/estilos/progreso-historial.css", "utf8");
    const paginacion = historial.slice(historial.indexOf(".paginacion .boton {"));
    expect(paginacion.slice(0, 900)).toContain(
      "linear-gradient(180deg, var(--jv-jade-paginacion-1), var(--jv-jade-paginacion-2))",
    );
    expect(paginacion.slice(0, 900)).toContain("color: var(--jv-oro-claro)");
  });
});

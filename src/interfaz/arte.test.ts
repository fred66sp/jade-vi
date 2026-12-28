/** Rutas del arte v2 de Jade VI: correspondencia con personajes, piezas y logros. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PERSONAJES_HUMANOS } from "../dominio/index.ts";
import { NIVELES_IA } from "../ia/index.ts";
import { IDS_LOGROS, LOGROS } from "../progresion/index.ts";
import {
  ICONOS_MENU,
  ILUSTRACION_FICHA_PERSONAJE,
  ILUSTRACION_FICHA_RIVAL,
  imagenCondecoracion,
  imagenPieza,
  MEDALLON_CABECERA,
  RETRATO_MEDALLON_PERSONAJE,
  RETRATO_MEDALLON_RIVAL,
  RETRATO_PERSONAJE,
  RETRATO_RIVAL,
} from "./arte.ts";

function bytes(ruta: string): string {
  return readFileSync(`public${ruta}`, "latin1");
}

describe("arte de Jade VI", () => {
  it("asocia cada personalidad y cada nivel con su retrato v2 existente", () => {
    for (const personaje of PERSONAJES_HUMANOS) {
      expect(RETRATO_PERSONAJE[personaje]).toBe(`/art/jade-vi/retratos/${personaje}.webp`);
    }
    const rivales = NIVELES_IA.map((nivel) => RETRATO_RIVAL[nivel]);
    expect(rivales).toEqual([
      "/art/jade-vi/retratos/aprendiz.webp",
      "/art/jade-vi/retratos/erudito.webp",
      "/art/jade-vi/retratos/general.webp",
      "/art/jade-vi/retratos/emperador.webp",
      "/art/jade-vi/retratos/emperatriz.webp",
    ]);
    for (const ruta of [...Object.values(RETRATO_PERSONAJE), ...Object.values(RETRATO_RIVAL)]) {
      const contenido = bytes(ruta);
      expect(contenido.slice(0, 4)).toBe("RIFF");
      expect(contenido.slice(8, 12)).toBe("WEBP");
    }
    expect(new Set([...Object.values(RETRATO_PERSONAJE), ...Object.values(RETRATO_RIVAL)]).size).toBe(10);
  });

  it("sirve los retratos medallón con alfa real y conserva los originales", () => {
    for (const personaje of PERSONAJES_HUMANOS) {
      expect(RETRATO_MEDALLON_PERSONAJE[personaje]).toBe(
        `/art/jade-vi/retratos/medallones/${personaje}.webp`,
      );
    }
    expect(NIVELES_IA.map((nivel) => RETRATO_MEDALLON_RIVAL[nivel])).toEqual([
      "/art/jade-vi/retratos/medallones/aprendiz.webp",
      "/art/jade-vi/retratos/medallones/erudito.webp",
      "/art/jade-vi/retratos/medallones/general.webp",
      "/art/jade-vi/retratos/medallones/emperador.webp",
      "/art/jade-vi/retratos/medallones/emperatriz.webp",
    ]);
    const medallones = [
      ...Object.values(RETRATO_MEDALLON_PERSONAJE),
      ...Object.values(RETRATO_MEDALLON_RIVAL),
    ];
    expect(new Set(medallones).size).toBe(10);
    for (const ruta of medallones) {
      const contenido = bytes(ruta);
      expect(contenido.slice(0, 4), ruta).toBe("RIFF");
      expect(contenido.slice(8, 12), ruta).toBe("WEBP");
      expect(contenido, ruta).toContain("ALPH");
    }
    for (const ruta of [...Object.values(RETRATO_PERSONAJE), ...Object.values(RETRATO_RIVAL)]) {
      expect(ruta).not.toContain("/medallones/");
    }
  });

  it("sirve las diez ilustraciones de ficha con alfa, 1024 × 1536 y sin sustituir retratos", () => {
    expect(Object.keys(ILUSTRACION_FICHA_PERSONAJE)).toEqual([...PERSONAJES_HUMANOS]);
    expect(NIVELES_IA.map((nivel) => ILUSTRACION_FICHA_RIVAL[nivel])).toEqual([
      "/art/jade-vi/fichas-personajes/aprendiz.webp",
      "/art/jade-vi/fichas-personajes/erudito.webp",
      "/art/jade-vi/fichas-personajes/general.webp",
      "/art/jade-vi/fichas-personajes/emperador.webp",
      "/art/jade-vi/fichas-personajes/emperatriz.webp",
    ]);
    const rutas = [
      ...Object.values(ILUSTRACION_FICHA_PERSONAJE),
      ...Object.values(ILUSTRACION_FICHA_RIVAL),
    ];
    expect(rutas).toHaveLength(10);
    expect(new Set(rutas).size).toBe(10);
    for (const ruta of rutas) {
      expect(ruta).toMatch(/^\/art\/jade-vi\/fichas-personajes\/[a-z]+\.webp$/);
      const contenido = bytes(ruta);
      expect(contenido.slice(0, 4), ruta).toBe("RIFF");
      expect(contenido.slice(8, 12), ruta).toBe("WEBP");
      expect(contenido.slice(12, 16), ruta).toBe("VP8X");
      expect(contenido.charCodeAt(20) & 0x10, ruta).toBe(0x10);
      const byte24 = (inicio: number): number =>
        contenido.charCodeAt(inicio) |
        (contenido.charCodeAt(inicio + 1) << 8) |
        (contenido.charCodeAt(inicio + 2) << 16);
      const ancho = 1 + byte24(24);
      const alto = 1 + byte24(27);
      expect(ancho, ruta).toBe(1024);
      expect(alto, ruta).toBe(1536);
      expect(contenido.length, ruta).toBeLessThan(900_000);
    }
    const retratos = [...Object.values(RETRATO_PERSONAJE), ...Object.values(RETRATO_RIVAL)];
    expect(rutas.filter((ruta) => retratos.includes(ruta))).toHaveLength(0);
  });

  it("resuelve las doce piezas con nombres normalizados y ficheros distintos", () => {
    const rutas = new Set<string>();
    for (const bando of ["blancas", "negras"] as const) {
      for (const tipo of ["K", "Q", "R", "B", "N", "P"] as const) {
        const ruta = imagenPieza(bando, tipo);
        expect(ruta).toMatch(/^\/art\/jade-vi\/piezas\/(blancas|negras)-[a-z]+\.webp$/);
        expect(bytes(ruta).slice(0, 4)).toBe("RIFF");
        rutas.add(ruta);
      }
    }
    expect(rutas.size).toBe(12);
  });

  it("sirve el emblema v3 con transparencia real y los recursos de portada y pie", () => {
    const emblema = bytes("/art/jade-vi/emblema.webp");
    expect(emblema.slice(0, 4)).toBe("RIFF");
    expect(emblema.slice(8, 12)).toBe("WEBP");
    expect(emblema).toContain("ALPH");
    for (const ruta of [
      "/art/jade-vi/escenas/portada-v3-dia.webp",
      "/art/jade-vi/escenas/portada-v3-noche.webp",
      "/art/jade-vi/accesos/jugar.webp",
      "/art/jade-vi/accesos/academia.webp",
      "/art/jade-vi/accesos/progreso.webp",
      "/art/jade-vi/pie/izquierda.webp",
      "/art/jade-vi/pie/derecha.webp",
    ]) {
      const contenido = bytes(ruta);
      expect(contenido.slice(0, 4), ruta).toBe("RIFF");
      expect(contenido.slice(8, 12), ruta).toBe("WEBP");
      expect(contenido.length, ruta).toBeLessThan(900_000);
    }
  });

  it("sirve los materiales del duelo en WebP y la esquina imperial en SVG", () => {
    for (const nombre of [
      "casilla-jade",
      "casilla-marfil",
      "panel-jade",
      "panel-cinabrio",
      "barra-turno-jade",
      "barra-turno-cinabrio",
      "boton-jade",
      "boton-marfil",
      "boton-oscuro",
      "boton-cinabrio",
    ]) {
      const contenido = bytes(`/art/jade-vi/duelo/${nombre}.webp`);
      expect(contenido.slice(0, 4), nombre).toBe("RIFF");
      expect(contenido.slice(8, 12), nombre).toBe("WEBP");
      expect(contenido.length, nombre).toBeLessThan(50_000);
    }
    expect(readFileSync("public/art/jade-vi/duelo/esquina-imperial.svg", "utf8")).toContain("<svg");
  });

  it("sirve los tres medallones de cabecera interior en WebP existente", () => {
    expect(MEDALLON_CABECERA).toEqual({
      configuracion: "/art/jade-vi/portada/botones/configurar.webp",
      academia: "/art/jade-vi/portada/botones/academia.webp",
      progreso: "/art/jade-vi/portada/honors-medallion.webp",
    });
    for (const ruta of Object.values(MEDALLON_CABECERA)) {
      const contenido = bytes(ruta);
      expect(contenido.slice(0, 4), ruta).toBe("RIFF");
      expect(contenido.slice(8, 12), ruta).toBe("WEBP");
    }
  });

  it("sirve los iconos de navegación reutilizando los cuatro existentes sin duplicarlos", () => {
    expect(ICONOS_MENU).toEqual({
      inicio: "/art/jade-vi/menu/inicio.webp",
      jugar: "/art/jade-vi/portada/botones/jugar.webp",
      academia: "/art/jade-vi/portada/botones/academia.webp",
      progreso: "/art/jade-vi/portada/honors-medallion.webp",
      configuracion: "/art/jade-vi/portada/botones/configurar.webp",
      sonidoActivo: "/art/jade-vi/menu/sonido-activo.webp",
      sonidoSilenciado: "/art/jade-vi/menu/sonido-silenciado.webp",
      temaClaro: "/art/jade-vi/menu/tema-claro.webp",
      temaOscuro: "/art/jade-vi/menu/tema-oscuro.webp",
      temaAutomatico: "/art/jade-vi/menu/tema-automatico.webp",
    });
    expect(ICONOS_MENU.academia).toBe(MEDALLON_CABECERA.academia);
    expect(ICONOS_MENU.progreso).toBe(MEDALLON_CABECERA.progreso);
    expect(ICONOS_MENU.configuracion).toBe(MEDALLON_CABECERA.configuracion);
    for (const ruta of Object.values(ICONOS_MENU)) {
      const contenido = bytes(ruta);
      expect(contenido.slice(0, 4), ruta).toBe("RIFF");
      expect(contenido.slice(8, 12), ruta).toBe("WEBP");
    }
    const nuevosEnMenu = Object.values(ICONOS_MENU).filter((ruta) => ruta.startsWith("/art/jade-vi/menu/"));
    expect(nuevosEnMenu).toHaveLength(6);
    expect(new Set(Object.values(ICONOS_MENU)).size).toBe(10);
  });

  it("resuelve los dieciséis estados de las ocho condecoraciones reales", () => {
    expect(IDS_LOGROS).toEqual(LOGROS.map((logro) => logro.id));
    for (const logro of IDS_LOGROS) {
      const activa = imagenCondecoracion(logro, true);
      const bloqueada = imagenCondecoracion(logro, false);
      expect(activa).toBe(`/art/jade-vi/condecoraciones/${logro}.webp`);
      expect(bloqueada).toBe(`/art/jade-vi/condecoraciones/${logro}-bloqueada.webp`);
      expect(bytes(activa)).not.toBe(bytes(bloqueada));
    }
  });
});

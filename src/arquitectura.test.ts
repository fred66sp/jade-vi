/**
 * Guarda de arquitectura: el motor, la IA, el dominio, la persistencia, la
 * progresión y la Academia son capas puras. No importan Vue, componentes ni la
 * interfaz, y solo el adaptador de la interfaz toca el almacenamiento del
 * navegador.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function sinPruebas(modulos: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(modulos).filter(([ruta]) => !ruta.endsWith(".test.ts")));
}

const capasConPruebas = import.meta.glob(
  [
    "./motor/**/*.ts",
    "./ia/**/*.ts",
    "./dominio/**/*.ts",
    "./persistencia/**/*.ts",
    "./progresion/**/*.ts",
    "./academia/**/*.ts",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const capas = sinPruebas(capasConPruebas);

const interfaz = sinPruebas(
  import.meta.glob(["./interfaz/*.ts", "./interfaz/*.vue"], {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>,
);

const motorJade = Object.fromEntries(Object.entries(capas).filter(([ruta]) => ruta.startsWith("./motor/")));

const capasDeJuego = Object.fromEntries(
  Object.entries(capas).filter(
    ([ruta]) => ruta.startsWith("./motor/") || ruta.startsWith("./ia/") || ruta.startsWith("./dominio/"),
  ),
);

const cuatroCapasNuevas = Object.fromEntries(
  Object.entries(capasConPruebas).filter(
    ([ruta]) =>
      ruta.startsWith("./dominio/") ||
      ruta.startsWith("./persistencia/") ||
      ruta.startsWith("./progresion/") ||
      ruta.startsWith("./academia/"),
  ),
);

function rutasImportadas(fuente: string): string[] {
  return [...fuente.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map(
    (coincidencia) => coincidencia[1] ?? "",
  );
}

describe("arquitectura", () => {
  it("hay capas que revisar", () => {
    expect(Object.keys(capas).length).toBeGreaterThan(16);
  });

  it("motor, IA y dominio nuevos no importan Vue, interfaz ni persistencia", () => {
    for (const [ruta, fuente] of Object.entries(capasDeJuego)) {
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).not.toBe("vue");
        expect(importada, ruta).not.toContain("interfaz");
        expect(importada, ruta).not.toContain("persistencia");
        expect(importada, ruta).not.toContain(".vue");
        expect(importada, ruta).not.toContain("heredado");
      }
      expect(fuente, ruta).not.toContain("localStorage");
      expect(fuente, ruta).not.toContain("document.");
    }
  });

  it("persistencia, progresión y Academia nuevos son puros y no usan heredados", () => {
    for (const [ruta, fuente] of Object.entries(capas)) {
      if (
        !ruta.startsWith("./persistencia/") &&
        !ruta.startsWith("./progresion/") &&
        !ruta.startsWith("./academia/")
      ) {
        continue;
      }
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).not.toBe("vue");
        expect(importada, ruta).not.toContain("interfaz");
        expect(importada, ruta).not.toContain(".vue");
        expect(importada, ruta).not.toContain("heredado");
      }
      expect(fuente, ruta).not.toContain("localStorage");
      expect(fuente, ruta).not.toContain("document.");
    }
  });

  it("la Academia nueva solo consume el motor y módulos propios", () => {
    for (const [ruta, fuente] of Object.entries(capas)) {
      if (!ruta.startsWith("./academia/")) continue;
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).toMatch(/^(?:\.\/|\.\.\/motor\/)/);
      }
    }
  });

  it("solo el adaptador de la interfaz toca localStorage", () => {
    for (const [ruta, fuente] of Object.entries(interfaz)) {
      if (ruta.endsWith("almacen-local.ts")) continue;
      expect(fuente, ruta).not.toContain("localStorage");
    }
  });

  it("el motor nuevo de Jade VI solo importa módulos relativos del propio motor", () => {
    expect(Object.keys(motorJade).length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(motorJade).some((ruta) => ruta.endsWith("/catalogo.ts"))).toBe(true);
    for (const [ruta, fuente] of Object.entries(motorJade)) {
      expect(fuente, ruta).not.toMatch(/\brequire\s*\(/);
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).toMatch(/^\.\/[a-z-]+\.ts$/);
        expect(importada, ruta).not.toContain("heredado");
      }
    }
  });

  it("el motor nuevo no usa APIs de navegador, reloj, red ni azar global", () => {
    const prohibidos: readonly (readonly [string, RegExp])[] = [
      ["localStorage", /\blocalStorage\b/],
      ["document", /\bdocument\b/],
      ["window", /\bwindow\b/],
      ["Worker", /\bWorker\b/],
      ["fetch", /\bfetch\b/],
      ["Math.random", /\bMath\.random\b/],
      ["Date", /\bDate\b/],
      ["setTimeout", /\bsetTimeout\b/],
      ["setInterval", /\bsetInterval\b/],
      ["XMLHttpRequest", /\bXMLHttpRequest\b/],
      ["WebSocket", /\bWebSocket\b/],
      ["DOM", /\bDOM\b/],
      ["SVG", /\bsvg\b/i],
    ];
    for (const [ruta, fuente] of Object.entries(motorJade)) {
      for (const [nombre, patron] of prohibidos) {
        expect(fuente, `${ruta} usa ${nombre}`).not.toMatch(patron);
      }
    }
  });

  it("las variantes solo aparecen como datos en el catálogo, sin motores paralelos", () => {
    const literalesVariantes =
      /(imperial|caballeria|los-alamos|RNBQKR|RNBQKN|RNQKNR|Imperial|Caballería|Los Álamos)/;
    const posicionesIniciales = /rnbqkr\/pppppp|rnbqkn\/pppppp|rnqknr\/pppppp/i;
    for (const [ruta, fuente] of Object.entries(motorJade)) {
      expect(ruta, ruta).not.toMatch(/(imperial|caballeria|los-alamos)/);
      if (ruta.endsWith("/catalogo.ts")) continue;
      expect(fuente, ruta).not.toMatch(literalesVariantes);
      expect(fuente, ruta).not.toMatch(posicionesIniciales);
      expect(fuente, ruta).not.toMatch(/switch\s*\(\s*(?:estado\.)?variante\b/);
    }
  });

  it("las capas nuevas de dominio, persistencia, progresión y Academia no conservan conceptos de Connect IV", () => {
    const conceptos =
      /\b(?:columnas?|gravedad|fichas?(?:\s+circulares)?|conectar\s+cuatro|conecta\s+cuatro)\b/i;
    // En las lecciones de ajedrez «columna» y «fila» son términos del tablero 6×6,
    // no la columna de descenso de Connect IV; gravedad y fichas siguen vetadas.
    const conceptosAcademia =
      /\b(?:gravedad|fichas?(?:\s+circulares)?|conectar\s+cuatro|conecta\s+cuatro)\b/i;
    expect(Object.keys(cuatroCapasNuevas).length).toBeGreaterThan(8);
    for (const [ruta, fuente] of Object.entries(cuatroCapasNuevas)) {
      const esAcademia = ruta.startsWith("./academia/");
      expect(fuente, ruta).not.toMatch(esAcademia ? conceptosAcademia : conceptos);
    }
  });

  it("la persistencia nueva usa claves jade-vi. y no claves de Connect IV", () => {
    const registro = capas["./persistencia/registro.ts"];
    expect(registro).toBeTruthy();
    expect(registro).toContain("jade-vi.instantanea");
    expect(registro).toContain("jade-vi.preferencias");
    expect(registro).toContain("jade-vi.historial");
    expect(registro).toContain("jade-vi.logros");
    expect(registro).not.toContain("connect4.");
  });

  it("no conserva restos heredados de CONNECT IV", () => {
    expect(Object.keys(import.meta.glob("./**/heredado/**/*", { eager: true }))).toEqual([]);
    const rutasRetiradas = [
      "public/art/cartela.webp",
      "public/art/parlor-original.webp",
      "public/art/sky-original.webp",
      "docs/connect-iv-v3/README.md",
      "docs/prototype-old-style/index.html",
      "docs/art-exploration/inventario.md",
      "docs/informe-final.md",
      "HANDOFF.md",
    ];
    for (const ruta of rutasRetiradas) {
      expect(() => readFileSync(ruta, "utf8"), ruta).toThrow();
    }
  });
});

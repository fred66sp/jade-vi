/**
 * Guarda de arquitectura: el motor, la IA y el dominio son capas puras. No
 * importan Vue, componentes, la interfaz, la persistencia ni tocan el
 * almacenamiento del navegador. La frontera con el navegador vive en
 * src/interfaz.
 */
import { describe, expect, it } from "vitest";

function sinPruebas(modulos: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(modulos).filter(([ruta]) => !ruta.endsWith(".test.ts")));
}

const capas = sinPruebas(
  import.meta.glob(["./motor/**/*.ts", "./ia/**/*.ts", "./dominio/**/*.ts"], {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>,
);

const interfaz = sinPruebas(
  import.meta.glob("./interfaz/*.ts", {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>,
);

const motorJade = Object.fromEntries(
  Object.entries(capas).filter(([ruta]) => ruta.startsWith("./motor/") && !ruta.includes("/heredado/")),
);

function rutasImportadas(fuente: string): string[] {
  return [...fuente.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map(
    (coincidencia) => coincidencia[1] ?? "",
  );
}

describe("arquitectura", () => {
  it("hay capas que revisar", () => {
    expect(Object.keys(capas).length).toBeGreaterThan(8);
  });

  it("motor, IA y dominio no importan Vue, interfaz ni persistencia", () => {
    for (const [ruta, fuente] of Object.entries(capas)) {
      for (const importada of rutasImportadas(fuente)) {
        expect(importada, ruta).not.toBe("vue");
        expect(importada, ruta).not.toContain("interfaz");
        expect(importada, ruta).not.toContain("persistencia");
        expect(importada, ruta).not.toContain(".vue");
      }
      expect(fuente, ruta).not.toContain("localStorage");
      expect(fuente, ruta).not.toContain("document.");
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
});

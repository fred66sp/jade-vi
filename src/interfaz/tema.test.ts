/**
 * Sistema de diseño de Jade VI: el modo claro forzado y el de la media query
 * no divergen, los tokens equivalentes de ambos temas, movimiento reducido y
 * ausencia de tokens heredados de CONNECT IV.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/interfaz/tema.css", "utf8");

function bloque(desde: string): string {
  const inicio = css.indexOf(desde);
  if (inicio < 0) return "";
  const abre = css.indexOf("{", inicio);
  let nivel = 0;
  for (let indice = abre; indice < css.length; indice += 1) {
    const caracter = css[indice];
    if (caracter === "{") nivel += 1;
    else if (caracter === "}") {
      nivel -= 1;
      if (nivel === 0) return css.slice(abre + 1, indice);
    }
  }
  return "";
}

function declaraciones(texto: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const coincidencia of texto.matchAll(/(--jv-[\w-]+)\s*:\s*([^;]+);/g)) {
    const clave = coincidencia[1];
    const valor = coincidencia[2];
    if (clave && valor) mapa.set(clave, valor.trim().replace(/\s+/g, " "));
  }
  return mapa;
}

describe("tema", () => {
  it("el bloque claro de la media query coincide con el forzado por atributo", () => {
    const porMedia = declaraciones(bloque(':root:not([data-theme="dark"])'));
    const porAtributo = declaraciones(bloque('[data-theme="light"]'));
    expect(porMedia.size).toBeGreaterThan(35);
    expect([...porMedia.keys()].sort()).toEqual([...porAtributo.keys()].sort());
    for (const [clave, valor] of porMedia) expect(porAtributo.get(clave), clave).toBe(valor);
  });

  it("define los dos temas equivalentes de Jade VI", () => {
    const oscuro = declaraciones(bloque(":root {"));
    expect(oscuro.get("--jv-bg")).toBe("#141110");
    expect(oscuro.get("--jv-text")).toBe("#f2e8d5");
    expect(oscuro.get("--jv-accent-jade")).toBe("#7fc7b6");
    expect(oscuro.get("--jv-accent-cinnabar")).toBe("#e07a63");
    expect(oscuro.get("--jv-gold")).toBe("#d6b26a");
    expect(oscuro.get("--jv-lacquer")).toBe("#0f0d0c");

    const claro = declaraciones(bloque('[data-theme="light"]'));
    expect(claro.get("--jv-bg")).toBe("#f2e8d5");
    expect(claro.get("--jv-text")).toBe("#2a211b");
    expect(claro.get("--jv-accent-jade")).toBe("#2f6f63");
    expect(claro.get("--jv-accent-cinnabar")).toBe("#a83a2a");
    expect(claro.get("--jv-gold")).toBe("#7a5518");
    expect(claro.get("--jv-lacquer")).toBe("#1c1816");
  });

  it("no conserva tokens ni conceptos de CONNECT IV", () => {
    expect(css).not.toContain("--c4-");
    expect(css).not.toMatch(/CONNECT IV|gabinete de aceite|victoriano/i);
  });

  it("declara la tipografía mono local y las superficies de papel y laca", () => {
    expect(css).toContain('url("/fonts/inconsolata-var.woff2")');
    expect(css).toContain("--jv-font-mono:");
    expect(css).toContain("--jv-grano:");
    expect(css).toContain("--jv-shadow:");
    expect(css).toContain("--jv-board-light:");
    expect(css).toContain("--jv-piece-white:");
    expect(css).toContain("--jv-piece-black:");
  });

  it("con movimiento reducido las duraciones colapsan", () => {
    const reducido = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    for (const token of ["--jv-dur-micro", "--jv-dur-pieza", "--jv-dur-panel", "--jv-dur-celebracion"]) {
      expect(reducido).toContain(`${token}: 0.01ms`);
    }
  });

  it("la transición de tema colapsa con movimiento reducido", () => {
    expect(declaraciones(bloque(":root {")).get("--jv-dur-tema")).toBe("250ms");
    const reducido = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducido).toContain("--jv-dur-tema: 0.01ms");
    expect(css).toContain("::view-transition-old(root)");
    expect(css).toContain("::view-transition-new(root)");
  });
});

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

const NUEVOS_TOKENS = [
  "--jv-jade-panel-1",
  "--jv-jade-panel-2",
  "--jv-jade-panel-3",
  "--jv-jade-panel-text",
  "--jv-jade-panel-text-soft",
  "--jv-jade-panel-gold",
  "--jv-paper-1",
  "--jv-paper-2",
  "--jv-wood",
  "--jv-wood-deep",
  "--jv-gold-bright",
  "--jv-gold-deep",
  "--jv-escena-duelo",
  "--jv-escena-portada",
  "--jv-escena-biblioteca",
  "--jv-escena-honores",
  "--jv-textura-pergamino",
  "--jv-textura-jade",
  "--jv-textura-madera",
  "--jv-textura-celosia",
  "--jv-textura-ondas",
  "--jv-textura-bambu",
  "--jv-textura-cinabrio",
  "--jv-textura-oro",
  "--jv-textura-casilla-jade",
  "--jv-textura-casilla-marfil",
  "--jv-textura-panel-jade",
  "--jv-textura-panel-cinabrio",
  "--jv-barra-turno-jade",
  "--jv-barra-turno-cinabrio",
  "--jv-boton-jade",
  "--jv-boton-marfil",
  "--jv-boton-oscuro",
  "--jv-boton-cinabrio",
  "--jv-cielo-filtro",
  "--jv-hero-velo-lateral",
  "--jv-hero-velo-inferior",
  "--jv-boton-laca-borde",
  "--jv-boton-laca-borde-hover",
  "--jv-boton-laca-fondo",
  "--jv-boton-laca-fondo-hover",
  "--jv-boton-laca-texto",
  "--jv-boton-laca-texto-sombra",
  "--jv-boton-laca-filete",
  "--jv-boton-laca-rombo",
  "--jv-boton-laca-sombra",
  "--jv-boton-laca-sombra-hover",
  "--jv-boton-laca-sombra-activo",
  "--jv-ficha-contenido-1",
  "--jv-ficha-contenido-2",
  "--jv-title-gradient",
  "--jv-title-gradient-inverse",
  "--jv-scroll-track",
  "--jv-scroll-thumb",
  "--jv-scroll-thumb-hover",
  "--jv-pie-fondo-1",
  "--jv-pie-fondo-2",
  "--jv-pie-fondo-3",
];

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16) / 255);
  const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (lineal[0] ?? 0) + 0.7152 * (lineal[1] ?? 0) + 0.0722 * (lineal[2] ?? 0);
}

function color(tema: Map<string, string>, clave: string): string {
  const valor = tema.get(clave);
  expect(valor, clave).toBeTruthy();
  return valor ?? "";
}

function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("tema", () => {
  it("el bloque claro de la media query coincide con el forzado por atributo", () => {
    const porMedia = declaraciones(bloque(':root:not([data-theme="dark"])'));
    const porAtributo = declaraciones(bloque('[data-theme="light"]'));
    expect(porMedia.size).toBeGreaterThan(45);
    expect([...porMedia.keys()].sort()).toEqual([...porAtributo.keys()].sort());
    for (const [clave, valor] of porMedia) expect(porAtributo.get(clave), clave).toBe(valor);
    for (const token of NUEVOS_TOKENS) {
      expect(porMedia.get(token), token).toBeTruthy();
      expect(porAtributo.get(token), token).toBe(porMedia.get(token));
    }
  });

  it("define los dos temas equivalentes de Jade VI", () => {
    const oscuro = declaraciones(bloque(":root {"));
    expect(oscuro.get("--jv-bg")).toBe("#101816");
    expect(oscuro.get("--jv-text")).toBe("#f2e8d5");
    expect(oscuro.get("--jv-accent-jade")).toBe("#7fc7b6");
    expect(oscuro.get("--jv-accent-cinnabar")).toBe("#e07a63");
    expect(oscuro.get("--jv-gold")).toBe("#d6b26a");
    expect(oscuro.get("--jv-lacquer")).toBe("#0b1110");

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

  it("declara las fuentes locales y la jerarquía tipográfica", () => {
    const caras = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1] ?? "");
    for (const familia of ["Niramit", "KoHo"]) {
      for (const peso of [400, 500, 600, 700]) {
        const cara = caras.find(
          (texto) => texto.includes(`font-family: "${familia}"`) && texto.includes(`font-weight: ${peso};`),
        );
        expect(cara, `${familia} ${peso}`).toBeTruthy();
        expect(cara).toContain("font-style: normal");
        expect(cara).toContain("font-display: swap");
        expect(cara).toContain(`url("/fonts/${familia.toLowerCase()}-${peso}.woff2") format("woff2")`);
      }
    }
    const takashi = caras.filter((texto) => texto.includes('font-family: "Takashi Japan"'));
    expect(takashi).toHaveLength(2);
    for (const peso of [400, 700]) {
      const cara = takashi.find((texto) => texto.includes(`font-weight: ${peso};`));
      expect(cara, `Takashi Japan ${peso}`).toBeTruthy();
      expect(cara).toContain("font-style: normal");
      expect(cara).toContain("font-display: swap");
      expect(cara).toContain('url("/fonts/takashi-japan-400.ttf") format("truetype")');
    }
    expect(css).not.toMatch(/Alegreya|Cinzel|Inconsolata/i);
    expect(css).not.toContain("/fonts/alegreya-latin.woff2");
    expect(css).not.toContain("/fonts/cinzel-latin.woff2");
    expect(css).not.toContain("/fonts/inconsolata-var.woff2");

    const oscuro = declaraciones(bloque(":root {"));
    expect(oscuro.get("--jv-cinnabar-panel-1")).toBe("#742821");
    expect(oscuro.get("--jv-cinnabar-panel-2")).toBe("#521814");
    expect(oscuro.get("--jv-cinnabar-panel-3")).toBe("#320c0a");
    expect(oscuro.get("--jv-cinnabar-panel-3-duelo")).toBe("#2a0907");
    expect(oscuro.get("--jv-cinnabar-panel-text")).toBe("#fbf0dd");
    expect(oscuro.get("--jv-cinnabar-panel-text-soft")).toBe("#f0d9be");
    expect(oscuro.get("--jv-cinnabar-panel-gold")).toBe("#f3d89a");
    expect(oscuro.get("--jv-hero-fondo")).toBe("#0d241f");
    expect(oscuro.get("--jv-hero-texto")).toBe("#f5f0e2");
    expect(oscuro.get("--jv-oro-claro")).toBe("#f0d48e");
    expect(oscuro.get("--jv-oro-brillo")).toBe("#f7dfa6");
    expect(oscuro.get("--jv-oro-panel")).toBe("#f3d89a");
    expect(oscuro.get("--jv-rgb-negro")).toBe("0 0 0");
    expect(oscuro.get("--jv-rgb-oro")).toBe("240 212 142");
    expect(oscuro.get("--jv-font")).toContain('"Niramit"');
    expect(oscuro.get("--jv-font-title")).toContain('"KoHo"');
    expect(oscuro.get("--jv-font-display")).toContain('"Takashi Japan"');
    expect(oscuro.get("--jv-font-display")).toContain('"KoHo"');
    expect(oscuro.get("--jv-font-mono")).toContain('"KoHo"');
    expect(oscuro.get("--jv-leading-display")).toBe("1.85");
    expect(oscuro.get("--jv-font")).not.toContain("Inconsolata");
    expect(css).toContain("h1,\nh2,\nh3");
    expect(css).toContain("font-family: var(--jv-font-display)");
    expect(css).toContain("line-height: var(--jv-leading-display)");
  });

  it("declara los tokens de materiales, escena y filtro en ambos temas", () => {
    const oscuro = declaraciones(bloque(":root {"));
    const claro = declaraciones(bloque('[data-theme="light"]'));
    for (const token of NUEVOS_TOKENS) {
      expect(oscuro.get(token), `oscuro ${token}`).toBeTruthy();
      expect(claro.get(token), `claro ${token}`).toBeTruthy();
    }
    expect(oscuro.get("--jv-escena-duelo")).toBe('url("/art/jade-vi/escenas/camara-estrategia-noche.webp")');
    expect(claro.get("--jv-escena-duelo")).toBe('url("/art/jade-vi/escenas/camara-estrategia-dia.webp")');
    expect(oscuro.get("--jv-escena-portada")).toBe('url("/art/jade-vi/escenas/portada-v3-noche.webp")');
    expect(claro.get("--jv-escena-portada")).toBe('url("/art/jade-vi/escenas/portada-v3-dia.webp")');
    expect(oscuro.get("--jv-escena-biblioteca")).toBe(
      'url("/art/jade-vi/escenas/biblioteca-imperial-noche.webp")',
    );
    expect(claro.get("--jv-escena-biblioteca")).toBe(
      'url("/art/jade-vi/escenas/biblioteca-imperial-dia.webp")',
    );
    expect(oscuro.get("--jv-escena-honores")).toBe('url("/art/jade-vi/escenas/sala-honores-noche.webp")');
    expect(claro.get("--jv-escena-honores")).toBe('url("/art/jade-vi/escenas/sala-honores-dia.webp")');
    expect(oscuro.get("--jv-textura-jade")).toBe('url("/art/jade-vi/texturas/jade.webp")');
    expect(oscuro.get("--jv-cielo-filtro")).toContain("brightness(0.68)");
    expect(claro.get("--jv-cielo-filtro")).toBe("saturate(0.96) brightness(0.98)");
  });

  it("mantiene contraste AA en texto, superficies y paneles jade de ambos temas", () => {
    for (const tema of [declaraciones(bloque(":root {")), declaraciones(bloque('[data-theme="light"]'))]) {
      expect(contraste(color(tema, "--jv-text"), color(tema, "--jv-bg"))).toBeGreaterThanOrEqual(4.5);
      expect(contraste(color(tema, "--jv-text-soft"), color(tema, "--jv-surface"))).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(
        contraste(color(tema, "--jv-accent-jade-ink"), color(tema, "--jv-accent-jade")),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contraste(color(tema, "--jv-jade-panel-text"), color(tema, "--jv-jade-panel-1")),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contraste(color(tema, "--jv-jade-panel-text-soft"), color(tema, "--jv-jade-panel-1")),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contraste(color(tema, "--jv-jade-panel-gold"), color(tema, "--jv-jade-panel-1")),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("mantiene contraste AA de resultados sobre las superficies de ambos temas", () => {
    const oscuro = declaraciones(bloque(":root {"));
    const claro = declaraciones(bloque('[data-theme="light"]'));
    expect(oscuro.get("--jv-victory")).toBe("#7fc7b6");
    expect(oscuro.get("--jv-defeat")).toBe("#e07a63");
    expect(oscuro.get("--jv-draw")).toBe("#d6b26a");
    expect(claro.get("--jv-victory")).toBe("#2f6f63");
    expect(claro.get("--jv-defeat")).toBe("#a83a2a");
    expect(claro.get("--jv-draw")).toBe("#7a5518");
    for (const tema of [oscuro, claro]) {
      for (const resultado of ["--jv-victory", "--jv-defeat", "--jv-draw"]) {
        for (const superficie of ["--jv-surface", "--jv-surface-2"]) {
          expect(
            contraste(color(tema, resultado), color(tema, superficie)),
            `${resultado} sobre ${superficie}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("centraliza la familia de botones imperiales en las cuatro texturas del duelo", () => {
    for (const token of [
      "--jv-boton-jade",
      "--jv-boton-oscuro",
      "--jv-boton-marfil",
      "--jv-boton-cinabrio",
    ]) {
      expect(css).toContain(`--boton-textura: var(${token})`);
    }
    expect(css).toContain("border-image-slice: 20 fill");
    expect(css).toContain("border-image-width: 12px");
    expect(css).toContain("border-image-repeat: stretch");
    expect(css).toContain(".boton.primario");
    expect(css).toContain(".boton.destructivo");
    expect(css).toContain(".boton:disabled");
    expect(css).toContain(".boton:focus-visible");
  });

  it("mantiene el panel sin capa de textura", () => {
    const panel = bloque(".panel {");
    expect(panel).toContain("var(--jv-ficha-contenido-1)");
    expect(panel).toContain("var(--jv-ficha-contenido-2)");
    expect(bloque('[data-theme="light"]')).toContain("--jv-ficha-contenido-1: #e9dcc4");
    expect(panel).not.toContain("--jv-textura-panel");
    expect(panel).not.toContain("background-blend-mode");
  });

  it("diferencia el velo lateral y localiza el fundido inferior del hero en tema claro", () => {
    const claro = declaraciones(bloque('[data-theme="light"]'));
    expect(claro.get("--jv-hero-velo-lateral")).toContain("rgba(47, 29, 15, 0.92)");
    expect(claro.get("--jv-hero-velo-lateral")).not.toContain("rgba(8, 26, 22, 0.95)");
    expect(claro.get("--jv-hero-velo-inferior")).toContain("transparent 62%");
    const oscuro = declaraciones(bloque(":root {"));
    expect(oscuro.get("--jv-hero-velo-lateral")).toContain("rgba(8, 26, 22, 0.95)");
    expect(oscuro.get("--jv-hero-velo-inferior")).toContain("rgba(8, 26, 22, 0.12) 0%");
  });

  it("personaliza las barras de desplazamiento con los tokens del tema", () => {
    expect(css).toContain("scrollbar-color: var(--jv-scroll-thumb) var(--jv-scroll-track)");
    expect(css).toContain("scrollbar-width: thin");
    expect(css).toContain("::-webkit-scrollbar-thumb");
    expect(css).toContain("::-webkit-scrollbar-track");
    expect(css).toContain("::-webkit-scrollbar-corner");
    for (const tema of [declaraciones(bloque(":root {")), declaraciones(bloque('[data-theme="light"]'))]) {
      expect(
        contraste(color(tema, "--jv-scroll-thumb"), color(tema, "--jv-scroll-track")),
      ).toBeGreaterThanOrEqual(3);
      expect(
        contraste(color(tema, "--jv-scroll-thumb-hover"), color(tema, "--jv-scroll-track")),
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it("declara la tipografía mono local y las superficies de papel y laca", () => {
    expect(css).toContain('url("/fonts/koho-400.woff2")');
    expect(css).toContain('url("/fonts/koho-700.woff2")');
    expect(css).toContain("--jv-font-mono:");
    expect(css).toContain("--jv-grano:");
    expect(css).toContain("--jv-shadow:");
    expect(css).toContain("--jv-board-light:");
    expect(css).toContain("--jv-piece-white:");
    expect(css).toContain("--jv-piece-black:");
  });

  it("con movimiento reducido colapsan las duraciones de movimiento y se conserva el feedback de estado", () => {
    const reducido = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    for (const token of ["--jv-dur-pieza", "--jv-dur-celebracion"]) {
      expect(reducido).toContain(`${token}: 0.01ms`);
    }
    for (const token of ["--jv-dur-micro", "--jv-dur-panel"]) {
      expect(reducido).not.toContain(`${token}: 0.01ms`);
    }
    expect(reducido).not.toContain("transition-duration: 0.01ms");
  });

  it("la transición de tema colapsa con movimiento reducido", () => {
    expect(declaraciones(bloque(":root {")).get("--jv-dur-tema")).toBe("250ms");
    const reducido = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducido).toContain("--jv-dur-tema: 0.01ms");
    expect(css).not.toContain("::view-transition-old(root)");
    expect(css).not.toContain("::view-transition-new(root)");
  });
});

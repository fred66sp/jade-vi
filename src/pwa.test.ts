/**
 * PWA de Jade VI: manifiesto, service worker cache-first sin recursos externos,
 * índice con identidad Jade VI y arte original precargado.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Manifest {
  readonly name: string;
  readonly short_name: string;
  readonly start_url: string;
  readonly display: string;
  readonly background_color: string;
  readonly theme_color: string;
  readonly icons: ReadonlyArray<{ readonly src: string; readonly type: string; readonly sizes: string }>;
}

const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as Manifest;
const serviceWorker = readFileSync("public/sw.js", "utf8");
const indice = readFileSync("index.html", "utf8");

describe("manifiesto de la aplicación", () => {
  it("declara la identidad Jade VI, arranque, colores e icono propio", () => {
    expect(manifest.name).toBe("Jade VI — Ajedrez 6×6");
    expect(manifest.short_name).toBe("Jade VI");
    expect(indice).toContain(`<title>${manifest.name}</title>`);
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#141110");
    expect(manifest.theme_color).toBe("#141110");
    expect(manifest.icons).toEqual([
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ]);
  });

  it("el índice enlaza el manifiesto, declara los colores de tema y no conserva CONNECT IV", () => {
    expect(indice).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    expect(indice).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg">');
    expect(indice).toContain(
      '<meta name="theme-color" content="#f2e8d5" media="(prefers-color-scheme: light)">',
    );
    expect(indice).toContain(`<meta name="theme-color" content="${manifest.theme_color}">`);
    expect(indice).toContain('application-name" content="Jade VI"');
    for (const fuente of [
      indice,
      serviceWorker,
      JSON.stringify(manifest),
      readFileSync("public/favicon.svg", "utf8"),
    ]) {
      expect(fuente).not.toMatch(/connect\s*iv|conecta\s*4|connect4|connect-iv|gabinete victoriano/i);
    }
  });
});

describe("service worker", () => {
  it("precarga el shell, los assets construidos (incluidos chunks JS y worker) y aplica cache-first", () => {
    expect(serviceWorker).toContain('addEventListener("install"');
    expect(serviceWorker).toContain('"/index.html"');
    expect(serviceWorker).toContain("html.match");
    expect(serviceWorker).toContain("assets.add");
    expect(serviceWorker).toContain("pendientes");
    expect(serviceWorker).toContain("cache.add(url)");
    expect(serviceWorker).toContain("cache.match(request, { ignoreVary: true })");
    expect(serviceWorker).toContain("cache.put(request");
    expect(serviceWorker).toContain("skipWaiting");
    expect(serviceWorker).toContain("clients.claim");
  });

  it("responde sin red a las navegaciones con el índice cacheado", () => {
    expect(serviceWorker).toMatch(/request\.mode === "navigate"/);
    expect(serviceWorker).toContain('cache.put("/index.html"');
    expect(serviceWorker).toContain('cache.match("/index.html", { ignoreVary: true })');
  });

  it("busca en la caché ignorando Vary para que el offline no quede en blanco", () => {
    const busquedas = serviceWorker.split("\n").filter((linea) => linea.includes("cache.match("));
    expect(busquedas).toHaveLength(2);
    for (const linea of busquedas) expect(linea).toContain("ignoreVary: true");
  });

  it("no depende de servicios externos", () => {
    expect(serviceWorker).not.toMatch(/https?:\/\//);
  });

  it("precarga el marcador y los recursos originales de Jade VI sin el arte heredado", () => {
    expect(serviceWorker).toContain('const CACHE = "jade-vi-v3"');
    for (const familia of ["niramit", "koho"]) {
      for (const peso of [400, 500, 600, 700]) {
        expect(serviceWorker).toContain(`"/fonts/${familia}-${peso}.woff2"`);
      }
    }
    expect(serviceWorker).not.toMatch(/alegreya|cinzel|inconsolata/i);
    expect(serviceWorker).toContain('"/art/jade-vi/emblema.webp"');
    const svgNuevos = [
      "cabeceras/palacio-imperial.svg",
      "cabeceras/montanas-de-jade.svg",
      "cabeceras/jardines-imperiales.svg",
      "cabeceras/gran-muralla.svg",
      "cabeceras/reino-atardecer.svg",
      "escenas/camara-estrategia-dia.svg",
      "escenas/camara-estrategia-noche.svg",
      "escenas/palacio-dia.svg",
      "escenas/palacio-noche.svg",
      "escenas/biblioteca-imperial-dia.svg",
      "escenas/biblioteca-imperial-noche.svg",
      "ornamentos/separador-nubes.svg",
      "ornamentos/sello-cinabrio.svg",
      "ornamentos/marco-laca.svg",
    ];
    for (const recurso of svgNuevos) {
      expect(serviceWorker).toContain(`"/art/jade-vi/${recurso}"`);
      expect(readFileSync(`public/art/jade-vi/${recurso}`, "utf8")).toContain("<svg");
    }

    const webp = [
      "sky",
      "cartela",
      "footer",
      ...[0, 1, 2, 3, 4].map((i) => `personaje-${i}`),
      ...[0, 1, 2, 3, 4].map((i) => `rival-${i}`),
      "academia-tablero-y-piezas",
      "academia-desarrollo-y-centro",
      "academia-jaque-y-jaque-mate",
      "academia-promocion-y-finales",
      "medalla-primera-victoria",
      "medalla-racha-tres",
      "medalla-victoria-facil",
      "medalla-victoria-dificil",
      "medalla-victoria-experto",
      "medalla-victoria-sin-ayudas",
      "medalla-diez-partidas",
      "medalla-serie-ganada",
    ];
    for (const nombre of webp) {
      const ruta = `/art/jade-vi/${nombre}.webp`;
      expect(serviceWorker).toContain(`"${ruta}"`);
      const bytes = readFileSync(`public${ruta}`, "utf8");
      expect(bytes.slice(0, 4)).toBe("RIFF");
      expect(bytes.slice(8, 12)).toBe("WEBP");
      expect(bytes.length).toBeLessThan(900_000);
    }
    for (const ornamento of ["separador", "esquina", "filigrana", "celosia"]) {
      expect(serviceWorker).toContain(`"/art/jade-vi/${ornamento}.svg"`);
      expect(readFileSync(`public/art/jade-vi/${ornamento}.svg`, "utf8")).toContain("<svg");
    }
    expect(serviceWorker).not.toContain("/art/sky-original");
    expect(serviceWorker).not.toContain("/art/study-");
    expect(serviceWorker).not.toContain("/art/parlor-");
    expect(serviceWorker).not.toContain("/art/medalla-");
  });

  it("el índice precarga solo las fuentes nuevas Niramit y KoHo", () => {
    expect(indice).toContain(
      '<link rel="preload" href="/fonts/niramit-400.woff2" as="font" type="font/woff2" crossorigin>',
    );
    expect(indice).toContain(
      '<link rel="preload" href="/fonts/koho-700.woff2" as="font" type="font/woff2" crossorigin>',
    );
    expect(indice).not.toMatch(/alegreya|cinzel|inconsolata/i);
  });
});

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

  it("precarga el marcador y los recursos v6 de Jade VI sin arte obsoleto", () => {
    expect(serviceWorker).toContain('const CACHE = "jade-vi-v6"');
    for (const familia of ["niramit", "koho"]) {
      for (const peso of [400, 500, 600, 700]) {
        expect(serviceWorker).toContain(`"/fonts/${familia}-${peso}.woff2"`);
      }
    }
    expect(serviceWorker).not.toMatch(/alegreya|cinzel|inconsolata/i);
    expect(serviceWorker).toContain('"/fonts/takashi-japan-400.ttf"');
    const licenciaTakashi = readFileSync("public/fonts/TakashiJapan-LICENSE.txt", "utf8");
    expect(licenciaTakashi).toContain("Freeware, Non-Commercial");
    expect(licenciaTakashi).toContain("https://www.fontspace.com/takashi-japan-font-f163898");
    expect(serviceWorker).toContain('"/art/jade-vi/emblema.webp"');
    for (const nuevo of [
      "escenas/portada-v3-dia",
      "escenas/portada-v3-noche",
      "accesos/jugar",
      "accesos/academia",
      "accesos/progreso",
      "pie/izquierda",
      "pie/derecha",
    ]) {
      expect(serviceWorker, nuevo).toContain(`"/art/jade-vi/${nuevo}.webp"`);
    }

    for (const ornamento of ["esquina", "filigrana", "celosia"]) {
      expect(serviceWorker).toContain(`"/art/jade-vi/${ornamento}.svg"`);
      expect(readFileSync(`public/art/jade-vi/${ornamento}.svg`, "utf8")).toContain("<svg");
    }

    const webp = [
      "cabeceras/palacio",
      "cabeceras/palacio-nocturno",
      "cabeceras/jardin-amanecer",
      "cabeceras/jardin-ocaso",
      "cabeceras/montanas",
      "escenas/camara-estrategia-dia",
      "escenas/camara-estrategia-noche",
      "escenas/portada-v3-dia",
      "escenas/portada-v3-noche",
      "accesos/jugar",
      "accesos/academia",
      "accesos/progreso",
      "pie/izquierda",
      "pie/derecha",
      "escenas/biblioteca-imperial-dia",
      "escenas/biblioteca-imperial-noche",
      "escenas/sala-honores-dia",
      "escenas/sala-honores-noche",
      ...["rey", "dama", "torre", "alfil", "caballo", "peon"].flatMap((pieza) => [
        `piezas/blancas-${pieza}`,
        `piezas/negras-${pieza}`,
      ]),
      ...[
        "estratega",
        "ingeniera",
        "profesor",
        "aristocrata",
        "capitan",
        "aprendiz",
        "erudito",
        "general",
        "emperador",
        "emperatriz",
      ].map((retrato) => `retratos/${retrato}`),
      ...[
        "primera_victoria",
        "racha_tres",
        "victoria_facil",
        "victoria_dificil",
        "victoria_experto",
        "victoria_sin_ayudas",
        "diez_partidas",
        "serie_ganada",
      ].flatMap((logro) => [`condecoraciones/${logro}`, `condecoraciones/${logro}-bloqueada`]),
      "ornamentos/separador",
      "ornamentos/cartela",
      "ornamentos/dragon",
      "ornamentos/borla",
      "academia-tablero-y-piezas",
      "academia-desarrollo-y-centro",
      "academia-jaque-y-jaque-mate",
      "academia-promocion-y-finales",
      "texturas/pergamino",
      "texturas/jade",
      "texturas/madera",
      "texturas/celosia",
      "texturas/ondas",
      "texturas/bambu",
      "texturas/cinabrio",
      "texturas/oro",
    ];

    for (const nombre of webp) {
      const ruta = `/art/jade-vi/${nombre}.webp`;
      expect(serviceWorker, nombre).toContain(`"${ruta}"`);
      const bytes = readFileSync(`public${ruta}`, "latin1");
      expect(bytes.slice(0, 4), nombre).toBe("RIFF");
      expect(bytes.slice(8, 12), nombre).toBe("WEBP");
      expect(bytes.length, nombre).toBeLessThan(900_000);
    }
    for (const obsoleto of [
      "/art/jade-vi/sky.webp",
      "/art/jade-vi/cartela.webp",
      "/art/jade-vi/separador.svg",
      "/art/jade-vi/cabeceras/palacio-imperial.svg",
      "/art/jade-vi/escenas/palacio-dia.svg",
      "/art/jade-vi/personaje-",
      "/art/jade-vi/rival-",
      "/art/jade-vi/medalla-",
      "/art/sky-original",
      "/art/study-",
      "/art/parlor-",
    ]) {
      expect(serviceWorker, obsoleto).not.toContain(obsoleto);
    }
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

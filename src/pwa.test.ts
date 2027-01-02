/**
 * PWA de Jade VI: manifiesto, service worker cache-first sin recursos externos,
 * índice con identidad Jade VI y arte original precargado.
 */
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

interface RespuestaFalsa {
  readonly ok: boolean;
  readonly headers: { get(nombre: string): string | null };
  clone(): RespuestaFalsa;
  text(): Promise<string>;
}

function respuesta(texto: string, ok = true, tipo = "text/html; charset=utf-8"): RespuestaFalsa {
  const cabeceras: Record<string, string> = { "content-type": tipo };
  return {
    ok,
    headers: { get: (nombre: string) => cabeceras[nombre.toLowerCase()] ?? null },
    clone: () => respuesta(texto, ok, tipo),
    text: async () => texto,
  };
}

interface EntornoServicio {
  readonly manejadores: Map<string, (evento: Record<string, unknown>) => void>;
  readonly datos: Map<string, RespuestaFalsa>;
  readonly tareas: Promise<unknown>[];
  readonly llamadas: { skipWaiting: number };
  readonly cachesEliminadas: string[];
}

function ejecutarServiceWorker(
  archivos: Readonly<Record<string, string>>,
  opciones: {
    fallar?: readonly string[];
    datos?: Map<string, RespuestaFalsa>;
    baseUrl?: string;
    sinRed?: boolean;
    clavesCache?: readonly string[];
    tipos?: Readonly<Record<string, string>>;
    bloqueos?: Readonly<Record<string, Promise<unknown>>>;
    alPedir?: (ruta: string) => void;
    bloqueoAperturaCache?: Promise<unknown>;
    alAbrirCache?: () => void;
    rechazarAperturaCache?: boolean;
  } = {},
): EntornoServicio {
  const manejadores = new Map<string, (evento: Record<string, unknown>) => void>();
  const datos = opciones.datos ?? new Map<string, RespuestaFalsa>();
  const tareas: Promise<unknown>[] = [];
  const fallar = new Set(opciones.fallar ?? []);
  const llamadas = { skipWaiting: 0 };
  const cachesEliminadas: string[] = [];

  const rutaDe = (clave: unknown): string => {
    if (typeof clave === "string") return clave;
    const url = (clave as { readonly url: string }).url;
    return new URL(url).pathname;
  };
  const cache = {
    add: async (clave: string) => {
      const ruta = rutaDe(clave);
      if (fallar.has(ruta)) throw new Error(`Fallo simulado: ${ruta}`);
      datos.set(ruta, respuesta(""));
    },
    put: async (clave: string, valor: RespuestaFalsa) => {
      datos.set(rutaDe(clave), valor);
    },
    match: async (clave: unknown) => datos.get(rutaDe(clave)),
    keys: async () => [...datos.keys()].map((ruta) => ({ url: `https://jade-vi.test${ruta}` })),
    delete: async (peticion: { readonly url: string }) => datos.delete(new URL(peticion.url).pathname),
  };
  const self = {
    addEventListener: (tipo: string, manejador: (evento: Record<string, unknown>) => void) => {
      manejadores.set(tipo, manejador);
    },
    skipWaiting: async () => {
      llamadas.skipWaiting += 1;
    },
    clients: { claim: async () => undefined },
    location: {
      origin: new URL(opciones.baseUrl ?? "https://jade-vi.test/").origin,
      href: new URL("sw.js", opciones.baseUrl ?? "https://jade-vi.test/").href,
    },
  };
  const tipoDe = (ruta: string): string => {
    if (opciones.tipos?.[ruta]) return opciones.tipos[ruta];
    if (ruta === "/" || ruta.endsWith("/") || ruta.endsWith(".html")) return "text/html; charset=utf-8";
    if (ruta.endsWith(".js")) return "text/javascript; charset=utf-8";
    if (ruta.endsWith(".css")) return "text/css; charset=utf-8";
    return "application/octet-stream";
  };
  const fetchFalso = async (entrada: unknown): Promise<RespuestaFalsa> => {
    if (opciones.sinRed) throw new Error("Simulación sin red");
    const ruta = rutaDe(entrada);
    opciones.alPedir?.(ruta);
    const bloqueo = opciones.bloqueos?.[ruta];
    if (bloqueo) await bloqueo;
    const texto = archivos[ruta];
    if (texto === undefined) return respuesta("", false);
    return respuesta(texto, true, tipoDe(ruta));
  };
  runInNewContext(serviceWorker, {
    self,
    caches: {
      open: async () => {
        opciones.alAbrirCache?.();
        if (opciones.bloqueoAperturaCache) await opciones.bloqueoAperturaCache;
        if (opciones.rechazarAperturaCache) throw new Error("Apertura de caché rechazada");
        return cache;
      },
      keys: async () => opciones.clavesCache ?? ["jade-vi-v8"],
      delete: async (clave: string) => {
        cachesEliminadas.push(clave);
        return true;
      },
    },
    fetch: fetchFalso,
    URL,
    Promise,
  });
  return { manejadores, datos, tareas, llamadas, cachesEliminadas };
}

async function esperarEvento(
  entorno: EntornoServicio,
  tipo: "install" | "activate" | "fetch",
  evento: Record<string, unknown>,
  campo: "waitUntil" | "respondWith",
): Promise<unknown> {
  const manejador = entorno.manejadores.get(tipo);
  if (!manejador) throw new Error(`Falta el manejador ${tipo}`);
  return new Promise((resolver, rechazar) => {
    const registrar = (promesa: Promise<unknown>) => {
      const tarea = Promise.resolve(promesa);
      entorno.tareas.push(tarea);
      return tarea;
    };
    manejador({
      ...evento,
      waitUntil: (promesa: Promise<unknown>) => {
        const tarea = registrar(promesa);
        if (campo === "waitUntil") tarea.then(resolver, rechazar);
      },
      respondWith: (promesa: Promise<unknown>) => {
        const tarea = registrar(promesa);
        if (campo === "respondWith") tarea.then(resolver, rechazar);
      },
    });
  });
}

async function esperarTareas(entorno: EntornoServicio): Promise<void> {
  let revisadas = 0;
  while (revisadas < entorno.tareas.length) {
    const pendientes = entorno.tareas.slice(revisadas);
    revisadas = entorno.tareas.length;
    await Promise.all(pendientes);
  }
}

async function textoCache(datos: Map<string, RespuestaFalsa>, ruta: string): Promise<string> {
  const valor = datos.get(ruta);
  if (!valor) throw new Error(`Falta en caché: ${ruta}`);
  return valor.text();
}

interface Manifest {
  readonly name: string;
  readonly short_name: string;
  readonly id: string;
  readonly start_url: string;
  readonly scope: string;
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
    expect(manifest.id).toBe("./");
    expect(manifest.start_url).toBe("./");
    expect(manifest.scope).toBe("./");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#101816");
    expect(manifest.theme_color).toBe("#101816");
    expect(manifest.icons).toEqual([
      { src: "./favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ]);
    for (const baseManifiesto of [
      "https://jade-vi.netlify.app/manifest.webmanifest",
      "https://fred66sp.github.io/jade-vi/manifest.webmanifest",
    ]) {
      const baseCarpeta = baseManifiesto.slice(0, -"manifest.webmanifest".length);
      expect(new URL(manifest.id, baseManifiesto).pathname).toBe(new URL("./", baseCarpeta).pathname);
      expect(new URL(manifest.start_url, baseManifiesto).pathname).toBe(new URL("./", baseCarpeta).pathname);
      expect(new URL(manifest.scope, baseManifiesto).pathname).toBe(new URL("./", baseCarpeta).pathname);
      expect(new URL(manifest.icons[0]?.src ?? "", baseManifiesto).href).toBe(
        new URL(`${baseCarpeta}favicon.svg`).href,
      );
    }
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
    expect(serviceWorker).toContain("cache.put(RUTA_INDICE");
    expect(serviceWorker).toContain("cache.match(RUTA_INDICE, { ignoreVary: true })");
  });

  it("busca en la caché ignorando Vary para que el offline no quede en blanco", () => {
    const busquedas = serviceWorker.split("\n").filter((linea) => linea.includes("cache.match("));
    expect(busquedas.length).toBeGreaterThanOrEqual(2);
    for (const linea of busquedas) expect(linea).toContain("ignoreVary: true");
  });

  it("la instalación no se aborta si falla un recurso opcional", async () => {
    const entorno = ejecutarServiceWorker(
      {
        "/index.html": '<script src="/assets/app-1.js"></script>',
        "/assets/app-1.js": 'import "/assets/worker-1.js";',
        "/assets/worker-1.js": "self.onmessage = () => {};",
      },
      { fallar: ["/art/jade-vi/emblema.webp"] },
    );
    await esperarEvento(entorno, "install", {}, "waitUntil");
    expect(entorno.llamadas.skipWaiting).toBe(1);
    expect(entorno.datos.has("/index.html")).toBe(true);
    expect(entorno.datos.has("/assets/app-1.js")).toBe(true);
    expect(entorno.datos.has("/assets/worker-1.js")).toBe(true);
    expect(entorno.datos.has("/art/jade-vi/emblema.webp")).toBe(false);
  });

  it("al llegar un índice nuevo poda los assets de builds anteriores", async () => {
    const datos = new Map<string, RespuestaFalsa>([
      ["/index.html", respuesta('<script src="/assets/viejo.js"></script>')],
      ["/assets/viejo.js", respuesta("old")],
      ["/assets/viejo.css", respuesta("oldcss")],
      ["/art/jade-vi/emblema.webp", respuesta("img")],
    ]);
    const nuevoHtml = '<script src="/assets/nuevo.js"></script>';
    const entorno = ejecutarServiceWorker(
      {
        "/": nuevoHtml,
        "/index.html": nuevoHtml,
        "/assets/nuevo.js": "console.log(1);",
      },
      { datos },
    );
    const respuestaNavegacion = await esperarEvento(
      entorno,
      "fetch",
      {
        request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/" },
      },
      "respondWith",
    );
    expect((respuestaNavegacion as RespuestaFalsa).ok).toBe(true);
    await esperarTareas(entorno);
    expect(entorno.datos.has("/assets/viejo.js")).toBe(false);
    expect(entorno.datos.has("/assets/viejo.css")).toBe(false);
    expect(entorno.datos.has("/art/jade-vi/emblema.webp")).toBe(true);
  });

  it("solo guarda como índice la raíz o index.html servidos como text/html", async () => {
    const indicePrevio = '<script src="/assets/viejo.js"></script>';
    const datos = new Map<string, RespuestaFalsa>([["/index.html", respuesta(indicePrevio)]]);
    const htmlAjeno = '<script src="/assets/ajeno.js"></script>';
    const entorno = ejecutarServiceWorker(
      {
        "/palacio": htmlAjeno,
        "/": htmlAjeno,
        "/index.html": '<script src="/assets/nuevo.js"></script>',
        "/assets/nuevo.js": "console.log(1);",
        "/assets/ajeno.js": "console.log(2);",
      },
      { datos, tipos: { "/": "application/json", "/palacio": "text/html; charset=utf-8" } },
    );
    await esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/palacio" } },
      "respondWith",
    );
    await esperarTareas(entorno);
    expect(await textoCache(datos, "/index.html")).toBe(indicePrevio);

    await esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/" } },
      "respondWith",
    );
    await esperarTareas(entorno);
    expect(await textoCache(datos, "/index.html")).toBe(indicePrevio);

    await esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/index.html" } },
      "respondWith",
    );
    await esperarTareas(entorno);
    expect(await textoCache(datos, "/index.html")).toBe('<script src="/assets/nuevo.js"></script>');
  });

  it("devuelve la respuesta de navegación sin esperar a la caché de assets", async () => {
    const datos = new Map<string, RespuestaFalsa>([
      ["/index.html", respuesta('<script src="/assets/viejo.js"></script>')],
    ]);
    let liberar = () => {};
    const bloqueo = new Promise<void>((resolver) => {
      liberar = resolver;
    });
    let avisarInicio = () => {};
    const fetchIniciado = new Promise<void>((resolver) => {
      avisarInicio = resolver;
    });
    const entorno = ejecutarServiceWorker(
      {
        "/": '<script src="/assets/nuevo.js"></script>',
        "/assets/nuevo.js": "console.log(1);",
      },
      {
        datos,
        bloqueos: { "/assets/nuevo.js": bloqueo },
        alPedir: (ruta) => {
          if (ruta === "/assets/nuevo.js") avisarInicio();
        },
      },
    );
    let resuelta = false;
    const promesaRespuesta = esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/" } },
      "respondWith",
    ).then((valor) => {
      resuelta = true;
      return valor;
    });
    try {
      await fetchIniciado;
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
      expect(resuelta, "la navegación no debe esperar a la actualización de caché").toBe(true);
    } finally {
      liberar();
      await promesaRespuesta;
      await esperarTareas(entorno);
    }
  });

  it("devuelve la navegación de red sin esperar a la apertura de la caché", async () => {
    let liberar = () => {};
    const bloqueo = new Promise<void>((resolver) => {
      liberar = resolver;
    });
    let avisarApertura = () => {};
    const aperturaIniciada = new Promise<void>((resolver) => {
      avisarApertura = resolver;
    });
    const entorno = ejecutarServiceWorker(
      {
        "/": "<html>nuevo</html>",
        "/index.html": "<html>nuevo</html>",
      },
      {
        bloqueoAperturaCache: bloqueo,
        alAbrirCache: () => avisarApertura(),
      },
    );
    let resuelta = false;
    const promesaRespuesta = esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/" } },
      "respondWith",
    ).then((valor) => {
      resuelta = true;
      return valor;
    });
    try {
      await aperturaIniciada;
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
      expect(resuelta, "la navegación no debe esperar a caches.open").toBe(true);
    } finally {
      liberar();
      await promesaRespuesta;
      await esperarTareas(entorno);
    }
  });

  it("si la apertura de la caché falla, la navegación de red responde igual", async () => {
    const html = "<html>nuevo</html>";
    const entorno = ejecutarServiceWorker(
      { "/": html, "/index.html": html },
      { rechazarAperturaCache: true },
    );
    const respuestaNav = (await esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://jade-vi.test/" } },
      "respondWith",
    )) as RespuestaFalsa;
    expect(respuestaNav.ok).toBe(true);
    expect(await respuestaNav.text()).toBe(html);
    await esperarTareas(entorno);
  });

  it("al actualizar el índice cachea los assets nuevos, incluido el worker de IA, en ambas bases", async () => {
    for (const { baseUrl, base } of [
      { baseUrl: "https://jade-vi.test/", base: "/" },
      { baseUrl: "https://fred66sp.github.io/jade-vi/", base: "/jade-vi/" },
    ]) {
      const datos = new Map<string, RespuestaFalsa>([
        [`${base}index.html`, respuesta(`<script src="${base}assets/viejo.js"></script>`)],
        [`${base}assets/viejo.js`, respuesta("old", true, "text/javascript; charset=utf-8")],
      ]);
      const htmlNuevo = `<script type="module" crossorigin src="${base}assets/index-NUEVO.js"></script>`;
      const entorno = ejecutarServiceWorker(
        {
          [base]: htmlNuevo,
          [`${base}index.html`]: htmlNuevo,
          [`${base}assets/index-NUEVO.js`]: `function zj(){return new Worker(new URL("${base}assets/ia.worker-NUEVO.js",import.meta.url),{type:"module"})}`,
          [`${base}assets/ia.worker-NUEVO.js`]: "self.onmessage = null;",
        },
        { datos, baseUrl },
      );
      await esperarEvento(
        entorno,
        "fetch",
        { request: { method: "GET", mode: "navigate", url: baseUrl } },
        "respondWith",
      );
      await esperarTareas(entorno);
      expect(entorno.datos.has(`${base}assets/index-NUEVO.js`), `${base} index`).toBe(true);
      expect(entorno.datos.has(`${base}assets/ia.worker-NUEVO.js`), `${base} worker`).toBe(true);
      expect(entorno.datos.has(`${base}assets/viejo.js`), `${base} viejo`).toBe(false);
    }
  });

  it("no depende de servicios externos", () => {
    expect(serviceWorker).not.toMatch(/https?:\/\//);
  });

  it("precarga y sirve offline dentro de la subruta /jade-vi/ sin tocar la raíz", async () => {
    const html = '<script type="module" src="/jade-vi/assets/index-1.js"></script>';
    const entorno = ejecutarServiceWorker(
      {
        "/jade-vi/": html,
        "/jade-vi/index.html": html,
        "/jade-vi/assets/index-1.js": 'import "/jade-vi/assets/ia-1.js";',
        "/jade-vi/assets/ia-1.js": "self.onmessage = null;",
      },
      { baseUrl: "https://fred66sp.github.io/jade-vi/" },
    );
    await esperarEvento(entorno, "install", {}, "waitUntil");
    expect(entorno.datos.has("/jade-vi/")).toBe(true);
    expect(entorno.datos.has("/jade-vi/index.html")).toBe(true);
    expect(entorno.datos.has("/jade-vi/assets/index-1.js")).toBe(true);
    expect(entorno.datos.has("/jade-vi/assets/ia-1.js")).toBe(true);
    expect(entorno.datos.has("/jade-vi/art/jade-vi/menu/inicio.webp")).toBe(true);
    expect(entorno.datos.has("/index.html")).toBe(false);
    expect(entorno.datos.has("/art/jade-vi/menu/inicio.webp")).toBe(false);

    await esperarEvento(
      entorno,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://fred66sp.github.io/jade-vi/" } },
      "respondWith",
    );
    await esperarTareas(entorno);
    const sinRed = ejecutarServiceWorker(
      {},
      { baseUrl: "https://fred66sp.github.io/jade-vi/", datos: entorno.datos, sinRed: true },
    );
    const offline = (await esperarEvento(
      sinRed,
      "fetch",
      { request: { method: "GET", mode: "navigate", url: "https://fred66sp.github.io/jade-vi/" } },
      "respondWith",
    )) as RespuestaFalsa;
    expect(offline.ok).toBe(true);
    expect(await offline.text()).toBe(html);
  });

  it("invalida el precache anterior al activar la versión nueva", async () => {
    expect(serviceWorker).toContain('const CACHE = "jade-vi-v17"');
    const entorno = ejecutarServiceWorker({}, { clavesCache: ["jade-vi-v16", "jade-vi-v17", "otra-cache"] });
    await esperarEvento(entorno, "activate", {}, "waitUntil");
    expect(entorno.cachesEliminadas).toEqual(["jade-vi-v16"]);
  });

  it("precarga el marcador y los recursos v7 de Jade VI sin arte obsoleto", () => {
    expect(serviceWorker).toContain('const CACHE = "jade-vi-v17"');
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

    for (const ornamento of ["esquina", "filigrana", "celosia", "duelo/esquina-imperial"]) {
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
      ].flatMap((retrato) => [`retratos/${retrato}`, `retratos/medallones/${retrato}`]),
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
      "academia-ataque-doble",
      "academia-clavadas-y-enfiladas",
      "academia-estructura-de-peones",
      "academia-defensa-y-contraataque",
      "capitulares/e",
      "capitulares/u",
      "capitulares/c",
      "capitulares/a",
      "capitulares/l",
      "capitulares/p",
      "capitulares/d",
      "texturas/pergamino",
      "texturas/jade",
      "texturas/madera",
      "texturas/celosia",
      "texturas/ondas",
      "texturas/bambu",
      "texturas/cinabrio",
      "texturas/oro",
      "duelo/casilla-jade",
      "duelo/casilla-marfil",
      "duelo/panel-jade",
      "duelo/panel-cinabrio",
      "duelo/barra-turno-jade",
      "duelo/barra-turno-cinabrio",
      "duelo/boton-jade",
      "duelo/boton-marfil",
      "duelo/boton-oscuro",
      "duelo/boton-cinabrio",
      "portada/variants-medallion",
      "portada/personalities-medallion",
      "portada/opponents-medallion",
      "portada/honors-medallion",
      "portada/botones/jugar",
      "portada/botones/academia",
      "portada/botones/configurar",
      "portada/botones/continuar",
      "menu/inicio",
      "menu/sonido-activo",
      "menu/sonido-silenciado",
      "menu/tema-claro",
      "menu/tema-oscuro",
      "menu/tema-automatico",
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

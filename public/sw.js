/*
 * Jade VI — service worker. Offline tras la primera carga: en `install` se
 * precargan las rutas fijas, el arte original de Jade VI y los assets
 * construidos que referencia el index.html del build. Las navegaciones van
 * primero a la red (un build nuevo llega sin esperar al SW) y caen al índice
 * cacheado sin red; los assets con hash son inmutables y se sirven
 * cache-first. Las búsquedas ignoran `Vary` para que el offline no quede en
 * blanco. Sin backend ni servicios externos.
 */
const CACHE = "jade-vi-v17";
// Base pública desde la URL del propio SW ("/" en Netlify, "/jade-vi/" en GitHub Pages).
const BASE = new URL("./", self.location.href).pathname;
const enBase = (ruta) => `${BASE}${ruta.replace(/^\/+/, "")}`;
const RUTA_INDICE = enBase("/index.html");
const PREFIJO_ASSETS = enBase("/assets/");
const FIJOS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/fonts/niramit-400.woff2",
  "/fonts/niramit-500.woff2",
  "/fonts/niramit-600.woff2",
  "/fonts/niramit-700.woff2",
  "/fonts/koho-400.woff2",
  "/fonts/koho-500.woff2",
  "/fonts/koho-600.woff2",
  "/fonts/koho-700.woff2",
  "/fonts/takashi-japan-400.ttf",
  "/art/jade-vi/emblema.webp",
  "/art/jade-vi/escenas/portada-v3-dia.webp",
  "/art/jade-vi/escenas/portada-v3-noche.webp",
  "/art/jade-vi/accesos/jugar.webp",
  "/art/jade-vi/accesos/academia.webp",
  "/art/jade-vi/accesos/progreso.webp",
  "/art/jade-vi/pie/izquierda.webp",
  "/art/jade-vi/pie/derecha.webp",
  "/art/jade-vi/esquina.svg",
  "/art/jade-vi/filigrana.svg",
  "/art/jade-vi/celosia.svg",
  "/art/jade-vi/ornamentos/separador.webp",
  "/art/jade-vi/ornamentos/cartela.webp",
  "/art/jade-vi/ornamentos/dragon.webp",
  "/art/jade-vi/ornamentos/borla.webp",
  "/art/jade-vi/cabeceras/palacio.webp",
  "/art/jade-vi/cabeceras/palacio-nocturno.webp",
  "/art/jade-vi/cabeceras/jardin-amanecer.webp",
  "/art/jade-vi/cabeceras/jardin-ocaso.webp",
  "/art/jade-vi/cabeceras/montanas.webp",
  "/art/jade-vi/escenas/camara-estrategia-dia.webp",
  "/art/jade-vi/escenas/camara-estrategia-noche.webp",
  "/art/jade-vi/escenas/biblioteca-imperial-dia.webp",
  "/art/jade-vi/escenas/biblioteca-imperial-noche.webp",
  "/art/jade-vi/escenas/sala-honores-dia.webp",
  "/art/jade-vi/escenas/sala-honores-noche.webp",
  "/art/jade-vi/piezas/blancas-rey.webp",
  "/art/jade-vi/piezas/blancas-dama.webp",
  "/art/jade-vi/piezas/blancas-torre.webp",
  "/art/jade-vi/piezas/blancas-alfil.webp",
  "/art/jade-vi/piezas/blancas-caballo.webp",
  "/art/jade-vi/piezas/blancas-peon.webp",
  "/art/jade-vi/piezas/negras-rey.webp",
  "/art/jade-vi/piezas/negras-dama.webp",
  "/art/jade-vi/piezas/negras-torre.webp",
  "/art/jade-vi/piezas/negras-alfil.webp",
  "/art/jade-vi/piezas/negras-caballo.webp",
  "/art/jade-vi/piezas/negras-peon.webp",
  "/art/jade-vi/retratos/estratega.webp",
  "/art/jade-vi/retratos/ingeniera.webp",
  "/art/jade-vi/retratos/profesor.webp",
  "/art/jade-vi/retratos/aristocrata.webp",
  "/art/jade-vi/retratos/capitan.webp",
  "/art/jade-vi/retratos/aprendiz.webp",
  "/art/jade-vi/retratos/erudito.webp",
  "/art/jade-vi/retratos/general.webp",
  "/art/jade-vi/retratos/emperador.webp",
  "/art/jade-vi/retratos/emperatriz.webp",
  "/art/jade-vi/retratos/medallones/estratega.webp",
  "/art/jade-vi/retratos/medallones/ingeniera.webp",
  "/art/jade-vi/retratos/medallones/profesor.webp",
  "/art/jade-vi/retratos/medallones/aristocrata.webp",
  "/art/jade-vi/retratos/medallones/capitan.webp",
  "/art/jade-vi/retratos/medallones/aprendiz.webp",
  "/art/jade-vi/retratos/medallones/erudito.webp",
  "/art/jade-vi/retratos/medallones/general.webp",
  "/art/jade-vi/retratos/medallones/emperador.webp",
  "/art/jade-vi/retratos/medallones/emperatriz.webp",
  "/art/jade-vi/condecoraciones/primera_victoria.webp",
  "/art/jade-vi/condecoraciones/primera_victoria-bloqueada.webp",
  "/art/jade-vi/condecoraciones/racha_tres.webp",
  "/art/jade-vi/condecoraciones/racha_tres-bloqueada.webp",
  "/art/jade-vi/condecoraciones/victoria_facil.webp",
  "/art/jade-vi/condecoraciones/victoria_facil-bloqueada.webp",
  "/art/jade-vi/condecoraciones/victoria_dificil.webp",
  "/art/jade-vi/condecoraciones/victoria_dificil-bloqueada.webp",
  "/art/jade-vi/condecoraciones/victoria_experto.webp",
  "/art/jade-vi/condecoraciones/victoria_experto-bloqueada.webp",
  "/art/jade-vi/condecoraciones/victoria_sin_ayudas.webp",
  "/art/jade-vi/condecoraciones/victoria_sin_ayudas-bloqueada.webp",
  "/art/jade-vi/condecoraciones/diez_partidas.webp",
  "/art/jade-vi/condecoraciones/diez_partidas-bloqueada.webp",
  "/art/jade-vi/condecoraciones/serie_ganada.webp",
  "/art/jade-vi/condecoraciones/serie_ganada-bloqueada.webp",
  "/art/jade-vi/academia-tablero-y-piezas.webp",
  "/art/jade-vi/academia-desarrollo-y-centro.webp",
  "/art/jade-vi/academia-jaque-y-jaque-mate.webp",
  "/art/jade-vi/academia-promocion-y-finales.webp",
  "/art/jade-vi/academia-ataque-doble.webp",
  "/art/jade-vi/academia-clavadas-y-enfiladas.webp",
  "/art/jade-vi/academia-estructura-de-peones.webp",
  "/art/jade-vi/academia-defensa-y-contraataque.webp",
  "/art/jade-vi/capitulares/e.webp",
  "/art/jade-vi/capitulares/u.webp",
  "/art/jade-vi/capitulares/c.webp",
  "/art/jade-vi/capitulares/a.webp",
  "/art/jade-vi/capitulares/l.webp",
  "/art/jade-vi/capitulares/p.webp",
  "/art/jade-vi/capitulares/d.webp",
  "/art/jade-vi/texturas/pergamino.webp",
  "/art/jade-vi/texturas/jade.webp",
  "/art/jade-vi/texturas/madera.webp",
  "/art/jade-vi/texturas/celosia.webp",
  "/art/jade-vi/texturas/ondas.webp",
  "/art/jade-vi/texturas/bambu.webp",
  "/art/jade-vi/texturas/cinabrio.webp",
  "/art/jade-vi/texturas/oro.webp",
  "/art/jade-vi/duelo/casilla-jade.webp",
  "/art/jade-vi/duelo/casilla-marfil.webp",
  "/art/jade-vi/duelo/panel-jade.webp",
  "/art/jade-vi/duelo/panel-cinabrio.webp",
  "/art/jade-vi/duelo/barra-turno-jade.webp",
  "/art/jade-vi/duelo/barra-turno-cinabrio.webp",
  "/art/jade-vi/duelo/boton-jade.webp",
  "/art/jade-vi/duelo/boton-marfil.webp",
  "/art/jade-vi/duelo/boton-oscuro.webp",
  "/art/jade-vi/duelo/boton-cinabrio.webp",
  "/art/jade-vi/duelo/esquina-imperial.svg",
  "/art/jade-vi/portada/variants-medallion.webp",
  "/art/jade-vi/portada/personalities-medallion.webp",
  "/art/jade-vi/portada/opponents-medallion.webp",
  "/art/jade-vi/portada/honors-medallion.webp",
  "/art/jade-vi/portada/botones/jugar.webp",
  "/art/jade-vi/portada/botones/academia.webp",
  "/art/jade-vi/portada/botones/configurar.webp",
  "/art/jade-vi/portada/botones/continuar.webp",
  "/art/jade-vi/menu/inicio.webp",
  "/art/jade-vi/menu/sonido-activo.webp",
  "/art/jade-vi/menu/sonido-silenciado.webp",
  "/art/jade-vi/menu/tema-claro.webp",
  "/art/jade-vi/menu/tema-oscuro.webp",
  "/art/jade-vi/menu/tema-automatico.webp",
];

const OBLIGATORIOS = ["/", "/index.html"];

// Los assets llevan hash: se descubren leyendo el index.html construido y
// recorriendo las importaciones de los chunks JS (worker de la IA incluido).
async function descubrirAssets(html) {
  const patronAssets = new RegExp(`${PREFIJO_ASSETS}[^"'()\\s]+`, "g");
  const assets = new Set(html.match(patronAssets) ?? []);
  const pendientes = [...assets].filter((url) => url.endsWith(".js"));
  for (let i = 0; i < pendientes.length && assets.size < 64; i += 1) {
    const url = pendientes[i];
    if (!url) continue;
    try {
      const texto = await (await fetch(url)).text();
      for (const coincidencia of texto.matchAll(/(?:\.\/|assets\/)([A-Za-z0-9._-]+\.(?:js|css))/g)) {
        const ruta = `${PREFIJO_ASSETS}${coincidencia[1]}`;
        if (assets.has(ruta)) continue;
        assets.add(ruta);
        if (ruta.endsWith(".js")) pendientes.push(ruta);
      }
    } catch {
      // Si un chunk no se puede leer, se intentará cachear bajo demanda.
    }
  }
  return assets;
}

async function podarAssets(cache, vigentes) {
  const peticiones = await cache.keys();
  await Promise.all(
    peticiones
      .filter((peticion) => {
        const ruta = new URL(peticion.url).pathname;
        return ruta.startsWith(PREFIJO_ASSETS) && !vigentes.has(ruta);
      })
      .map((peticion) => cache.delete(peticion)),
  );
}

function esIndice(request, respuesta) {
  const ruta = new URL(request.url).pathname;
  if (ruta !== BASE && ruta !== RUTA_INDICE) return false;
  const tipo = respuesta.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  return tipo === "text/html";
}

async function actualizarIndice(cache, respuesta) {
  const html = await respuesta.clone().text();
  const anterior = await cache.match(RUTA_INDICE, { ignoreVary: true });
  const htmlAnterior = anterior ? await anterior.text() : "";
  await cache.put(RUTA_INDICE, respuesta.clone());
  if (html !== htmlAnterior) {
    const assets = await descubrirAssets(html);
    await Promise.all([...assets].map((url) => cache.add(url).catch(() => undefined)));
    await podarAssets(cache, assets);
  }
}

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const obligatorios = OBLIGATORIOS.map(enBase);
      await Promise.all(obligatorios.map((url) => cache.add(url)));
      const opcionales = FIJOS.map(enBase).filter((url) => !obligatorios.includes(url));
      await Promise.all(opcionales.map((url) => cache.add(url).catch(() => undefined)));
      let html = "";
      try {
        html = await (await fetch(RUTA_INDICE)).text();
      } catch {
        // Sin red no se descubren assets; se cachearán bajo demanda.
      }
      const assets = await descubrirAssets(html);
      await Promise.all([...assets].map((url) => cache.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const claves = await caches.keys();
      await Promise.all(
        claves
          .filter((clave) => clave.startsWith("jade-vi-") && clave !== CACHE)
          .map((clave) => caches.delete(clave)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  evento.respondWith(
    (async () => {
      // Navegación primero por red: un build nuevo llega sin esperar al SW; sin
      // red se sirve el índice precargado. Los assets con hash son inmutables.
      if (request.mode === "navigate") {
        try {
          const respuesta = await fetch(request);
          if (respuesta.ok && esIndice(request, respuesta)) {
            const copia = respuesta.clone();
            evento.waitUntil(
              (async () => {
                const cache = await caches.open(CACHE);
                await actualizarIndice(cache, copia);
              })().catch(() => undefined),
            );
          }
          return respuesta;
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match(RUTA_INDICE, { ignoreVary: true })) ?? Response.error();
        }
      }
      const cache = await caches.open(CACHE);
      const guardada = await cache.match(request, { ignoreVary: true });
      if (guardada) return guardada;
      try {
        const respuesta = await fetch(request);
        if (respuesta.ok) await cache.put(request, respuesta.clone());
        return respuesta;
      } catch {
        return Response.error();
      }
    })(),
  );
});

/*
 * Jade VI — service worker. Offline tras la primera carga: en `install` se
 * precargan las rutas fijas, el arte original de Jade VI y los assets
 * construidos que referencia el index.html del build. Las navegaciones van
 * primero a la red (un build nuevo llega sin esperar al SW) y caen al índice
 * cacheado sin red; los assets con hash son inmutables y se sirven
 * cache-first. Las búsquedas ignoran `Vary` para que el offline no quede en
 * blanco. Sin backend ni servicios externos.
 */
const CACHE = "jade-vi-v3";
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
  "/art/jade-vi/emblema.webp",
  "/art/jade-vi/sky.webp",
  "/art/jade-vi/cartela.webp",
  "/art/jade-vi/footer.webp",
  "/art/jade-vi/separador.svg",
  "/art/jade-vi/esquina.svg",
  "/art/jade-vi/filigrana.svg",
  "/art/jade-vi/celosia.svg",
  "/art/jade-vi/cabeceras/palacio-imperial.svg",
  "/art/jade-vi/cabeceras/montanas-de-jade.svg",
  "/art/jade-vi/cabeceras/jardines-imperiales.svg",
  "/art/jade-vi/cabeceras/gran-muralla.svg",
  "/art/jade-vi/cabeceras/reino-atardecer.svg",
  "/art/jade-vi/escenas/camara-estrategia-dia.svg",
  "/art/jade-vi/escenas/camara-estrategia-noche.svg",
  "/art/jade-vi/escenas/palacio-dia.svg",
  "/art/jade-vi/escenas/palacio-noche.svg",
  "/art/jade-vi/escenas/biblioteca-imperial-dia.svg",
  "/art/jade-vi/escenas/biblioteca-imperial-noche.svg",
  "/art/jade-vi/ornamentos/separador-nubes.svg",
  "/art/jade-vi/ornamentos/sello-cinabrio.svg",
  "/art/jade-vi/ornamentos/marco-laca.svg",
  "/art/jade-vi/personaje-0.webp",
  "/art/jade-vi/personaje-1.webp",
  "/art/jade-vi/personaje-2.webp",
  "/art/jade-vi/personaje-3.webp",
  "/art/jade-vi/personaje-4.webp",
  "/art/jade-vi/rival-0.webp",
  "/art/jade-vi/rival-1.webp",
  "/art/jade-vi/rival-2.webp",
  "/art/jade-vi/rival-3.webp",
  "/art/jade-vi/rival-4.webp",
  "/art/jade-vi/academia-tablero-y-piezas.webp",
  "/art/jade-vi/academia-desarrollo-y-centro.webp",
  "/art/jade-vi/academia-jaque-y-jaque-mate.webp",
  "/art/jade-vi/academia-promocion-y-finales.webp",
  "/art/jade-vi/medalla-primera-victoria.webp",
  "/art/jade-vi/medalla-racha-tres.webp",
  "/art/jade-vi/medalla-victoria-facil.webp",
  "/art/jade-vi/medalla-victoria-dificil.webp",
  "/art/jade-vi/medalla-victoria-experto.webp",
  "/art/jade-vi/medalla-victoria-sin-ayudas.webp",
  "/art/jade-vi/medalla-diez-partidas.webp",
  "/art/jade-vi/medalla-serie-ganada.webp",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FIJOS);
      // Los assets llevan hash: se descubren leyendo el index.html construido y
      // recorriendo las importaciones de los chunks JS (worker de la IA incluido).
      const html = await (await fetch("/index.html")).text();
      const assets = new Set(html.match(/\/assets\/[^"'()\s]+/g) ?? []);
      const pendientes = [...assets].filter((url) => url.endsWith(".js"));
      for (let i = 0; i < pendientes.length && assets.size < 64; i += 1) {
        const url = pendientes[i];
        if (!url) continue;
        try {
          const texto = await (await fetch(url)).text();
          for (const coincidencia of texto.matchAll(/(?:\.\/|\/assets\/)([A-Za-z0-9._-]+\.(?:js|css))/g)) {
            const ruta = `/assets/${coincidencia[1]}`;
            if (assets.has(ruta)) continue;
            assets.add(ruta);
            if (ruta.endsWith(".js")) pendientes.push(ruta);
          }
        } catch {
          // Si un chunk no se puede leer, se intentará cachear bajo demanda.
        }
      }
      await Promise.all([...assets].map((url) => cache.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const claves = await caches.keys();
      await Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  evento.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Navegación primero por red: un build nuevo llega sin esperar al SW; sin
      // red se sirve el índice precargado. Los assets con hash son inmutables.
      if (request.mode === "navigate") {
        try {
          const respuesta = await fetch(request);
          if (respuesta.ok) await cache.put("/index.html", respuesta.clone());
          return respuesta;
        } catch {
          return (await cache.match("/index.html", { ignoreVary: true })) ?? Response.error();
        }
      }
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

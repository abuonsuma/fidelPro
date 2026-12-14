const CACHE = "fidel-v9";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./index.js",
  "./config.js",
  "./manifest.json",
  "./fonts/plex-400.woff2",
  "./fonts/plex-500.woff2",
  "./fonts/plex-600.woff2",
  "./fonts/plex-700.woff2",
  "./fonts/plex-ext-400.woff2",
  "./fonts/plex-ext-500.woff2",
  "./fonts/plex-ext-600.woff2",
  "./fonts/plex-ext-700.woff2",
  "./vendor/hooks.umd.js",
  "./vendor/htm.umd.js",
  "./vendor/preact.min.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});

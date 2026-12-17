/* Tadweer Exchange — cache-first service worker for local files */
const CACHE = "tadweer-x-v3";
const ASSETS = ["./", "./index.html", "./css/app.css", "./css/exchange.css", "./js/data.js", "./js/lib.js", "./js/realdata.js", "./js/engine.js", "./js/exchange.js", "./js/app.js",
  "./js/screens.js", "./js/screens2.js", "./js/screens3.js", "./js/screens4.js",
  "./fonts/thmanyah-serif-text-Regular.woff2", "./fonts/thmanyah-serif-text-Bold.woff2", "./manifest.webmanifest",
  "./icons/icon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match("./index.html"))));
});

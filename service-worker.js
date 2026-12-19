/* Tadweer — cache-first service worker for local files */
const CACHE = "kham-v10-advisor";
const IMGS = ["powder", "slab", "dust", "soil", "metal"].flatMap((t) => [0, 1, 2, 3, 4].map((n) => "./img/mat/" + t + "-" + n + ".webp"));
const ASSETS = [...IMGS, "./", "./index.html", "./css/app.css", "./css/retail.css",
  "./js/lib.js", "./js/rounds.js", "./js/market.js", "./js/ui.js", "./js/app.js",
  "./js/screen-market.js", "./js/screen-rounds.js", "./js/screen-advisor.js", "./js/screen-certs.js",
  "./css/kham-plus.css", "./vendor/leaflet.css", "./vendor/leaflet.js", "./js/kham-geo.js", "./js/kham-relief.js", "./js/network.js", "./js/screen-reverse.js", "./js/screen-map.js", "./js/screen-kpi.js", "./js/screen-home.js", "./video/hero-poster.jpg",
  "./fonts/thmanyah-serif-text-Regular.woff2", "./fonts/thmanyah-serif-text-Bold.woff2", "./manifest.webmanifest",
  "./icons/icon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin || /\.mp4$/.test(new URL(req.url).pathname)) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match("./index.html"))));
});

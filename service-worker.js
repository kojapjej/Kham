/* Tadweer — network-first service worker for local files */
const CACHE = "tadweer-m-v2";
const ASSETS = ["./", "./index.html", "./css/app.css", "./css/market.css", "./js/data.js", "./js/lib.js", "./js/realdata.js", "./js/auction.js", "./js/market.js", "./js/app.js", "./js/ui.js",
  "./js/screens.js", "./js/screens2.js", "./js/screens-auction.js", "./js/screens-prices.js", "./js/screens-info.js", "./js/scenario.js",
  "./fonts/thmanyah-serif-text-Regular.woff2", "./fonts/thmanyah-serif-text-Bold.woff2", "./manifest.webmanifest",
  "./icons/icon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  /* network-first so a fresh deploy is always shown; the cache is only an offline fallback */
  /* a slow network falls back to the cache after 4 s instead of hanging */
  const net = fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  });
  const cached = () => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html"));
  const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(() => cached().then((hit) => hit || net));
  e.respondWith(Promise.race([net, slow]).catch(() => cached()));
});

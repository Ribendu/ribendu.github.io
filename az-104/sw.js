// Service worker: network-first with cache fallback, so the app updates
// promptly when online and keeps working fully offline.
const CACHE = "az104-prep-1.0.0";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./data-az104.js",
  "./guide.js",
  "./manifest.json",
  "./icon-180.png",
  "./font-sora.woff2",
  "./fonts/inter-latin-var.woff2",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

// Cache each asset individually so one flaky/404 request can never leave the
// whole cache empty (atomic addAll would reject the entire install on a single
// failure — the classic cause of a blank app after a deploy went out offline).
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Serve from cache when the network fails OR returns an error/opaque response
// for a same-origin asset — so a flaky connection, a server 5xx, or a captive
// portal can never replace the cached app with a broken page. Navigations fall
// back to the cached index.html as a last resort.
function fromCache(request) {
  return caches.match(request, { ignoreSearch: true })
    .then((r) => r || (request.mode === "navigate" ? caches.match("./index.html") : undefined));
}
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const sameOrigin = new URL(e.request.url).origin === self.location.origin;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (sameOrigin && !res.ok) {
          // Bad response from our own origin — prefer a good cached copy if we have one.
          return fromCache(e.request).then((cached) => cached || res);
        }
        if (res.ok && sameOrigin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => fromCache(e.request))
  );
});

/* PABLOX Scan — service worker (offline-first, self-updating) */
const CACHE = "pablox-scan-v1.0.0";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-maskable.svg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* network first, cache as the offline fallback — so updates always land */
function netFirst(req, fallbackUrl) {
  return fetch(req, { cache: "no-store" })
    .then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(fallbackUrl || req, copy));
      }
      return res;
    })
    .catch(() => caches.match(fallbackUrl || req).then((r) => r || caches.match("./index.html")));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(netFirst(req, "./index.html"));
    return;
  }
  if (url.pathname.endsWith("/app.js") || url.pathname.endsWith("/styles.css") || url.pathname.endsWith("/index.html")) {
    e.respondWith(netFirst(req));
    return;
  }
  e.respondWith(
    caches.match(req).then((cached) => cached || netFirst(req))
  );
});

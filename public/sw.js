/* Convertly service worker
 *
 * Goals: make the app shell and its static assets available offline.
 * Non-goals / privacy: this worker NEVER touches user files. Files are only ever
 * held in memory by the page, are never sent through fetch(), and so are never
 * cached. Only same-origin GET requests for the app's own pages and assets are
 * cached; everything else is passed straight through to the network.
 */
const VERSION = "v1";
const SHELL_CACHE = `convertly-shell-${VERSION}`;
const ASSET_CACHE = `convertly-assets-${VERSION}`;
const PAGE_CACHE = `convertly-pages-${VERSION}`;
const KNOWN_CACHES = [SHELL_CACHE, ASSET_CACHE, PAGE_CACHE];
const MAX_PAGE_ENTRIES = 40;

const SHELL = [
  "/",
  "/offline.html",
  "/tools",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // addAll is atomic; use individual puts so one 404 doesn't abort install.
      .then((cache) =>
        Promise.all(
          SHELL.map((url) =>
            fetch(url, { credentials: "same-origin" })
              .then((res) => (res.ok ? cache.put(url, res) : undefined))
              .catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KNOWN_CACHES.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

// Immutable, content-hashed build assets: cache first.
async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") cache.put(request, response.clone());
  return response;
}

// Pages: network first (always fresh when online), fall back to cache, then offline page.
async function pageStrategy(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      cache.put(request, response.clone());
      trim(PAGE_CACHE, MAX_PAGE_ENTRIES);
    }
    return response;
  } catch {
    const cached = (await cache.match(request)) || (await caches.match(request, { ignoreSearch: true }));
    if (cached) return cached;
    const shell = await caches.open(SHELL_CACHE);
    return (await shell.match("/offline.html")) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // never touch cross-origin
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(pageStrategy(request));
    return;
  }
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(?:wasm|woff2?|png|svg|ico|webmanifest)$/.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(request));
  }
});

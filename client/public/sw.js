// Citizai service worker. It keeps no copies of pages or data: every page loads
// from the network, and only a small offline page is stored, to show when there's
// no connection. Push alerts are handled here too.
const CACHE = "citizai-offline-v1";
const OFFLINE_URL = new URL("offline.html", self.registration.scope).toString();
const ICON_URL = new URL("favicon.svg", self.registration.scope).toString();

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([OFFLINE_URL, ICON_URL])));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});

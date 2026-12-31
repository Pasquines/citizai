// Citizai service worker. It keeps no copies of pages or data: every page loads
// from the network, and only a small offline page is stored, to show when there's
// no connection. Push alerts are shown here too.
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

// Push alerts (turned on per device in Settings).
self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data ? event.data.text() : "" }; }
  event.waitUntil(self.registration.showNotification(data.title || "Citizai", {
    body: data.body || "",
    tag: data.tag,
    icon: new URL("app-icon-192.png", self.registration.scope).toString(),
    badge: new URL("favicon-32x32.png", self.registration.scope).toString(),
    data: { url: data.url || "/" },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.registration.scope).toString();
  // Road closure alerts link to the newsroom's own story: open it in a new window.
  if (new URL(url).origin !== new URL(self.registration.scope).origin) {
    event.waitUntil(clients.openWindow(url));
    return;
  }
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(windows => {
    for (const win of windows) {
      if (win.url.startsWith(self.registration.scope) && "focus" in win) return win.focus().then(() => win.navigate(url));
    }
    return clients.openWindow(url);
  }));
});

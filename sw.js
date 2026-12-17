// Меняйте номер версии при каждом обновлении файлов, чтобы кэш обновился
const V = "calendar-v1";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./wallpaper.jpg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const cacheable = url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!cacheable) return;

  // страницы: сначала сеть, при отсутствии интернета берём из кэша
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        const cp = res.clone();
        caches.open(V).then(c => c.put("./index.html", cp));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }
  // остальное: сначала кэш
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); }
      return res;
    }))
  );
});

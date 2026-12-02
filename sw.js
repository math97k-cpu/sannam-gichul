// 산남 기출노트 service worker: app shell precache + cache-as-you-go for problem images
const VER = "gichul-v10";
const SHELL = ["./", "index.html", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "favicon.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  // cache:"reload" so a new version never precaches a stale copy from the browser's HTTP cache
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const same = url.origin === location.origin;
  if (same && url.pathname.includes("/img/")) {
    // images never change: cache first
    e.respondWith(caches.open(VER).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // shell & data: always ask the server first (bypassing the HTTP cache), fall back to the saved copy offline
  e.respondWith(fetch(same ? new Request(e.request, {cache: "no-cache"}) : e.request).then(r => {
    if (r.ok && same) { const cp = r.clone(); caches.open(VER).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(hit => hit || caches.match("index.html"))));
});

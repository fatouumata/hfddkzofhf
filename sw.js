const CACHE = "allure-maman-v8";
const LOCAL_ASSETS = ["./", "./index.html", "./manifest.json", "./apple-touch-icon.png", "./icon-512.png"];
const TAILWIND_URL = "https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js";

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of LOCAL_ASSETS) { try { await cache.add(url); } catch (err) {} }
    try { await cache.add(new Request(TAILWIND_URL, { mode: "no-cors" })); } catch (err) {}
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const netFetch = fetch(e.request).then(res => {
      if (res && (res.ok || res.type === "opaque")) cache.put(e.request, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(netFetch); return cached; }
    const net = await netFetch;
    return net || (await cache.match("./index.html")) || Response.error();
  })());
});

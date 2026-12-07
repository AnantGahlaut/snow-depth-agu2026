// Offline copy of the zarrscrape demo (AGU26 Banner Summit page): keeps the page and every tile of the store, so the demo also works with
// no wifi. Tiles are served from the copy first; the page itself is asked from the network first (3 s), so a
// new version of the page shows up when there is a connection.
// build_agu_page_store.py writes a new VERSION after every rebuild, which replaces the old copy.
const VERSION = "20261206-201643";
const CACHE = "agu2026-" + VERSION;
const STORE = "banner_summit.zarr";

async function saveEverything() {
  const cache = await caches.open(CACHE);
  const description = await fetch(`${STORE}/zmetadata.json?v=${VERSION}`, {cache: "no-store"});
  if (!description.ok) throw new Error("no store description");
  const meta = await description.clone().json();
  await cache.put(`${STORE}/zmetadata.json?v=${VERSION}`, description);
  const files = ["./"];
  for (const layer of meta.metadata[".zattrs"].layers)
    for (const level of layer.levels)
      for (const name of level.chunks) files.push(`${STORE}/${layer.key}/${level.path}/${name}?v=${VERSION}`);
  for (const date of meta.metadata[".zattrs"].dates || []) if (date.insitu) files.push(`${STORE}/${date.insitu.file}?v=${VERSION}`);
  // in small batches, so one failed file does not lose the rest; missing files are filled in when viewed
  for (let i = 0; i < files.length; i += 20) {
    const batch = files.slice(i, i + 20);
    await Promise.all(batch.map(async file => {
      if (await cache.match(file)) return;
      try { const response = await fetch(file, {cache: "no-store"}); if (response.ok) await cache.put(file, response); } catch (e) {}
    }));
  }
}

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(saveEverything().catch(() => {}));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith("agu2026-") && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
    await saveEverything().catch(() => {});
  })());
});

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await withTimeout(fetch(request), 3000);
        if (response.ok) { const cache = await caches.open(CACHE); await cache.put("./", response.clone()); }
        return response;
      } catch (e) {
        return (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const saved = await caches.match(request);
    if (saved) return saved;
    const response = await fetch(request);
    if (response.ok && url.pathname.includes("/" + STORE + "/")) { const cache = await caches.open(CACHE); await cache.put(request, response.clone()); }
    return response;
  })());
});

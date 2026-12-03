// Podrum: ljuska aplikacije ostaje na uređaju da se može otvoriti bez signala.
// Podaci NE idu kroz ovo (njih čuva sama aplikacija), kao ni /api ni Supabase.
const SPREMNIK = "podrum-ljuska-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SPREMNIK) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", (e) => {
  const urls = e.data && e.data.spremi;
  if (!Array.isArray(urls)) return;
  e.waitUntil(caches.open(SPREMNIK).then((c) => Promise.all(urls.map((u) => c.match(u).then((ima) => ima || fetch(u, u.startsWith(self.location.origin) || u === "/" ? {} : { mode: "no-cors" }).then((r) => (r.ok || r.type === "opaque") && c.put(u, r)).catch(() => {}))))));
});
const izSpremnika = async (req) => {
  const c = await caches.open(SPREMNIK);
  const ima = await c.match(req);
  if (ima) return ima;
  const r = await fetch(req);
  if (r.ok || r.type === "opaque") c.put(req, r.clone());
  return r;
};
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(izSpremnika(req));
    return;
  }
  if (u.pathname.startsWith("/api/")) return;
  if (u.pathname.startsWith("/_next/static/") || /\.(svg|png|ico|webmanifest|woff2?)$/.test(u.pathname)) { e.respondWith(izSpremnika(req)); return; }
  if (req.mode === "navigate" && u.pathname === "/") {
    // uvijek prvo mreža, da nova verzija stigne čim ima veze; bez veze zadnja spremljena stranica
    e.respondWith((async () => {
      const c = await caches.open(SPREMNIK);
      try { const r = await fetch(req); if (r.ok) c.put("/", r.clone()); return r; }
      catch { return (await c.match("/")) || Response.error(); }
    })());
  }
});

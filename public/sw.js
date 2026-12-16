/* Academia — service worker : notifications push + cache de l'application (rechargement possible sans réseau) */
const CACHE = "academia-app-v2";
const STATIC = /^\/(_next\/static|mediapipe|brand|apps)\//; // fichiers versionnés ou statiques (Next.js : /_next/static)

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("academia-app-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
);

/** Réseau d'abord (avec délai), cache en secours : chaque page est gardée sous sa propre adresse. */
async function navigate(request) {
  const cache = await caches.open(CACHE);
  const key = new URL(request.url).pathname;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(request, { signal: ctrl.signal }).finally(() => clearTimeout(t));
    if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) cache.put(key, res.clone());
    return res;
  } catch {
    return (await cache.match(key)) || Response.error();
  }
}

/** Fichiers versionnés : cache d'abord. */
async function staticFile(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") return event.respondWith(navigate(req));
  if (STATIC.test(url.pathname)) event.respondWith(staticFile(req).catch(() => Response.error()));
});

// La page demande de garder en cache ce qu'elle vient de charger
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-urls") return;
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (const u of event.data.urls || []) {
        try {
          if (await cache.match(u)) continue;
          const res = await fetch(u);
          if (res.ok) await cache.put(u, res);
        } catch {
          /* ignore */
        }
      }
    })
  );
});

self.addEventListener("push", (event) => {
  let d = { title: "Academia", body: "Vous avez une nouvelle notification", url: "/notifications" };
  try {
    if (event.data) d = { ...d, ...event.data.json() };
  } catch (e) {
    if (event.data) d.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(d.title, {
      body: d.body,
      icon: "/brand/logo-256.png",
      badge: "/brand/logo-64.png",
      tag: d.tag || undefined,
      renotify: Boolean(d.tag),
      data: { url: d.url || "/notifications" },
    })
  );
});

// Clic : on revient sur un onglet déjà ouvert de l'app, sinon on en ouvre un
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).origin === self.location.origin && "focus" in c) {
          c.focus();
          if ("navigate" in c) return c.navigate(url);
          return;
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

"use client";

/** Service worker (cache de l'application) : la page du test se recharge même sans réseau. Production uniquement. */
export function registerOffline() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
  const go = () =>
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => setTimeout(warmOfflineCache, 2500))
      .catch(() => {});
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
}

/** Demande au service worker de garder en cache tout ce que la page a chargé (scripts, styles, polices, modèles IA). */
export function warmOfflineCache() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
  const send = () => {
    const urls = performance
      .getEntriesByType("resource")
      .map((e) => e.name)
      .filter((u) => u.startsWith(location.origin) && !u.includes("/api/"));
    navigator.serviceWorker.controller?.postMessage({ type: "cache-urls", urls: [...new Set([...urls, location.origin + location.pathname])] });
  };
  send();
  setTimeout(send, 4000); // les modules chargés à la demande (caméra, IA) arrivent un peu plus tard
}

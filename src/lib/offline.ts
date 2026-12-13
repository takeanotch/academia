"use client";

/** Service worker (cache de l'application) : la page du test se recharge même sans réseau. Production uniquement. */
export function registerOffline() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !import.meta.env.PROD) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => setTimeout(warmOfflineCache, 2500))
      .catch(() => {});
  });
}

/** Demande au service worker de garder en cache tout ce que la page a chargé (scripts, styles, polices, modèles IA). */
export function warmOfflineCache() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !import.meta.env.PROD) return;
  const send = () => {
    const urls = performance
      .getEntriesByType("resource")
      .map((e) => e.name)
      .filter((u) => u.startsWith(location.origin) && !u.includes("/api/"));
    navigator.serviceWorker.controller?.postMessage({ type: "cache-urls", urls: [...new Set([...urls, location.origin + "/index.html"])] });
  };
  send();
  setTimeout(send, 4000); // les modules chargés à la demande (caméra, IA) arrivent un peu plus tard
}

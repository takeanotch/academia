import { currentContext } from "./context";

/** Équivalent de `react.cache` côté serveur : résultat mémorisé pour la durée d'une requête (sans arguments). */
export function requestCache<T>(fn: () => Promise<T>): () => Promise<T> {
  return () => {
    const c = currentContext();
    if (!c) return fn();
    if (!c.memo.has(fn)) c.memo.set(fn, fn());
    return c.memo.get(fn) as Promise<T>;
  };
}

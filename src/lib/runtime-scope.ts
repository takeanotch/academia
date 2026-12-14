import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Portée d'une requête quand l'app tourne sur Cloudflare Workers.
 * Sur Workers, une connexion (socket) ne peut pas servir à deux requêtes : la base est ouverte par requête,
 * et les tâches « après la réponse » passent par ctx.waitUntil. Sous Node, aucune portée : rien ne change.
 */
export interface Scope {
  pending: Promise<unknown>[];
  data: Map<string, unknown>;
}
export const scope = new AsyncLocalStorage<Scope>();
export const currentScope = () => scope.getStore();

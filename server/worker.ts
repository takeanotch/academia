import { createApp } from "./app";
import { scope, type Scope } from "../src/lib/runtime-scope";

/**
 * Point d'entrée Cloudflare Workers.
 * Les fichiers de l'app React (dist/) sont servis directement par Cloudflare (voir wrangler.jsonc) ;
 * ce Worker ne reçoit que /api/*.
 */
interface Env {
  HYPERDRIVE?: { connectionString: string };
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  [k: string]: unknown;
}
interface Ctx {
  waitUntil(p: Promise<unknown>): void;
  passThroughOnException?(): void;
}

const app = createApp();

export default {
  async fetch(req: Request, env: Env, ctx: Ctx) {
    // Variables et secrets Cloudflare → process.env (le code existant lit process.env)
    for (const [k, v] of Object.entries(env)) if (typeof v === "string" && process.env[k] === undefined) process.env[k] = v;
    if (env.HYPERDRIVE?.connectionString) {
      process.env.DATABASE_URL = env.HYPERDRIVE.connectionString;
      process.env.DB_HYPERDRIVE = "1";
    }
    process.env.REALTIME_SSE = "off"; // plusieurs instances : Supabase Realtime prend le relais

    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/") && env.ASSETS) return env.ASSETS.fetch(req);

    const s: Scope = { pending: [], data: new Map() };
    const res = await scope.run(s, () => app.fetch(req, env, ctx as never));
    // Après la réponse : tâches différées, puis fermeture propre de la connexion à la base
    ctx.waitUntil(
      scope.run(s, async () => {
        await Promise.allSettled(s.pending);
        const sql = s.data.get("sql") as { end?: (o?: unknown) => Promise<void> } | undefined;
        await sql?.end?.({ timeout: 5 }).catch(() => {});
      })
    );
    return res;
  },
};

import { Hono } from "hono";
import { registerRoutes } from "./routes.gen";
import { metricsMiddleware } from "./metrics";

/** Application API, commune au serveur Node (server/index.ts) et à Cloudflare Workers (server/worker.ts). */
export function createApp() {
  const app = new Hono();
  app.get("/api/health", (c) => c.json({ ok: true }));
  app.use("/api/*", metricsMiddleware);
  registerRoutes(app);
  app.all("/api/*", (c) => c.json({ error: "Route introuvable" }, 404));
  app.onError((e, c) => {
    console.error("[server]", e);
    return c.json({ error: "Erreur serveur inattendue" }, 500);
  });
  return app;
}

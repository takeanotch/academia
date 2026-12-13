import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { existsSync } from "node:fs";
import { registerRoutes } from "./routes.gen";
import { ensureSchema } from "../src/lib/db";
import { metricsMiddleware } from "./metrics";

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true }));
app.use("/api/*", metricsMiddleware);
registerRoutes(app);
app.all("/api/*", (c) => c.json({ error: "Route introuvable" }, 404));

app.onError((e, c) => {
  console.error("[server]", e);
  return c.json({ error: "Erreur serveur inattendue" }, 500);
});

// Production : on sert l'application React compilée (dist/) avec repli sur index.html
if (existsSync("dist/index.html")) {
  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

if (!process.env.DATABASE_URL) {
  console.warn("[db] DATABASE_URL absent : vérifiez le fichier .env à la racine du projet");
} else {
  // Crée / met à jour le schéma Supabase et le compte admin au démarrage
  ensureSchema().catch((e) => console.error("[db] initialisation du schéma impossible :", (e as Error).message));
}

const port = Number(process.env.PORT || 3000);
serve({ fetch: app.fetch, port }, () => console.log(`Academia : API prête sur http://localhost:${port}`));

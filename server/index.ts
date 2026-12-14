import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { existsSync } from "node:fs";
import { createApp } from "./app";
import { ensureSchema } from "../src/lib/db";

/** Serveur Node (dev, VPS, Render…). Pour Cloudflare Workers, voir server/worker.ts. */
const app = createApp();

// Production : on sert l'application React compilée (dist/) avec repli sur index.html
if (existsSync("dist/index.html")) {
  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

if (!process.env.DATABASE_URL) {
  console.warn("[db] DATABASE_URL absent : vérifiez le fichier .env à la racine du projet");
} else {
  // Crée / met à jour le schéma et le compte admin au démarrage
  ensureSchema().catch((e) => console.error("[db] initialisation du schéma impossible :", (e as Error).message));
}

const port = Number(process.env.PORT || 3000);
serve({ fetch: app.fetch, port }, () => console.log(`Academia : API prête sur http://localhost:${port}`));

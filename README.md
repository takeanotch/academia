# Academia — Hono + React (Vite) + Supabase

Migration de l'ancienne version Next.js. La logique métier (`src/lib`), la base (schéma auto-créé dans Supabase),
les composants et les 42 pages sont conservés ; seul le « cadre » change.

| Avant (Next.js) | Maintenant |
|---|---|
| `src/app/api/**/route.ts` | `server/api/**/route.ts`, branchés sur **Hono** par `server/routes.gen.ts` |
| pages `src/app/**/page.tsx` | inchangées, routées par **React Router** (`src/router.tsx`, routes par fichiers) |
| layouts serveur `(app)` / `(auth)` | layouts React qui lisent `/api/session` |
| `middleware.ts` | contrôle de session dans `lib/api.ts` (API) et dans le layout `(app)` (pages, par rôle) |
| `next/link`, `next/navigation`, `next/dynamic` | `src/shims/*` (même API, au-dessus de React Router) |
| `next/headers`, `next/server` | `server/shims/*` (cookies par requête via AsyncLocalStorage) |
| `instrumentation.ts` | `ensureSchema()` appelé au démarrage dans `server/index.ts` |
| `app/manifest.ts` | `public/manifest.webmanifest` |

## Lancer

```bash
npm install          # (télécharge aussi les modèles MediaPipe via postinstall)
npm run dev          # API Hono :3000 + React :5173  → ouvrir http://localhost:5173
```

Production : `npm run build && npm start` → tout est servi sur http://localhost:3000.

Le fichier `.env` contient la base de test Supabase. Le schéma et le compte admin se créent automatiquement au premier démarrage.

## Ajouter une route API

Créer `server/api/<chemin>/route.ts` (exports `GET`, `POST`, `PATCH`, `DELETE` avec `route()` / `publicRoute()` comme avant),
puis `npm run gen:routes`. Les dossiers `[id]` deviennent `:id`.

## Notes

- Le flux temps réel `/api/live` (SSE) fonctionne tel quel sur Hono ; Supabase Realtime reste en secours.
- `vercel.json` supprimé : pour Vercel, déployer plutôt l'API sur un hébergeur Node (Railway, Render, VPS) ; le dossier `dist/` est servi par le même serveur.

## Charge du serveur et test de charge

- **Page admin « Charge du serveur »** (`/dashboard/monitoring`) : requêtes/s, latences (p50/p95/p99), erreurs, requêtes simultanées, temps de réponse de la base, retard du processus, tentatives en cours / sans nouvelles / déposées. Mesures en mémoire (`server/metrics.ts`), remises à zéro au redémarrage ou par le bouton.
- **Test de charge** : `npm run loadtest -- --students 600` (faux test créé automatiquement) ; la même chose est possible depuis la page, section « Test de charge » (voir l'en-tête de `scripts/loadtest.ts` pour les options). Nettoyage : `npm run loadtest:cleanup`.
- À surveiller sous charge : pool de la base (8 connexions par défaut), limites du plan Supabase, un seul processus Node.

## Déploiement sur Cloudflare Workers

Même code que le serveur Node : `server/worker.ts` (Workers) et `server/index.ts` (Node) partagent `server/app.ts`.

1. `npm install`, puis `npx wrangler login`
2. Base : `npx wrangler hyperdrive create academia-db --connection-string="postgres://…"`, puis coller l'id dans `wrangler.jsonc`
3. Secrets : `npx wrangler secret put AUTH_SECRET` (idem `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `ADMIN_*`, `RESEND_API_KEY` pour les e-mails)
4. `npm run deploy`

Cloudflare (Workers Builds) : commande de build `npm run build:worker`, commande de déploiement `npx wrangler deploy`, et variables de build `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Sur Workers : e-mails via Resend (SMTP indisponible), temps réel via Supabase Realtime, test de charge à lancer depuis le PC (`npm run loadtest -- --url https://…`).

## Fichiers sur Cloudflare R2 (sans Supabase)

`src/lib/storage.ts` parle à R2 via l'API S3 (signature faite à la main, aucune dépendance). Variables : voir `.env.example` (`R2_*`).
Copie des fichiers existants depuis Supabase : `npm run migrate:storage` (une fois). Sans variables Supabase, le temps réel se désactive et les pages se rafraîchissent seules (toutes les 30 s).

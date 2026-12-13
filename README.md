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

import { route } from "@/lib/api";
import { sql } from "@/lib/db";
import { resetMetrics, snapshot } from "../../../metrics";

/** Mesures du serveur et de la base, en direct (administrateur uniquement). */
export const GET = route(async () => {
  const snap = snapshot();

  // Santé de la base : temps de réponse + connexions ouvertes (si les droits le permettent)
  const t0 = performance.now();
  let ping: number | null = null;
  try {
    await sql`select 1`;
    ping = Math.round(performance.now() - t0);
  } catch {
    ping = null;
  }
  const conns = await sql`
    select count(*)::int as total, (count(*) filter (where state = 'active'))::int as active
    from pg_stat_activity where datname = current_database()`
    .then((r) => r[0] as { total: number; active: number })
    .catch(() => null);

  // Tests en cours (12 dernières heures)
  const att = await sql`
    select
      (count(*) filter (where status = 'in_progress'))::int as in_progress,
      (count(*) filter (where status = 'in_progress' and last_sync_at > now() - interval '5 minutes'))::int as synced_recently,
      (count(*) filter (where status = 'in_progress' and coalesce(last_sync_at, started_at) < now() - interval '6 minutes'))::int as silent,
      (count(*) filter (where submitted_at > now() - interval '1 minute'))::int as submitted_1m,
      (count(*) filter (where submitted_at > now() - interval '5 minutes'))::int as submitted_5m,
      (count(*) filter (where late_seconds > 0))::int as late,
      (count(*) filter (where client_copy_at is not null))::int as with_copy
    from exam_attempts where started_at > now() - interval '12 hours'`
    .then((r) => r[0])
    .catch(() => null);

  return { ...snap, db: { ping_ms: ping, connections: conns }, attempts: att };
}, ["admin"]);

/** Remet les compteurs à zéro (avant un test). */
export const POST = route(async () => {
  resetMetrics();
  return { ok: true };
}, ["admin"]);

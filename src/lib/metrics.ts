import "server-only";
import * as perfHooks from "node:perf_hooks";

/**
 * Mesures du serveur en mémoire (aucune base, aucun coût) : requêtes/s, latences, erreurs, requêtes en cours.
 * Alimentent la page « Charge du serveur » (admin). Fenêtre : 15 minutes, par tranches de 5 s.
 */
const STEP = 5; // secondes par tranche
const KEEP = 180; // 180 tranches = 15 min
const SAMPLES = 400; // latences gardées par tranche
const ROUTE_SAMPLES = 600;

interface Bucket {
  t: number;
  n: number;
  e4: number;
  e5: number;
  sum: number;
  max: number;
  lat: number[];
  peak: number;
}
interface RouteStat {
  n: number;
  e4: number;
  e5: number;
  sum: number;
  max: number;
  lat: number[];
}
interface Entry {
  at: number;
  route: string;
  status: number;
  ms: number;
  detail?: string;
}

let buckets: Bucket[] = [];
let routes = new Map<string, RouteStat>();
let errors: Entry[] = [];
let slow: Entry[] = [];
let inflight = 0;
let peakInflight = 0;
let startedAt = Date.now();
let total = 0;
// Retard du processus : disponible sous Node seulement (absent sur Cloudflare Workers)
type Histo = { percentile(p: number): number; max: number; reset(): void };
const loop: Histo = (() => {
  try {
    const h = (perfHooks as unknown as { monitorEventLoopDelay?: (o: { resolution: number }) => Histo & { enable(): void } }).monitorEventLoopDelay?.({ resolution: 20 });
    if (h) {
      h.enable();
      return h;
    }
  } catch {}
  return { percentile: () => 0, max: 0, reset: () => {} };
})();

const percentile = (arr: number[], p: number) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};
const normalize = (path: string) =>
  path
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id")
    .replace(/\/\d+(?=\/|$)/g, "/:n");

function bucketFor(now: number) {
  const t = Math.floor(now / 1000 / STEP) * STEP;
  let b = buckets[buckets.length - 1];
  if (!b || b.t !== t) {
    b = { t, n: 0, e4: 0, e5: 0, sum: 0, max: 0, lat: [], peak: inflight };
    buckets.push(b);
    if (buckets.length > KEEP) buckets = buckets.slice(-KEEP);
  }
  return b;
}

function push(list: Entry[], e: Entry, max = 40) {
  list.unshift(e);
  if (list.length > max) list.length = max;
}

function record(method: string, path: string, status: number, ms: number, detail?: string) {
  const now = Date.now();
  const b = bucketFor(now);
  b.n++;
  total++;
  b.sum += ms;
  b.max = Math.max(b.max, ms);
  if (b.lat.length < SAMPLES) b.lat.push(ms);
  else b.lat[Math.floor(Math.random() * SAMPLES)] = ms;
  if (status >= 500) b.e5++;
  else if (status >= 400) b.e4++;

  const key = `${method} ${normalize(path)}`;
  let r = routes.get(key);
  if (!r) routes.set(key, (r = { n: 0, e4: 0, e5: 0, sum: 0, max: 0, lat: [] }));
  r.n++;
  r.sum += ms;
  r.max = Math.max(r.max, ms);
  if (r.lat.length < ROUTE_SAMPLES) r.lat.push(ms);
  else r.lat[Math.floor(Math.random() * ROUTE_SAMPLES)] = ms;
  if (status >= 500) r.e5++;
  else if (status >= 400) r.e4++;

  if (status >= 500 || status === 408 || status === 429) push(errors, { at: now, route: key, status, ms, detail });
  if (ms > 1500) push(slow, { at: now, route: key, status, ms });
}

/** Mesure une requête /api (appelé par route() dans lib/api.ts ; le flux temps réel /api/live est ignoré). */
export async function measure(method: string, path: string, run: () => Promise<Response>): Promise<Response> {
  if (path === "/api/live" || path === "/api/health") return run();
  const t0 = performance.now();
  inflight++;
  if (inflight > peakInflight) peakInflight = inflight;
  const b = bucketFor(Date.now());
  if (inflight > b.peak) b.peak = inflight;
  let status = 500;
  let detail: string | undefined;
  try {
    const res = await run();
    status = res.status;
    return res;
  } catch (e) {
    detail = String((e as Error)?.message || e).slice(0, 200);
    throw e;
  } finally {
    inflight--;
    record(method, path, status, performance.now() - t0, detail);
  }
}

export function snapshot() {
  const now = Date.now();
  const nowT = Math.floor(now / 1000 / STEP) * STEP;
  const series = [];
  for (let i = KEEP - 1; i >= 0; i--) {
    const t = nowT - i * STEP;
    const b = buckets.find((x) => x.t === t);
    series.push({
      t: t * 1000,
      rps: b ? +(b.n / STEP).toFixed(2) : 0,
      p50: b ? Math.round(percentile(b.lat, 50)) : 0,
      p95: b ? Math.round(percentile(b.lat, 95)) : 0,
      errors: b ? b.e5 : 0,
      inflight: b ? b.peak : 0,
    });
  }
  const recent = buckets.filter((b) => b.t >= nowT - 60);
  const lat60 = recent.flatMap((b) => b.lat);
  const n60 = recent.reduce((s, b) => s + b.n, 0);
  const last10 = buckets.filter((b) => b.t >= nowT - 10).reduce((s, b) => s + b.n, 0);
  let mem = { rss: 0, heapUsed: 0 };
  try {
    mem = process.memoryUsage();
  } catch {}
  return {
    now,
    uptime_s: Math.round((now - startedAt) / 1000),
    since: startedAt,
    total,
    inflight,
    peak_inflight: peakInflight,
    rps_10s: +(last10 / 10).toFixed(2),
    rps_60s: +(n60 / 60).toFixed(2),
    p50_60s: Math.round(percentile(lat60, 50)),
    p95_60s: Math.round(percentile(lat60, 95)),
    p99_60s: Math.round(percentile(lat60, 99)),
    errors5_60s: recent.reduce((s, b) => s + b.e5, 0),
    errors4_60s: recent.reduce((s, b) => s + b.e4, 0),
    loop_lag_p99_ms: +(loop.percentile(99) / 1e6).toFixed(1),
    loop_lag_max_ms: +(loop.max / 1e6).toFixed(1),
    memory_mb: { rss: Math.round(mem.rss / 1048576), heap: Math.round(mem.heapUsed / 1048576) },
    series,
    routes: [...routes.entries()]
      .map(([route, r]) => ({ route, n: r.n, e4: r.e4, e5: r.e5, avg: Math.round(r.sum / r.n), p50: Math.round(percentile(r.lat, 50)), p95: Math.round(percentile(r.lat, 95)), max: Math.round(r.max) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 40),
    errors,
    slow,
  };
}

export function resetMetrics() {
  buckets = [];
  routes = new Map();
  errors = [];
  slow = [];
  peakInflight = inflight;
  total = 0;
  startedAt = Date.now();
  loop.reset();
}

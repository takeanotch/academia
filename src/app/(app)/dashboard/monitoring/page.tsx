"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, AlertTriangle, Database, RotateCcw, Server, Timer, Users } from "lucide-react";
import { Card, CardHeader, Kpis, PageHeader } from "@/components/ui/layout";
import { Button } from "@/components/ui/button";
import { Badge, PageLoader } from "@/components/ui/feedback";
import { AreaChart } from "@/components/ui/charts";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { LoadTestPanel } from "@/components/admin/loadtest-panel";

interface Metrics {
  now: number;
  uptime_s: number;
  total: number;
  inflight: number;
  peak_inflight: number;
  rps_10s: number;
  rps_60s: number;
  p50_60s: number;
  p95_60s: number;
  p99_60s: number;
  errors5_60s: number;
  errors4_60s: number;
  loop_lag_p99_ms: number;
  loop_lag_max_ms: number;
  memory_mb: { rss: number; heap: number };
  series: { t: number; rps: number; p50: number; p95: number; errors: number; inflight: number }[];
  routes: { route: string; n: number; e4: number; e5: number; avg: number; p50: number; p95: number; max: number }[];
  errors: { at: number; route: string; status: number; ms: number; detail?: string }[];
  slow: { at: number; route: string; status: number; ms: number }[];
  db: { ping_ms: number | null; connections: { total: number; active: number } | null };
  attempts: { in_progress: number; synced_recently: number; silent: number; submitted_1m: number; submitted_5m: number; late: number; with_copy: number } | null;
}

const hhmmss = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const dur = (s: number) => (s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`);
const msTone = (ms: number, warn: number, bad: number) => (ms >= bad ? "red" : ms >= warn ? "amber" : "green");

export default function MonitoringPage() {
  const toast = useToast();
  const [m, setM] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setM(await api<Metrics>("/api/admin/metrics", { timeout: 8000 }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
    if (paused) return;
    const t = setInterval(() => !document.hidden && void load(), 2000);
    return () => clearInterval(t);
  }, [load, paused]);

  const reset = async () => {
    try {
      await api("/api/admin/metrics", { method: "POST" });
      toast.success("Compteurs remis à zéro");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (!m) return error ? <Card className="p-6 text-sm text-red-600">{error}</Card> : <PageLoader />;

  // 10 dernières minutes (120 tranches de 5 s)
  const s = m.series.slice(-120);
  const labels = s.map((x) => hhmmss(x.t));
  const at = m.attempts;

  return (
    <>
      <PageHeader
        title="Charge du serveur"
        description={`En direct (toutes les 2 s) · serveur actif depuis ${dur(m.uptime_s)} · ${m.total.toLocaleString("fr-FR")} requêtes mesurées`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setPaused((p) => !p)}>
              {paused ? "Reprendre" : "Pause"}
            </Button>
            <Button size="sm" variant="secondary" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Remettre à zéro
            </Button>
          </div>
        }
      />

      {error && <p className="mb-3 text-sm text-amber-600">Mesure impossible pour l’instant : {error}</p>}

      <Card className="mb-4 p-4">
        <Kpis
          items={[
            { label: "Requêtes / s", icon: <Activity className="h-4 w-4" />, value: m.rps_10s.toFixed(1), sub: `moy. 60 s : ${m.rps_60s.toFixed(1)}` },
            { label: "Latence p95 (60 s)", icon: <Timer className="h-4 w-4" />, value: `${m.p95_60s} ms`, sub: `p50 ${m.p50_60s} · p99 ${m.p99_60s} ms`, tone: msTone(m.p95_60s, 800, 2500) },
            { label: "Erreurs serveur (60 s)", icon: <AlertTriangle className="h-4 w-4" />, value: m.errors5_60s, sub: `${m.errors4_60s} erreurs 4xx`, tone: m.errors5_60s > 0 ? "red" : "green" },
            { label: "Requêtes en cours", icon: <Server className="h-4 w-4" />, value: m.inflight, sub: `pic : ${m.peak_inflight}`, tone: m.inflight > 50 ? "amber" : "default" },
            { label: "Base : réponse", icon: <Database className="h-4 w-4" />, value: m.db.ping_ms === null ? "—" : `${m.db.ping_ms} ms`, sub: m.db.connections ? `${m.db.connections.active} actives / ${m.db.connections.total} connexions` : "connexions : n/d", tone: m.db.ping_ms === null ? "red" : msTone(m.db.ping_ms, 150, 600) },
            { label: "Retard du processus (p99)", value: `${m.loop_lag_p99_ms} ms`, sub: `max ${m.loop_lag_max_ms} ms · RAM ${m.memory_mb.rss} Mo`, tone: msTone(m.loop_lag_p99_ms, 80, 250) },
          ]}
        />
      </Card>

      <Card className="mb-4">
        <CardHeader title="Tests en cours" description="Tentatives des 12 dernières heures" />
        <div className="grid grid-cols-2 gap-3 p-4 pt-0 sm:grid-cols-3 lg:grid-cols-6">
          <Stat icon={<Users className="h-4 w-4" />} label="En cours" value={at?.in_progress ?? "—"} />
          <Stat label="Copie de secours < 5 min" value={at?.synced_recently ?? "—"} tone="green" />
          <Stat label="Sans nouvelles > 6 min" value={at?.silent ?? "—"} tone={at && at.silent > 0 ? "amber" : undefined} hint="Hors ligne ou connexion très faible" />
          <Stat label="Déposés (1 min)" value={at?.submitted_1m ?? "—"} />
          <Stat label="Déposés (5 min)" value={at?.submitted_5m ?? "—"} />
          <Stat label="Copies en retard" value={at?.late ?? "—"} tone={at && at.late > 0 ? "amber" : undefined} />
        </div>
      </Card>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Requêtes par seconde" description="10 dernières minutes" />
          <div className="p-4 pt-0">
            <AreaChart labels={labels} height={200} format={(v) => v.toFixed(1)} series={[{ name: "Requêtes/s", values: s.map((x) => x.rps), color: "#3b82f6" }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Latence (ms)" description="Médiane et p95 par tranche de 5 s" />
          <div className="p-4 pt-0">
            <AreaChart
              labels={labels}
              height={200}
              format={(v) => `${Math.round(v)} ms`}
              series={[
                { name: "p95", values: s.map((x) => x.p95), color: "#f59e0b" },
                { name: "médiane", values: s.map((x) => x.p50), color: "#10b981" },
              ]}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Requêtes simultanées" description="Pic par tranche de 5 s" />
          <div className="p-4 pt-0">
            <AreaChart labels={labels} height={180} series={[{ name: "En cours", values: s.map((x) => x.inflight), color: "#8b5cf6" }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Erreurs serveur (5xx)" description="Par tranche de 5 s" />
          <div className="p-4 pt-0">
            <AreaChart labels={labels} height={180} series={[{ name: "Erreurs", values: s.map((x) => x.errors), color: "#ef4444" }]} />
          </div>
        </Card>
      </div>

      <Card className="mb-4">
        <CardHeader title="Routes les plus sollicitées" description="Depuis la dernière remise à zéro" />
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-medium">Route</th>
                <th className="px-2 text-right font-medium">Requêtes</th>
                <th className="px-2 text-right font-medium">Moy.</th>
                <th className="px-2 text-right font-medium">p50</th>
                <th className="px-2 text-right font-medium">p95</th>
                <th className="px-2 text-right font-medium">Max</th>
                <th className="px-2 text-right font-medium">4xx</th>
                <th className="pl-2 text-right font-medium">5xx</th>
              </tr>
            </thead>
            <tbody>
              {m.routes.map((r) => (
                <tr key={r.route} className="border-b border-line/60 last:border-0">
                  <td className="py-1.5 pr-3 font-mono text-xs">{r.route}</td>
                  <td className="px-2 text-right tabular-nums">{r.n}</td>
                  <td className="px-2 text-right tabular-nums">{r.avg} ms</td>
                  <td className="px-2 text-right tabular-nums">{r.p50} ms</td>
                  <td className={cn("px-2 text-right tabular-nums", r.p95 > 2500 ? "font-semibold text-red-600" : r.p95 > 800 ? "text-amber-600" : "")}>{r.p95} ms</td>
                  <td className="px-2 text-right tabular-nums">{r.max} ms</td>
                  <td className="px-2 text-right tabular-nums">{r.e4 || ""}</td>
                  <td className={cn("pl-2 text-right tabular-nums", r.e5 ? "font-semibold text-red-600" : "")}>{r.e5 || ""}</td>
                </tr>
              ))}
              {!m.routes.length && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-muted">
                    Aucune requête mesurée pour l’instant.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Erreurs récentes" description="5xx, délais dépassés, trop de requêtes" />
          <ul className="divide-y divide-line/60 px-4 pb-4 text-sm">
            {m.errors.length === 0 && <li className="py-4 text-center text-muted">Aucune erreur.</li>}
            {m.errors.slice(0, 15).map((e, i) => (
              <li key={i} className="py-2">
                <div className="flex items-center gap-2">
                  <Badge tone="red">{e.status}</Badge>
                  <span className="font-mono text-xs">{e.route}</span>
                  <span className="ml-auto text-xs text-muted">{hhmmss(e.at)}</span>
                </div>
                {e.detail && <p className="mt-1 truncate text-xs text-muted">{e.detail}</p>}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Requêtes lentes" description="Plus de 1,5 s" />
          <ul className="divide-y divide-line/60 px-4 pb-4 text-sm">
            {m.slow.length === 0 && <li className="py-4 text-center text-muted">Aucune requête lente.</li>}
            {m.slow.slice(0, 15).map((e, i) => (
              <li key={i} className="flex items-center gap-2 py-2">
                <Badge tone="amber">{Math.round(e.ms)} ms</Badge>
                <span className="font-mono text-xs">{e.route}</span>
                <span className="ml-auto text-xs text-muted">{hhmmss(e.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <LoadTestPanel />
    </>
  );
}

function Stat({ label, value, tone, hint, icon }: { label: string; value: React.ReactNode; tone?: "green" | "amber"; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line p-3" title={hint}>
      <div className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        {label}
      </div>
      <div className={cn("mt-1 text-2xl font-semibold tabular-nums", tone === "green" && "text-success-600 dark:text-success-400", tone === "amber" && "text-amber-600 dark:text-amber-400")}>{value}</div>
    </div>
  );
}

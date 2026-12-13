"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FlaskConical, Play, Square } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/layout";
import { Button } from "@/components/ui/button";
import { Badge, Progress } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

interface LoadState {
  status: "idle" | "preparing" | "running" | "cleaning" | "finished" | "error";
  started_at: number | null;
  ended_at: number | null;
  message: string;
  total: number;
  started: number;
  done: number;
  failed: number;
  errors: string[];
  stats: { name: string; n: number; p50: number; p95: number; p99: number; max: number; codes: Record<string, number> }[];
}

const SCENARIOS = {
  rapide: { label: "Rapide (≈ 1,5 min)", ramp: 15, duration: 45, sync: 15, spread: 10, hint: "Pour vérifier que tout fonctionne" },
  realiste: { label: "Réaliste (≈ 4 min)", ramp: 30, duration: 180, sync: 60, spread: 20, hint: "Arrivées étalées, dépôts étalés de 20 s" },
  pire: { label: "Pire cas", ramp: 5, duration: 60, sync: 15, spread: 0, hint: "Tous arrivent puis déposent en même temps" },
} as const;

export function LoadTestPanel() {
  const toast = useToast();
  const [st, setSt] = useState<LoadState | null>(null);
  const [real, setReal] = useState(0);
  const [n, setN] = useState(100);
  const [sc, setSc] = useState<keyof typeof SCENARIOS>("realiste");
  const busy = st ? ["preparing", "running", "cleaning"].includes(st.status) : false;
  const loading = useRef(false);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      const r = await api<{ state: LoadState; real_students: number }>("/api/admin/loadtest", { timeout: 8000 });
      setSt(r.state);
      setReal(r.real_students);
    } catch {
      /* ignoré : la page de mesures affiche déjà l'erreur */
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => !document.hidden && void load(), busy ? 1500 : 5000);
    return () => clearInterval(t);
  }, [load, busy]);

  const start = async () => {
    const s = SCENARIOS[sc];
    try {
      await api("/api/admin/loadtest", { method: "POST", body: { students: n, ramp: s.ramp, duration: s.duration, sync: s.sync, spread: s.spread } });
      toast.success("Test de charge lancé", "Regardez les graphiques ci-dessus.");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const stop = async () => {
    try {
      await api("/api/admin/loadtest", { method: "DELETE" });
      toast.info("Arrêt demandé");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const pctDone = st && st.total ? Math.round(((st.done + st.failed) / st.total) * 100) : 0;
  const bad = st?.stats.some((r) => Object.keys(r.codes).some((c) => c !== "200")) ?? false;

  return (
    <Card>
      <CardHeader
        title="Test de charge (faux test, faux étudiants)"
        icon={<FlaskConical className="h-4 w-4" />}
        description="Crée un test de démonstration et de faux comptes, les fait passer le test, puis supprime tout. Vos vrais étudiants ne sont pas touchés."
      />
      <div className="space-y-4 p-4 pt-0">
        {!busy && (
          <>
            <div>
              <div className="mb-1.5 text-xs font-medium text-muted">Nombre d’étudiants simulés</div>
              <div className="flex flex-wrap items-center gap-2">
                {[50, 100, 300, 600, 1000].map((v) => (
                  <Button key={v} size="sm" variant={n === v ? "primary" : "secondary"} onClick={() => setN(v)}>
                    {v}
                  </Button>
                ))}
                {real > 0 && (
                  <Button size="sm" variant={n === real ? "primary" : "secondary"} onClick={() => setN(Math.min(real, 3000))}>
                    Autant que mes étudiants ({real})
                  </Button>
                )}
                <Input type="number" min={1} max={3000} value={n} onChange={(e) => setN(Math.max(1, Math.min(3000, Number(e.target.value) || 1)))} className="w-24" />
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-medium text-muted">Scénario</div>
              <div className="grid gap-2 sm:grid-cols-3">
                {(Object.keys(SCENARIOS) as (keyof typeof SCENARIOS)[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSc(k)}
                    className={cn("rounded-xl border p-3 text-left text-sm transition", sc === k ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10" : "border-line hover:bg-hover")}
                  >
                    <div className="font-medium">{SCENARIOS[k].label}</div>
                    <div className="mt-0.5 text-xs text-muted">{SCENARIOS[k].hint}</div>
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={start} icon={<Play className="h-4 w-4" />}>
              Lancer avec {n} étudiants
            </Button>
          </>
        )}

        {st && st.status !== "idle" && (
          <div className="space-y-3 rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={st.status === "error" ? "red" : st.status === "finished" ? "green" : "blue"} dot>
                {{ preparing: "Préparation", running: "En cours", cleaning: "Nettoyage", finished: "Terminé", error: "Erreur", idle: "" }[st.status]}
              </Badge>
              <span className="text-muted">{st.message}</span>
              {busy && (
                <Button size="sm" variant="secondary" className="ml-auto" onClick={stop} icon={<Square className="h-3.5 w-3.5" />}>
                  Arrêter
                </Button>
              )}
            </div>
            <Progress value={pctDone} tone={st.failed ? "amber" : "green"} />
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <Mini label="Démarrés" value={`${st.started} / ${st.total}`} />
              <Mini label="Copies déposées" value={st.done} />
              <Mini label="Échecs" value={st.failed} bad={st.failed > 0} />
              <Mini label="Durée" value={`${Math.round(((st.ended_at ?? Date.now()) - (st.started_at ?? Date.now())) / 1000)} s`} />
            </div>
            {st.errors.length > 0 && (
              <ul className="space-y-0.5 text-xs text-red-600">
                {st.errors.map((e, i) => (
                  <li key={i}>✗ {e}</li>
                ))}
              </ul>
            )}
            {st.stats.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="text-xs text-muted">
                    <tr className="border-b border-line">
                      <th className="py-1.5 pr-3 font-medium">Étape</th>
                      <th className="px-2 text-right font-medium">n</th>
                      <th className="px-2 text-right font-medium">p50</th>
                      <th className="px-2 text-right font-medium">p95</th>
                      <th className="px-2 text-right font-medium">max</th>
                      <th className="pl-2 font-medium">Codes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {st.stats.map((r) => (
                      <tr key={r.name} className="border-b border-line/60 last:border-0">
                        <td className="py-1.5 pr-3 font-mono text-xs">{r.name}</td>
                        <td className="px-2 text-right tabular-nums">{r.n}</td>
                        <td className="px-2 text-right tabular-nums">{r.p50} ms</td>
                        <td className={cn("px-2 text-right tabular-nums", r.p95 > 2500 ? "font-semibold text-red-600" : r.p95 > 800 ? "text-amber-600" : "")}>{r.p95} ms</td>
                        <td className="px-2 text-right tabular-nums">{r.max} ms</td>
                        <td className="pl-2 text-xs">
                          {Object.entries(r.codes).map(([c, k]) => (
                            <span key={c} className={cn("mr-2", c === "200" ? "text-success-600" : "font-semibold text-red-600")}>
                              {c}×{k}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {st.status === "finished" && (
              <p className={cn("text-sm font-medium", bad || st.failed ? "text-amber-600" : "text-success-600")}>
                {bad || st.failed ? "Des erreurs ou délais sont apparus : le serveur approche de sa limite à ce nombre d’étudiants." : "Aucune erreur : le serveur a tenu cette charge."}
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

function Mini({ label, value, bad }: { label: string; value: React.ReactNode; bad?: boolean }) {
  return (
    <div className="rounded-lg bg-hover px-3 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div className={cn("text-lg font-semibold tabular-nums", bad && "text-red-600")}>{value}</div>
    </div>
  );
}

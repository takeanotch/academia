"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "@/lib/navigation";
import { ArrowLeft, CalendarClock, Clock, Download, ListChecks, Play, ShieldCheck, Timer } from "lucide-react";
import { PageHeader } from "@/components/ui/layout";
import { Badge, PageLoader } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUser } from "@/components/shell/app-shell";
import { api } from "@/lib/client";
import { countdown, fmtDateTime, fmtScore } from "@/lib/utils";

type Detail = {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  starts_at: string | null;
  ends_at: string | null;
  duration_minutes: number | null;
  max_attempts: number;
  settings: Record<string, unknown>;
  course_code: string;
  course_name: string;
  questions_count: number;
  total_points: number;
  availability: "open" | "upcoming" | "closed";
  attempts: { id: string; attempt_no: number; status: string; started_at: string; submitted_at: string | null; score: number | null; max_score: number | null }[];
  attachments: { id: string; title: string; file_name: string }[];
};

const STATUS: Record<string, string> = { in_progress: "En cours", submitted: "Déposée", pending_review: "En attente de correction", graded: "Corrigée" };

export default function StudentExam({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const me = useUser();
  const { data: e } = useQuery<Detail>(`/api/exams/${id}`, { live: ["exams", "attempts"], when: (s) => s.scope !== "attempts" || !!s.user_ids?.includes(me.id) });
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    try {
      const r = await api<{ attempt_id: string }>(`/api/exams/${id}/start`, { method: "POST" });
      router.push(`/take/${r.attempt_id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  };

  if (!e) return <PageLoader label="Chargement du test…" />;
  const inProg = e.attempts.find((a) => a.status === "in_progress");
  const canStart = e.availability === "open" && (inProg || e.attempts.length < e.max_attempts);
  const rules = Object.entries(e.settings || {}).filter(([k, v]) => v === true && !["one_question_per_page", "lock_navigation"].includes(k)).length;

  return (
    <>
      <PageHeader
        title={e.title}
        description={`${e.course_code} — ${e.course_name}`}
        actions={
          <Link href="/student/exams">
            <Button size="sm" variant="ghost" icon={<ArrowLeft className="h-4 w-4" />}>
              Mes tests
            </Button>
          </Link>
        }
      />
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          <section>
            <div className="flex flex-wrap gap-2">
              <Badge tone="blue">
                <ListChecks className="h-3 w-3" /> {e.questions_count} questions
              </Badge>
              <Badge tone="navy">{fmtScore(e.total_points)} points</Badge>
              {e.duration_minutes && (
                <Badge tone="purple">
                  <Timer className="h-3 w-3" /> {e.duration_minutes} min
                </Badge>
              )}
              {rules > 0 && (
                <Badge tone="amber">
                  <ShieldCheck className="h-3 w-3" /> Surveillance active
                </Badge>
              )}
            </div>
            {e.description && <p className="mt-4 text-sm text-muted">{e.description}</p>}
            {e.instructions && <div className="mt-4 whitespace-pre-wrap rounded-xl bg-subtle p-4 text-sm leading-relaxed">{e.instructions}</div>}
            <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2 text-muted">
                <CalendarClock className="h-4 w-4" /> Ouverture : <b className="text-fg">{e.starts_at ? fmtDateTime(e.starts_at) : "immédiate"}</b>
              </div>
              <div className="flex items-center gap-2 text-muted">
                <Clock className="h-4 w-4" /> Fermeture : <b className="text-fg">{e.ends_at ? fmtDateTime(e.ends_at) : "aucune"}</b>
              </div>
            </div>
            <div className="mt-8">
              {canStart ? (
                <Button variant="primary" size="lg" loading={busy} onClick={start} icon={<Play className="h-4 w-4" />}>
                  {inProg ? "Reprendre le test" : "Commencer le test"}
                </Button>
              ) : e.availability === "upcoming" ? (
                <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                  Ce test ouvre dans <b>{countdown(e.starts_at)}</b>.
                </p>
              ) : e.availability === "closed" ? (
                <p className="rounded-xl bg-subtle px-4 py-3 text-sm text-muted">Ce test est fermé.</p>
              ) : (
                <p className="rounded-xl bg-subtle px-4 py-3 text-sm text-muted">Vous avez utilisé toutes vos tentatives.</p>
              )}
            </div>
          </section>
          {e.attachments.length > 0 && (
            <section className="border-t border-line pt-6">
              <h2 className="text-sm font-semibold">Documents du test</h2>
              <ul className="mt-2 divide-y divide-line">
                {e.attachments.map((d) => (
                  <li key={d.id}>
                    <a href={`/api/documents/${d.id}/download`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 text-sm hover:bg-subtle">
                      <Download className="h-4 w-4 text-accent" /> {d.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <section className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <h2 className="text-sm font-semibold">
            Mes tentatives <span className="font-normal text-muted">{e.attempts.length} / {e.max_attempts}</span>
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {e.attempts.map((a) => (
              <li key={a.id}>
                <Link href={`/take/${a.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-subtle">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">Tentative {a.attempt_no}</div>
                    <div className="text-xs text-muted">{fmtDateTime(a.submitted_at || a.started_at)}</div>
                    {a.status !== "in_progress" && <div className="mt-0.5 text-xs font-medium text-accent">Voir ma cote →</div>}
                  </div>
                  {a.score != null ? (
                    <b className="tabular">
                      {fmtScore(a.score)}/{fmtScore(a.max_score)}
                    </b>
                  ) : (
                    <Badge tone={a.status === "in_progress" ? "blue" : "gray"}>{STATUS[a.status]}</Badge>
                  )}
                </Link>
              </li>
            ))}
            {!e.attempts.length && <li className="py-8 text-center text-sm text-muted">Aucune tentative</li>}
          </ul>
        </section>
      </div>
    </>
  );
}

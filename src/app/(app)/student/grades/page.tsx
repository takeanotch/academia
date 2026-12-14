"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, ChevronRight, Laptop } from "lucide-react";
import { Card, PageHeader } from "@/components/ui/layout";
import { Tabs } from "@/components/ui/tabs";
import { Badge, EmptyState, Loader } from "@/components/ui/feedback";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { useQuery } from "@/hooks/use-query";
import { useUser } from "@/components/shell/app-shell";
import { cn, fmtDate, fmtScore, pct, relTime, scoreTone } from "@/lib/utils";

type Item = {
  course_id: string;
  /** « assessment » : évaluation (TD, TP, interro, examen…) · « exam » : test passé sur l'app. */
  kind: "assessment" | "exam";
  exam_id?: string;
  /** graded · none (pas encore coté) · pending_review (en correction) · hidden (note non publiée par l'enseignant) */
  state: "graded" | "none" | "pending_review" | "hidden";
  assessment_id: string;
  number: number;
  max_score: number;
  weight: number;
  held_on: string | null;
  label: string;
  category_name: string;
  category_code: string;
  category_color: string;
  score: number | null;
  is_absent: boolean | null;
  comment: string | null;
  updated_at: string | null;
  source: string | null;
  class_avg: number | null;
};
type CourseGrades = { id: string; code: string; name: string; color: string; credits: number | null; semester: string | null; items: Item[] };

export default function MyGrades() {
  const me = useUser();
  const { data, loading } = useQuery<CourseGrades[]>("/api/me/grades", {
    live: ["grades", "assessments", "attempts", "exams"],
    when: (s) => s.scope !== "grades" || !s.user_ids || s.user_ids.includes(me.id),
  });
  const [view, setView] = useState<"cards" | "table">("cards");

  const flat = useMemo(() => (data || []).flatMap((c) => c.items.map((i) => ({ ...i, course_code: c.code, course_name: c.name }))), [data]);

  const columns: Column<(typeof flat)[number]>[] = [
    { id: "course", header: "Cours", accessor: (r) => r.course_code, filter: "select", cell: (r) => <span className="font-mono text-[13px]">{r.course_code}</span> },
    { id: "label", header: "Évaluation", accessor: (r) => r.label, hideable: false },
    { id: "type", header: "Type", accessor: (r) => r.category_name, filter: "select" },
    {
      id: "score",
      header: "Cote",
      accessor: (r) => r.score,
      filter: "number",
      align: "right",
      cell: (r) =>
        r.is_absent ? (
          <Badge tone="amber">Absent</Badge>
        ) : r.state === "pending_review" ? (
          <Badge tone="amber">En correction</Badge>
        ) : r.state === "hidden" ? (
          <span className="text-faint">non publiée</span>
        ) : r.score == null ? (
          <span className="text-faint">en attente</span>
        ) : (
          <b className={cn("tabular", scoreTone(pct(r.score, r.max_score)))}>
            {fmtScore(r.score)} <span className="font-normal text-muted">/ {fmtScore(r.max_score)}</span>
          </b>
        ),
      exportValue: (r) => (r.is_absent ? "ABS" : r.score ?? ""),
    },
    { id: "max", header: "Maxima", accessor: (r) => Number(r.max_score), filter: "number", align: "right", hidden: true },
    { id: "date", header: "Date", accessor: (r) => r.held_on || r.updated_at, filter: "date", cell: (r) => fmtDate(r.held_on || r.updated_at) },
  ];

  return (
    <>
      <PageHeader
        title="Mes cotes"
        description="Les cotes apparaissent ici dès qu'elles sont publiées par vos enseignants — en temps réel."
        actions={
          <Tabs
            variant="segmented"
            value={view}
            onChange={setView}
            items={[
              { value: "cards", label: "Par cours" },
              { value: "table", label: "Tableau" },
            ]}
          />
        }
      />
      {loading && !data ? (
        <Loader label="Chargement de vos cotes…" />
      ) : !data?.length ? (
        <Card>
          <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="Aucun cours" description="Vous n'êtes inscrit à aucun cours pour l'instant." />
        </Card>
      ) : view === "table" ? (
        <DataTable id="my-grades" data={flat} columns={columns} rowKey={(r) => r.assessment_id} quickFilters={["course", "type"]} exportName="mes-cotes" selectable={false} />
      ) : (
        <>
          <Summary data={data} />
          {data.length > 1 && (
            <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              {data.map((c) => (
                <a
                  key={c.id}
                  href={`#cours-${c.id}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium hover:bg-hover"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                  {c.code}
                  <span className="text-xs font-normal text-muted">{c.items.filter((i) => i.state === "graded" && (i.score != null || i.is_absent)).length}</span>
                </a>
              ))}
            </div>
          )}
          <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-2">
            {data.map((c) => (
              <Card key={c.id} id={`cours-${c.id}`} className="scroll-mt-20 overflow-hidden">
                <div className="flex items-center gap-3 border-b border-line px-4 py-3.5 sm:px-5" style={{ background: `linear-gradient(90deg, ${c.color}1f, transparent 70%)` }}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-bold text-white" style={{ background: c.color }}>
                    {c.code.slice(0, 4)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 font-semibold leading-tight">{c.name}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {c.code}
                      {c.semester ? ` · ${c.semester}` : ""}
                    </div>
                  </div>
                  {/* Pas de total : chaque cote est affichée séparément */}
                  <span className="shrink-0 rounded-full bg-hover px-2.5 py-1 text-xs font-medium text-muted">
                    {c.items.length} éval.
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {c.items.map((i) => (
                    <GradeRow key={i.assessment_id} i={i} />
                  ))}
                  {!c.items.length && <li className="px-5 py-8 text-center text-sm text-muted">Aucune cote pour l&apos;instant</li>}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}


/** Bandeau de synthèse (sans moyenne ni total : chaque cote reste lue séparément). */
function Summary({ data }: { data: CourseGrades[] }) {
  const all = data.flatMap((c) => c.items);
  const graded = all.filter((i) => i.state === "graded" && (i.score != null || i.is_absent)).length;
  const review = all.filter((i) => i.state === "pending_review").length;
  const waiting = all.filter((i) => i.state === "none" || (i.state === "graded" && i.score == null && !i.is_absent)).length;
  const fresh = all.filter((i) => i.updated_at && Date.now() - new Date(i.updated_at).getTime() < 3 * 864e5 && i.score != null).length;
  const stats = [
    { label: "Cotes publiées", value: graded, tone: "text-fg" },
    { label: "Nouvelles (3 j)", value: fresh, tone: fresh ? "text-success-600 dark:text-success-400" : "text-fg" },
    { label: "En correction", value: review, tone: review ? "text-amber-600 dark:text-amber-400" : "text-fg" },
    { label: "À venir", value: waiting, tone: "text-muted" },
  ];
  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-line bg-surface px-4 py-3">
          <div className={cn("text-2xl font-semibold tabular", s.tone)}>{s.value}</div>
          <div className="mt-0.5 text-xs text-muted">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

/** Une cote : libellé et contexte à gauche, cote bien lisible à droite, barre de progression dessous. */
function GradeRow({ i }: { i: Item }) {
  const ip = pct(i.score, i.max_score);
  const avgP = pct(i.class_avg, i.max_score);
  const fresh = i.updated_at && Date.now() - new Date(i.updated_at).getTime() < 3 * 864e5 && i.score != null;
  const shown = i.state === "graded" && !i.is_absent && i.score != null;
  const bar = ip == null ? "bg-line" : ip < 50 ? "bg-red-500" : ip < 60 ? "bg-amber-500" : "bg-success-500";
  const inner = (
    <>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words text-[15px] font-medium leading-snug">{i.label}</span>
            {fresh && <Badge tone="green">nouveau</Badge>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            {i.kind === "exam" ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-success-50 px-1.5 py-0.5 font-medium text-success-700 dark:bg-success-500/10 dark:text-success-400">
                <Laptop className="h-3 w-3" /> Test en ligne
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-medium" style={{ background: `${i.category_color}1f`, color: i.category_color }}>
                {i.category_name}
              </span>
            )}
            <span>{i.held_on ? fmtDate(i.held_on) : i.updated_at ? relTime(i.updated_at) : "pas encore coté"}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          {i.state === "pending_review" ? (
            <Badge tone="amber">En correction</Badge>
          ) : i.state === "hidden" ? (
            <span className="text-xs text-faint">Non publiée</span>
          ) : i.is_absent ? (
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-base font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">ABS</span>
          ) : (
            <div className="leading-none">
              <span className={cn("text-2xl font-bold tabular", shown ? scoreTone(ip) : "text-faint")}>{shown ? fmtScore(i.score) : "—"}</span>
              <span className="text-sm font-medium text-muted"> / {fmtScore(i.max_score)}</span>
              {shown && ip != null && <div className={cn("mt-1 text-xs font-semibold tabular", scoreTone(ip))}>{Math.round(ip)} %</div>}
            </div>
          )}
        </div>
        {i.kind === "exam" && <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-faint" />}
      </div>
      {shown && ip != null && (
        <div className="mt-2.5">
          <div className="relative h-1.5 overflow-hidden rounded-full bg-hover">
            <div className={cn("h-full rounded-full", bar)} style={{ width: `${Math.max(2, Math.min(100, ip))}%` }} />
            {avgP != null && <span className="absolute top-0 h-full w-0.5 bg-fg/60" style={{ left: `${Math.min(99.5, avgP)}%` }} title="Moyenne de la classe" />}
          </div>
          {i.class_avg != null && (
            <div className="mt-1 text-[11px] text-muted">
              Moyenne de la classe : <span className="font-medium tabular">{fmtScore(i.class_avg)} / {fmtScore(i.max_score)}</span>
            </div>
          )}
        </div>
      )}
      {i.comment && <div className="mt-2 rounded-lg bg-subtle px-3 py-2 text-[13px] italic text-muted">« {i.comment} »</div>}
    </>
  );
  return (
    <li className="px-4 py-3.5 sm:px-5">
      {i.kind === "exam" && i.exam_id ? (
        <Link href={`/student/exams/${i.exam_id}`} className="block rounded-lg transition hover:opacity-90">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </li>
  );
}

"use client";

import { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { Card, PageHeader } from "@/components/ui/layout";
import { Badge, EmptyState, Loader } from "@/components/ui/feedback";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { useQuery } from "@/hooks/use-query";
import { useUser } from "@/components/shell/app-shell";
import { cn, fmtDate, fmtScore, pct, scoreTone } from "@/lib/utils";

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
      />
      {loading && !data ? (
        <Loader label="Chargement de vos cotes…" />
      ) : !data?.length ? (
        <Card>
          <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="Aucun cours" description="Vous n'êtes inscrit à aucun cours pour l'instant." />
        </Card>
      ) : (
        <DataTable id="my-grades" data={flat} columns={columns} rowKey={(r) => r.assessment_id} quickFilters={["course", "type"]} exportName="mes-cotes" selectable={false} />
      )}
    </>
  );
}


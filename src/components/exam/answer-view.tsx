"use client";

import { CheckCircle2, Circle, Download, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileChip } from "@/components/file-icon";

export type AttemptQuestion = {
  id: string;
  type: "single" | "multiple" | "true_false" | "short_text" | "long_text" | "number" | "file";
  prompt: string;
  points: number;
  required: boolean;
  options: { id: string; label: string; image_url?: string | null }[];
  attachment_url: string | null;
  attachment_name: string | null;
  answer: unknown;
  file_name: string | null;
  file_url?: string | null;
  is_correct?: boolean | null;
  points_awarded?: number | null;
  auto_points?: number | null;
  manual_points?: number | null;
  feedback?: string | null;
  correct?: unknown;
  explanation?: string | null;
};

export type AttemptPayload = {
  /** Après le dépôt (étudiant) : tentatives de triche enregistrées, sans les réponses */
  incidents?: { type: string; detail: Record<string, unknown> | null; created_at: string }[];
  id: string;
  exam_id: string;
  title: string;
  instructions: string | null;
  settings: Record<string, unknown>;
  status: "in_progress" | "submitted" | "pending_review" | "graded";
  started_at: string;
  deadline_at: string | null;
  submitted_at: string | null;
  submit_reason: string | null;
  late_seconds?: number | null;
  awaiting_copy?: boolean;
  violations: number;
  server_now: string;
  questions: AttemptQuestion[];
  attachments: { id: string; title: string; file_name: string; mime_type: string | null; size_bytes: number | null }[];
  results_visible: boolean;
  score: number | null;
  max_score: number;
  student?: { id: string; full_name: string; matricule: string | null; email: string | null };
  events?: { id: number; type: string; detail: unknown; snapshot_url: string | null; created_at: string }[];
  auto_score?: number | null;
  manual_score?: number | null;
  ip?: string | null;
  user_agent?: string | null;
};

export function QuestionAttachment({ q }: { q: AttemptQuestion }) {
  if (!q.attachment_url) return null;
  const ext = /\.(png|jpe?g|jfif|gif|webp|svg|bmp|avif)$/i;
  const isImg = ext.test(q.attachment_name || "") || ext.test(q.attachment_url.split("?")[0]);
  return isImg ? (
    <a href={q.attachment_url} target="_blank" rel="noreferrer" title="Agrandir l'image" className="mt-3 block w-fit max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={q.attachment_url} alt={q.attachment_name || "Image de la question"} className="max-h-[26rem] w-auto max-w-full rounded-xl border border-line bg-white object-contain" />
    </a>
  ) : (
    <FileChip name={q.attachment_name || "Pièce jointe"} href={q.attachment_url} className="mt-3 w-fit max-w-full sm:min-w-[240px]" trailing={<Download className="h-4 w-4 shrink-0 text-faint" />} />
  );
}

/** Affiche la réponse de l'étudiant (et la bonne réponse si disponible). */
export function AnswerView({ q }: { q: AttemptQuestion }) {
  const correct = Array.isArray(q.correct) ? (q.correct as string[]) : null;
  if (q.type === "single" || q.type === "multiple" || q.type === "true_false") {
    const chosen = new Set(Array.isArray(q.answer) ? (q.answer as string[]) : q.answer != null ? [String(q.answer)] : []);
    return (
      <ul className="space-y-1">
        {q.options.map((o) => {
          const picked = chosen.has(o.id);
          // Bonne réponse connue : vert / rouge ; sinon, au moins le verdict de la question sur le choix de l'étudiant
          const good = correct ? correct.includes(o.id) : picked && q.is_correct != null ? q.is_correct : undefined;
          const judged = correct != null || (picked && q.is_correct != null);
          return (
            <li
              key={o.id}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                picked && judged && good && "bg-success-50 font-medium text-success-800 dark:bg-success-500/10 dark:text-success-300",
                picked && judged && !good && "bg-red-50 font-medium text-red-800 line-through decoration-red-400/60 dark:bg-red-500/10 dark:text-red-300",
                picked && !judged && "bg-accent-soft text-fg",
                !picked && good && "bg-success-50/70 text-success-800 ring-1 ring-inset ring-success-300 dark:bg-success-500/5 dark:text-success-300 dark:ring-success-500/30",
                !picked && !good && "text-muted"
              )}
            >
              {picked ? (
                judged ? (
                  good ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success-600 dark:text-success-400" /> : <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                )
              ) : (
                <Circle className={cn("h-4 w-4 shrink-0", good ? "text-success-500" : "text-faint")} />
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                {o.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.image_url} alt={o.label || "Image"} className="max-h-32 w-fit max-w-full rounded-lg border border-line object-contain" />
                )}
                {o.label && <span className="break-words">{o.label}</span>}
              </span>
              {!picked && good && <span className="text-xs font-medium text-success-600 dark:text-success-400">bonne réponse</span>}
              {picked && <span className="shrink-0 text-xs no-underline opacity-80">votre réponse</span>}
            </li>
          );
        })}
      </ul>
    );
  }
  if (q.type === "file")
    return q.file_name ? (
      <FileChip name={q.file_name} href={q.file_url} className="w-fit max-w-full sm:min-w-[240px]" trailing={<Download className="h-4 w-4 shrink-0 text-faint" />} />
    ) : (
      <p className="text-sm italic text-faint">Aucun fichier déposé</p>
    );
  const text = q.answer == null || q.answer === "" ? null : String(q.answer);
  return (
    <div className="space-y-2">
      <div
        className={cn(
          "whitespace-pre-wrap rounded-lg border px-3 py-2 text-sm",
          q.is_correct === true ? "border-success-300 bg-success-50 text-success-800 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-300" : q.is_correct === false ? "border-red-300 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" : "border-line bg-subtle",
          !text && "italic text-faint"
        )}
      >
        {text ?? "Sans réponse"}
      </div>
      {q.type === "short_text" && correct && correct.length > 0 && <p className="text-xs text-success-600">Réponses acceptées : {correct.join(" · ")}</p>}
      {q.type === "number" && q.correct != null && typeof q.correct === "object" && (
        <p className="text-xs text-success-600">
          Réponse attendue : {(q.correct as { value: number }).value} (± {(q.correct as { tolerance: number }).tolerance || 0})
        </p>
      )}
    </div>
  );
}

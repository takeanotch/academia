"use client";

import { useRef, useState } from "react";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  ImagePlus,
  CheckCircle2,
  CheckSquare,
  CircleDot,
  Copy,
  FileUp,
  Hash,
  Paperclip,
  Plus,
  ToggleLeft,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { Input, Switch, Textarea } from "@/components/ui/form";
import { Badge } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { FileChip } from "@/components/file-icon";

export type QType = "single" | "multiple" | "true_false" | "short_text" | "long_text" | "number" | "file";
export interface QDraft {
  id?: string;
  _key: string;
  type: QType;
  prompt: string;
  /** file : image choisie mais pas encore envoyée (aperçu local dans image_url) */
  options: { id: string; label: string; image?: string | null; image_url?: string | null; file?: File | null }[];
  correct: unknown;
  points: number;
  explanation: string | null;
  required: boolean;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_url?: string | null;
  /** Pièce jointe choisie mais pas encore envoyée : partira au clic sur « Enregistrer » */
  attachment_file?: File | null;
}

export const isImageName = (name?: string | null) => /\.(png|jpe?g|jfif|gif|webp|svg|bmp|avif)$/i.test(name || "");

/** Envoie au serveur les images/fichiers choisis dans une question (appelé à l'enregistrement). */
export async function uploadPendingFiles(q: QDraft): Promise<QDraft> {
  const send = async (f: File) => {
    const fd = new FormData();
    fd.append("file", f);
    return api<{ path: string; name: string; url: string }>("/api/uploads", { form: fd });
  };
  let out = q;
  if (q.attachment_file) {
    const r = await send(q.attachment_file);
    out = { ...out, attachment_path: r.path, attachment_name: r.name, attachment_url: r.url, attachment_file: null };
  }
  if (q.options.some((o) => o.file)) {
    const options = await Promise.all(
      out.options.map(async (o) => {
        if (!o.file) return o;
        const r = await send(o.file);
        return { ...o, image: r.path, image_url: r.url, file: null };
      })
    );
    out = { ...out, options };
  }
  return out;
}

export const hasPendingFiles = (q: QDraft) => Boolean(q.attachment_file || q.options.some((o) => o.file));

export const Q_TYPES: { type: QType; label: string; icon: React.ReactNode; auto: boolean }[] = [
  { type: "single", label: "Choix unique", icon: <CircleDot className="h-4 w-4" />, auto: true },
  { type: "multiple", label: "Choix multiples", icon: <CheckSquare className="h-4 w-4" />, auto: true },
  { type: "true_false", label: "Vrai / Faux", icon: <ToggleLeft className="h-4 w-4" />, auto: true },
  { type: "short_text", label: "Réponse courte", icon: <Type className="h-4 w-4" />, auto: true },
  { type: "number", label: "Numérique", icon: <Hash className="h-4 w-4" />, auto: true },
  { type: "long_text", label: "Rédaction (correction manuelle)", icon: <AlignLeft className="h-4 w-4" />, auto: false },
  { type: "file", label: "Dépôt de fichier", icon: <FileUp className="h-4 w-4" />, auto: false },
];

const rid = () => Math.random().toString(36).slice(2, 9);

export function newQuestion(type: QType): QDraft {
  const base: QDraft = { _key: rid(), type, prompt: "", options: [], correct: null, points: 1, explanation: null, required: true, attachment_path: null, attachment_name: null };
  if (type === "single" || type === "multiple")
    return { ...base, options: [{ id: rid(), label: "" }, { id: rid(), label: "" }, { id: rid(), label: "" }], correct: [] };
  if (type === "true_false") return { ...base, options: [{ id: "true", label: "Vrai" }, { id: "false", label: "Faux" }], correct: ["true"] };
  if (type === "short_text") return { ...base, correct: [] };
  if (type === "number") return { ...base, correct: { value: null, tolerance: 0 } };
  if (type === "long_text" || type === "file") return { ...base, points: 5 };
  return base;
}

export function QuestionEditor({
  q,
  index,
  total,
  onChange,
  onRemove,
  onMove,
  onDuplicate,
}: {
  q: QDraft;
  index: number;
  total: number;
  onChange: (q: QDraft) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const meta = Q_TYPES.find((t) => t.type === q.type)!;
  const correct = Array.isArray(q.correct) ? (q.correct as string[]) : [];
  const set = (p: Partial<QDraft>) => onChange({ ...q, ...p });

  const toggleCorrect = (id: string) => {
    if (q.type === "multiple") set({ correct: correct.includes(id) ? correct.filter((x) => x !== id) : [...correct, id] });
    else set({ correct: [id] });
  };

  const optFileRef = useRef<HTMLInputElement>(null);
  const [optTarget, setOptTarget] = useState<string | null>(null);
  const tooBig = (f: File) => {
    if (f.size <= 50 * 1024 * 1024) return false;
    toast.error("Fichier trop volumineux (max. 50 Mo)");
    return true;
  };
  // Image d'un choix : aperçu immédiat sur l'appareil, envoi seulement à l'enregistrement
  const pickOptionImage = (f: File) => {
    const id = optTarget;
    setOptTarget(null);
    if (optFileRef.current) optFileRef.current.value = "";
    if (!id || tooBig(f)) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Choisissez une image (JPG, PNG, WebP…)");
      return;
    }
    set({ options: q.options.map((x) => (x.id === id ? { ...x, image: null, file: f, image_url: URL.createObjectURL(f) } : x)) });
  };
  // Pièce jointe de la question : même principe
  const pickAttachment = (f: File) => {
    if (fileRef.current) fileRef.current.value = "";
    if (tooBig(f)) return;
    set({ attachment_file: f, attachment_path: null, attachment_name: f.name, attachment_url: URL.createObjectURL(f) });
  };
  const hasAttachment = Boolean(q.attachment_path || q.attachment_file);
  const attachmentIsImage = (q.attachment_file?.type || "").startsWith("image/") || isImageName(q.attachment_name);

  const incomplete =
    !q.prompt.trim() ||
    ((q.type === "single" || q.type === "multiple") && (q.options.filter((o) => o.label.trim() || o.image || o.file).length < 2 || !correct.length)) ||
    (q.type === "number" && (q.correct as { value: number | null })?.value == null);

  return (
    <div className={cn("card overflow-hidden", incomplete && "border-amber-300 dark:border-amber-500/40")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-subtle/60 px-3 py-2.5 sm:px-4">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-fg">{index + 1}</span>
        <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-muted">
          <span className="shrink-0">{meta.icon}</span>
          <span className="truncate">{meta.label.replace(/ \(correction manuelle\)$/, "")}</span>
        </span>
        <span className="flex flex-wrap gap-1.5">
          {meta.auto ? <Badge tone="green">Correction auto</Badge> : <Badge tone="amber">Correction manuelle</Badge>}
          {incomplete && <Badge tone="amber">Incomplète</Badge>}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <div className="mr-1 flex items-center gap-1 text-sm sm:mr-2">
            <Input type="number" min={0} step="0.25" value={q.points} onChange={(e) => set({ points: Number(e.target.value) })} className="h-8 w-16 text-right" />
            <span className="whitespace-nowrap text-muted">pt(s)</span>
          </div>
          <IconBtn disabled={index === 0} onClick={() => onMove(-1)} title="Monter">
            <ArrowUp className="h-4 w-4" />
          </IconBtn>
          <IconBtn disabled={index === total - 1} onClick={() => onMove(1)} title="Descendre">
            <ArrowDown className="h-4 w-4" />
          </IconBtn>
          <IconBtn onClick={onDuplicate} title="Dupliquer">
            <Copy className="h-4 w-4" />
          </IconBtn>
          <IconBtn onClick={onRemove} title="Supprimer" danger>
            <Trash2 className="h-4 w-4" />
          </IconBtn>
        </div>
      </div>
      <div className="space-y-4 p-3 sm:p-4">
        <Textarea value={q.prompt} onChange={(e) => set({ prompt: e.target.value })} placeholder="Énoncé de la question…" className="min-h-[70px] text-[15px]" />

        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {hasAttachment && attachmentIsImage && q.attachment_url ? (
            <div className="relative w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={q.attachment_url} alt="" className="max-h-72 w-auto max-w-full rounded-xl border border-line bg-white object-contain" />
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                {q.attachment_file && <span className="text-amber-600 dark:text-amber-400">Sera envoyée à l&apos;enregistrement</span>}
                <button onClick={() => fileRef.current?.click()} className="text-muted hover:text-fg">
                  Changer l&apos;image
                </button>
                <button onClick={() => set({ attachment_file: null, attachment_path: null, attachment_name: null, attachment_url: null })} className="text-faint hover:text-red-600">
                  Retirer
                </button>
              </div>
            </div>
          ) : hasAttachment ? (
            <FileChip
              compact
              name={q.attachment_name || "Pièce jointe"}
              href={q.attachment_file ? null : q.attachment_url}
              className="w-fit max-w-full sm:min-w-[200px]"
              trailing={
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    set({ attachment_file: null, attachment_path: null, attachment_name: null, attachment_url: null });
                  }}
                  title="Retirer la pièce jointe"
                  className="ml-1 text-faint hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              }
            />
          ) : (
            <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-fg">
              <Paperclip className="h-3.5 w-3.5" />
              Joindre une image ou un document
            </button>
          )}
          <input ref={fileRef} type="file" hidden onChange={(e) => e.target.files?.[0] && pickAttachment(e.target.files[0])} />
          <input ref={optFileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && pickOptionImage(e.target.files[0])} />
        </div>

        {(q.type === "single" || q.type === "multiple" || q.type === "true_false") && (
          <div className="space-y-2">
            <p className="text-xs text-muted">{q.type === "multiple" ? "Cochez toutes les bonnes réponses" : "Cliquez sur la bonne réponse"}</p>
            {q.options.map((o, i) => {
              const ok = correct.includes(o.id);
              return (
                <div key={o.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCorrect(o.id)}
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition",
                        ok ? "border-success-500 bg-success-500 text-white" : "border-line text-faint hover:border-success-400"
                      )}
                      title={ok ? "Bonne réponse" : "Marquer comme bonne réponse"}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <span className="w-4 shrink-0 text-center text-xs font-semibold text-muted">{String.fromCharCode(65 + i)}</span>
                    <Input
                      value={o.label}
                      disabled={q.type === "true_false"}
                      onChange={(e) => set({ options: q.options.map((x) => (x.id === o.id ? { ...x, label: e.target.value } : x)) })}
                      placeholder={o.image || o.file ? "Légende (facultative)" : `Option ${i + 1}`}
                      className={cn("min-w-0 flex-1", ok && "border-success-300 bg-success-50/40 dark:bg-success-500/5")}
                    />
                    {q.type !== "true_false" && (
                      <>
                        <IconBtn
                          onClick={() => {
                            setOptTarget(o.id);
                            optFileRef.current?.click();
                          }}
                          title={o.image || o.file ? "Changer l'image" : "Ajouter une image à ce choix"}
                        >
                          <ImagePlus className="h-4 w-4" />
                        </IconBtn>
                        <IconBtn
                          disabled={q.options.length <= 2}
                          onClick={() => set({ options: q.options.filter((x) => x.id !== o.id), correct: correct.filter((x) => x !== o.id) })}
                          title="Retirer ce choix"
                        >
                          <X className="h-4 w-4" />
                        </IconBtn>
                      </>
                    )}
                  </div>
                  {(o.image || o.file) && (
                    <div className="ml-[3.75rem] flex items-start gap-2">
                      {o.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.image_url} alt="" className="max-h-28 w-auto max-w-[min(100%,14rem)] rounded-lg border border-line bg-white object-contain" />
                      ) : (
                        <span className="rounded-lg border border-line px-3 py-2 text-xs text-muted">Image jointe</span>
                      )}
                      {o.file && <span className="self-end text-[11px] text-amber-600 dark:text-amber-400">À envoyer</span>}
                      <button
                        onClick={() => set({ options: q.options.map((x) => (x.id === o.id ? { ...x, image: null, image_url: null, file: null } : x)) })}
                        className="text-xs text-faint hover:text-red-600"
                        title="Retirer l'image"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {q.type !== "true_false" && q.options.length < 12 && (
              <button onClick={() => set({ options: [...q.options, { id: rid(), label: "" }] })} className="ml-[3.75rem] inline-flex items-center gap-1 text-sm text-accent hover:underline">
                <Plus className="h-4 w-4" /> Ajouter une option
              </button>
            )}
          </div>
        )}

        {q.type === "short_text" && (
          <AcceptedAnswers values={correct} onChange={(v) => set({ correct: v })} />
        )}

        {q.type === "number" && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted">Bonne réponse</span>
            <Input
              type="number"
              step="any"
              value={(q.correct as { value: number | null })?.value ?? ""}
              onChange={(e) => set({ correct: { ...(q.correct as object), value: e.target.value === "" ? null : Number(e.target.value) } })}
              className="w-36"
            />
            <span className="text-muted">tolérance ±</span>
            <Input
              type="number"
              step="any"
              min={0}
              value={(q.correct as { tolerance: number })?.tolerance ?? 0}
              onChange={(e) => set({ correct: { ...(q.correct as object), tolerance: Number(e.target.value) } })}
              className="w-28"
            />
          </div>
        )}

        {(q.type === "long_text" || q.type === "file") && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            La copie sera placée « en attente de correction ». La cote finale sera calculée après votre correction.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3">
          <Switch size="sm" checked={q.required} onChange={(v) => set({ required: v })} label={<span className="text-[13px]">Obligatoire</span>} />
          <input
            value={q.explanation ?? ""}
            onChange={(e) => set({ explanation: e.target.value || null })}
            placeholder="Explication affichée après correction (optionnel)"
            className="min-w-0 flex-1 basis-full bg-transparent text-[13px] text-muted outline-none placeholder:text-faint sm:basis-auto"
          />
        </div>
      </div>
    </div>
  );
}

function AcceptedAnswers({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">Réponses acceptées (insensible à la casse et aux accents). Laissez vide pour une correction manuelle.</p>
      <div className="flex flex-wrap gap-2">
        {values.map((v, i) => (
          <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-success-50 px-2 py-1 text-sm text-success-700 dark:bg-success-500/10 dark:text-success-400">
            {v}
            <button onClick={() => onChange(values.filter((_, j) => j !== i))}>
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <input
          placeholder="Ajouter une réponse + Entrée"
          className="h-8 min-w-0 flex-1 rounded-lg sm:min-w-[200px] sm:flex-none border border-line bg-surface px-2 text-sm outline-none focus:border-brand-500"
          onKeyDown={(e) => {
            const t = e.currentTarget;
            if (e.key === "Enter" && t.value.trim()) {
              e.preventDefault();
              onChange([...values, t.value.trim()]);
              t.value = "";
            }
          }}
        />
      </div>
    </div>
  );
}

function IconBtn({ children, onClick, disabled, title, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; title?: string; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn("grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-hover disabled:opacity-30", danger ? "hover:text-red-600" : "hover:text-fg")}
    >
      {children}
    </button>
  );
}

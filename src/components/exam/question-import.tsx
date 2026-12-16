"use client";

import { useMemo, useState } from "react";
import { Check, ClipboardPaste, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { Textarea } from "@/components/ui/form";
import { Badge } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { Q_TYPES, newQuestion, type QDraft, type QType } from "./question-editor";

/**
 * Import de questions générées par une IA (ChatGPT, Claude, Gemini…) : on colle du JSON,
 * on voit chaque question avec la bonne réponse en vert, puis on les ajoute au test.
 * Elles passent ensuite par l'enregistrement normal du test (bouton « Enregistrer »).
 */

/** Consigne à donner à l'IA pour qu'elle réponde dans le bon format. */
export const AI_PROMPT = `Génère des questions de test au format JSON, et réponds UNIQUEMENT avec le JSON (pas de texte autour).

Format : un tableau de questions. Chaque question :
{
  "type": "single" | "multiple" | "true_false" | "short_text" | "number" | "long_text",
  "question": "énoncé",
  "options": ["choix A", "choix B", "choix C", "choix D"],   // single et multiple seulement
  "answer": ...,          // voir ci-dessous
  "points": 1,            // facultatif (1 par défaut)
  "explanation": "..."    // facultatif : pourquoi c'est la bonne réponse
}

Valeur de "answer" selon le type :
- single      : la lettre du bon choix, ex. "B"
- multiple    : les lettres des bons choix, ex. ["A", "C"]
- true_false  : true ou false
- short_text  : les réponses acceptées, ex. ["const", "constante"]
- number      : un nombre, ex. 42  (ajouter "tolerance": 0.5 si une marge est permise)
- long_text   : pas de "answer" (correction manuelle par l'enseignant)

Exemple :
[
  { "type": "single", "question": "Quelle structure suit le principe LIFO ?", "options": ["La file", "La pile", "L'arbre"], "answer": "B", "points": 2, "explanation": "Le dernier élément ajouté est le premier retiré." },
  { "type": "multiple", "question": "Quels langages sont compilés ?", "options": ["C", "Python", "Rust"], "answer": ["A", "C"] },
  { "type": "true_false", "question": "HTTP est un protocole sans état.", "answer": true },
  { "type": "short_text", "question": "Mot-clé JavaScript pour une constante ?", "answer": ["const"] },
  { "type": "number", "question": "Combien de bits dans un octet ?", "answer": 8 },
  { "type": "long_text", "question": "Expliquez la récursivité terminale.", "points": 4 }
]

Sujet : `;

const TYPE_ALIASES: Record<string, QType> = {
  single: "single", unique: "single", choix_unique: "single", qcu: "single", radio: "single", mcq: "single", single_choice: "single",
  multiple: "multiple", choix_multiple: "multiple", choix_multiples: "multiple", qcm: "multiple", checkbox: "multiple", multiple_choice: "multiple", multi: "multiple",
  true_false: "true_false", vrai_faux: "true_false", truefalse: "true_false", boolean: "true_false", tf: "true_false",
  short_text: "short_text", short: "short_text", reponse_courte: "short_text", text: "short_text",
  number: "number", numeric: "number", numerique: "number", nombre: "number",
  long_text: "long_text", long: "long_text", redaction: "long_text", essay: "long_text", open: "long_text", ouverte: "long_text",
};

type Parsed = { q: QDraft | null; error: string | null; raw: unknown };

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const rid = () => Math.random().toString(36).slice(2, 9);

/** Lit le texte collé : retire les ```json, accepte un tableau ou { "questions": [...] }. */
function readJson(text: string): unknown[] {
  let t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const start = t.search(/[[{]/);
  if (start > 0) t = t.slice(start);
  const end = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (end >= 0) t = t.slice(0, end + 1);
  const data = JSON.parse(t);
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    const list = o.questions ?? o.items ?? o.quiz ?? o.data;
    if (Array.isArray(list)) return list;
    return [data];
  }
  throw new Error("Le JSON doit être une liste de questions");
}

/** Trouve l'indice d'un choix à partir d'une lettre (« B »), d'un numéro ou du texte du choix. */
function optionIndex(a: unknown, options: string[]): number {
  if (typeof a === "number") return Number.isInteger(a) && a >= 0 && a < options.length ? a : -1; // 0 = premier choix
  const s = String(a ?? "").trim();
  if (/^[a-z]$/i.test(s)) {
    // Une lettre seule désigne la position du choix (A = premier) ; sinon on cherche un choix écrit ainsi
    const i = s.toUpperCase().charCodeAt(0) - 65;
    return i < options.length ? i : options.findIndex((o) => o.trim().toLowerCase() === s.toLowerCase());
  }
  return options.findIndex((o) => norm(o) === norm(s));
}

function toQuestion(raw: unknown): Parsed {
  if (!raw || typeof raw !== "object") return { q: null, error: "Question illisible", raw };
  const o = raw as Record<string, unknown>;
  const prompt = String(o.question ?? o.prompt ?? o.enonce ?? o.text ?? o.title ?? "").trim();
  const rawType = norm(o.type ?? "").replace(/[\s-/]+/g, "_");
  let options = (Array.isArray(o.options ?? o.choices ?? o.choix) ? ((o.options ?? o.choices ?? o.choix) as unknown[]) : []).map((x) =>
    typeof x === "object" && x ? String((x as Record<string, unknown>).label ?? (x as Record<string, unknown>).text ?? "") : String(x)
  );
  options = options.map((x) => x.replace(/^\s*[A-Za-z][.)]\s+/, "").trim()).filter(Boolean); // « A) Paris » → « Paris »
  const answer = o.answer ?? o.answers ?? o.correct ?? o.reponse ?? o.correct_answer ?? o.solution;

  let type: QType | undefined = TYPE_ALIASES[rawType];
  if (!type) {
    // Type absent ou inconnu : on le devine
    if (typeof answer === "boolean" || ["vrai", "faux", "true", "false"].includes(norm(answer))) type = "true_false";
    else if (options.length >= 2) type = Array.isArray(answer) && answer.length > 1 ? "multiple" : "single";
    else if (typeof answer === "number") type = "number";
    else if (answer != null) type = "short_text";
    else type = "long_text";
  }
  if (!prompt) return { q: null, error: "Énoncé manquant", raw };

  const base = newQuestion(type);
  const points = Number(o.points ?? o.score ?? 1);
  const q: QDraft = {
    ...base,
    prompt,
    points: Number.isFinite(points) && points > 0 ? Math.min(1000, points) : 1,
    explanation: o.explanation || o.explication ? String(o.explanation ?? o.explication) : null,
  };

  if (type === "single" || type === "multiple") {
    if (options.length < 2) return { q: null, error: "Il faut au moins 2 choix", raw };
    const opts = options.map((label) => ({ id: rid(), label }));
    const list = Array.isArray(answer) ? answer : answer == null ? [] : [answer];
    const idx = [...new Set(list.map((a) => optionIndex(a, options)))].filter((i) => i >= 0);
    if (!idx.length) return { q: null, error: "Bonne réponse introuvable parmi les choix", raw };
    return { q: { ...q, options: opts, correct: (type === "single" ? idx.slice(0, 1) : idx).map((i) => opts[i].id) }, error: null, raw };
  }
  if (type === "true_false") {
    const v = typeof answer === "boolean" ? answer : ["vrai", "true", "v", "1", "oui", "a"].includes(norm(answer)) ? true : ["faux", "false", "f", "0", "non", "b"].includes(norm(answer)) ? false : null;
    if (v === null) return { q: null, error: "Réponse attendue : true ou false", raw };
    return { q: { ...q, correct: [v ? "true" : "false"] }, error: null, raw };
  }
  if (type === "short_text") {
    const list = (Array.isArray(answer) ? answer : answer == null ? [] : [answer]).map((x) => String(x).trim()).filter(Boolean);
    return { q: { ...q, correct: list }, error: null, raw };
  }
  if (type === "number") {
    const value = Number(typeof answer === "string" ? answer.replace(",", ".") : answer);
    if (!Number.isFinite(value)) return { q: null, error: "Réponse numérique manquante", raw };
    const tol = Number(o.tolerance ?? 0);
    return { q: { ...q, correct: { value, tolerance: Number.isFinite(tol) && tol > 0 ? tol : 0 } }, error: null, raw };
  }
  return { q, error: null, raw }; // long_text : correction manuelle
}

export function QuestionImportModal({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (qs: QDraft[]) => void }) {
  const toast = useToast();
  const [text, setText] = useState("");

  const result = useMemo<{ items: Parsed[]; error: string | null }>(() => {
    if (!text.trim()) return { items: [], error: null };
    try {
      return { items: readJson(text).map(toQuestion), error: null };
    } catch (e) {
      return { items: [], error: `JSON invalide : ${(e as Error).message}` };
    }
  }, [text]);
  const ok = result.items.filter((x) => x.q).map((x) => x.q!) ;
  const bad = result.items.length - ok.length;

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      toast.success("Consigne copiée", "Collez-la dans votre IA, puis ajoutez le sujet à la fin.");
    } catch {
      toast.error("Copie impossible", "Sélectionnez le texte de l'exemple à la main.");
    }
  };

  const add = () => {
    onImport(ok);
    toast.success(`${ok.length} question(s) ajoutée(s)`, "Vérifiez-les puis cliquez sur « Enregistrer ».");
    setText("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Importer des questions"
      description="Collez les questions générées par une IA (format JSON). Vous voyez la bonne réponse de chacune avant de les ajouter."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button variant="primary" disabled={!ok.length} onClick={add} icon={<Check className="h-4 w-4" />}>
            Ajouter {ok.length || ""} question{ok.length > 1 ? "s" : ""}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">1. Donnez cette consigne à votre IA, avec le sujet :</span>
          <Button size="sm" variant="outline" icon={<Copy className="h-3.5 w-3.5" />} onClick={copyPrompt}>
            Copier la consigne
          </Button>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-muted">2. Collez ici sa réponse :</p>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'[\n  { "type": "single", "question": "…", "options": ["…", "…"], "answer": "A" }\n]'}
            className="min-h-[140px] font-mono text-xs"
            spellCheck={false}
          />
          {!text && (
            <button
              type="button"
              onClick={async () => setText(await navigator.clipboard.readText().catch(() => ""))}
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
            >
              <ClipboardPaste className="h-3.5 w-3.5" /> Coller depuis le presse-papiers
            </button>
          )}
        </div>

        {result.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{result.error}</p>}

        {result.items.length > 0 && (
          <div>
            <p className="text-sm">
              <b>{ok.length}</b> question(s) prête(s)
              {bad > 0 && <span className="text-red-600 dark:text-red-400"> · {bad} ignorée(s)</span>}
            </p>
            <ol className="mt-2 max-h-[45vh] divide-y divide-line overflow-y-auto border-y border-line">
              {result.items.map((it, i) => (
                <li key={i} className="py-3">
                  {it.q ? <Preview q={it.q} n={i + 1} /> : <Invalid n={i + 1} error={it.error!} raw={it.raw} />}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Aperçu d'une question importée : bonne réponse en vert. */
function Preview({ q, n }: { q: QDraft; n: number }) {
  const meta = Q_TYPES.find((t) => t.type === q.type);
  const correct = Array.isArray(q.correct) ? (q.correct as string[]) : [];
  return (
    <div className="flex items-start gap-3">
      <span className="w-6 shrink-0 text-sm font-semibold text-accent tabular">{n}.</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gray">{meta?.label.replace(/ \(correction manuelle\)$/, "") ?? q.type}</Badge>
          <span className="text-xs text-muted tabular">
            {q.points} pt{q.points > 1 ? "s" : ""}
          </span>
        </div>
        <p className="mt-1 whitespace-pre-wrap text-sm font-medium">{q.prompt}</p>
        {(q.type === "single" || q.type === "multiple" || q.type === "true_false") && (
          <ul className="mt-1.5 space-y-1">
            {q.options.map((o, i) => {
              const good = correct.includes(o.id);
              return (
                <li
                  key={o.id}
                  className={cn("flex items-center gap-2 rounded-md px-2 py-1 text-sm", good ? "bg-success-50 font-medium text-success-800 dark:bg-success-500/10 dark:text-success-300" : "text-muted")}
                >
                  <span className="w-4 shrink-0 text-xs">{q.type === "true_false" ? "" : String.fromCharCode(65 + i)}</span>
                  <span className="min-w-0 flex-1 break-words">{o.label}</span>
                  {good && <Check className="h-4 w-4 shrink-0" />}
                </li>
              );
            })}
          </ul>
        )}
        {q.type === "short_text" && (
          <p className="mt-1.5 text-sm">
            <span className="text-muted">Réponses acceptées : </span>
            {correct.length ? <b className="text-success-700 dark:text-success-400">{correct.join(" · ")}</b> : <i className="text-amber-600">aucune (correction manuelle)</i>}
          </p>
        )}
        {q.type === "number" && (
          <p className="mt-1.5 text-sm">
            <span className="text-muted">Réponse : </span>
            <b className="text-success-700 dark:text-success-400">{(q.correct as { value: number }).value}</b>
            {(q.correct as { tolerance: number }).tolerance > 0 && <span className="text-muted"> ± {(q.correct as { tolerance: number }).tolerance}</span>}
          </p>
        )}
        {q.type === "long_text" && <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">Correction manuelle par l&apos;enseignant</p>}
        {q.explanation && <p className="mt-1.5 border-l-2 border-amber-400 pl-2 text-xs text-muted">{q.explanation}</p>}
      </div>
    </div>
  );
}

function Invalid({ n, error, raw }: { n: number; error: string; raw: unknown }) {
  const text = raw && typeof raw === "object" ? String((raw as Record<string, unknown>).question ?? (raw as Record<string, unknown>).prompt ?? "") : "";
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="w-6 shrink-0 font-semibold text-red-600 tabular">{n}.</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-medium text-red-600 dark:text-red-400">
          <X className="h-4 w-4 shrink-0" /> Ignorée : {error}
        </p>
        {text && <p className="mt-0.5 truncate text-muted">{text}</p>}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "@/lib/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CameraOff,
  Check,
  CheckCircle2,
  Clock,
  CloudOff,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Loader2,
  Maximize,
  Paperclip,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Timer,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { Spinner } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { LogoMark } from "@/components/logo";
import { useAiProctor, type AiStatus } from "@/components/exam/use-ai-proctor";
import { useVoiceDetector } from "@/components/exam/use-voice-detector";
import { FLAG_LABEL, loadProctorModels, type Flag } from "@/components/exam/ai-proctor";
import { ThemeToggle } from "@/components/theme-toggle";
import { QuestionAttachment, type AttemptPayload, type AttemptQuestion } from "@/components/exam/answer-view";
import { api, ApiError, navStart } from "@/lib/client";
import { holdEvidence, queueEvidence, releaseEvidence, resumeEvidence } from "@/lib/evidence-queue";
import { warmOfflineCache } from "@/lib/offline";
import { cn, fileSize, fmtDateTime, fmtScore } from "@/lib/utils";
import { FileChip } from "@/components/file-icon";
import { fmtSeconds, noGoingBack, onePerPage, perQuestionTimer, questionSeconds, totalSeconds, type ExamFlow } from "@/lib/exam-flow";

type Settings = {
  block_copy?: boolean;
  block_paste?: boolean;
  block_context_menu?: boolean;
  block_shortcuts?: boolean;
  detect_tab_switch?: boolean;
  detect_resize?: boolean;
  require_fullscreen?: boolean;
  camera?: boolean;
  detect_voice?: boolean;
  ai_proctoring?: boolean;
  max_violations?: number;
} & ExamFlow;

const RULES: { key: keyof Settings; label: string }[] = [
  { key: "block_copy", label: "Copier / couper désactivé" },
  { key: "block_paste", label: "Coller désactivé" },
  { key: "block_context_menu", label: "Clic droit désactivé" },
  { key: "block_shortcuts", label: "Raccourcis clavier bloqués" },
  { key: "detect_tab_switch", label: "Changement d'onglet surveillé" },
  { key: "detect_resize", label: "Redimensionnement surveillé" },
  { key: "require_fullscreen", label: "Plein écran obligatoire" },
  { key: "camera", label: "Caméra activée" },
  { key: "detect_voice", label: "Micro : parler pendant le test est signalé (aucun son enregistré)" },
  { key: "ai_proctoring", label: "Surveillance IA de la caméra (visage, regard, téléphone, livre)" },
];

/* ───────── Plein écran : API standard + préfixe webkit (Safari). L'iPhone n'a pas de plein écran pour les pages. ───────── */
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?: () => Promise<void> | void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
const fsElement = () => document.fullscreenElement ?? (document as FsDoc).webkitFullscreenElement ?? null;
/** Le navigateur sait-il mettre une page en plein écran ? (non sur iPhone) */
const fsSupported = () => {
  const el = document.documentElement as FsEl;
  const enabled = document.fullscreenEnabled ?? (document as FsDoc).webkitFullscreenEnabled;
  return Boolean((el.requestFullscreen || el.webkitRequestFullscreen) && enabled !== false);
};
const enterFullscreen = async () => {
  const el = document.documentElement as FsEl;
  if (el.requestFullscreen) return el.requestFullscreen();
  if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
  throw new Error("unsupported");
};
const exitFullscreen = () => {
  const d = document as FsDoc;
  if (document.exitFullscreen) return document.exitFullscreen().catch(() => {});
  return d.webkitExitFullscreen?.();
};
/** Un champ de saisie a le focus (le clavier du téléphone est ouvert) */
const typing = () => {
  const a = document.activeElement as HTMLElement | null;
  return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
};

/** Que faire quand la caméra a été refusée (le navigateur ne redemande pas tant qu'on n'a pas changé le réglage) */
const CAMERA_HELP =
  "Autorisez la caméra : touchez le cadenas (ou « Aa » sur iPhone) à gauche de l'adresse du site → Caméra → Autoriser. Sur iPhone, vérifiez aussi Réglages → Safari → Caméra.";

const VIOLATION_LABEL: Record<string, string> = {
  copy: "Copie interdite",
  cut: "Copie interdite",
  paste: "Collage interdit",
  context_menu: "Clic droit interdit",
  tab_switch: "Vous avez quitté le test",
  blur: "Vous avez quitté la fenêtre du test",
  resize: "Fenêtre réduite",
  fullscreen_exit: "Sortie du plein écran",
  shortcut: "Raccourci clavier interdit",
  devtools: "Outils de développement interdits",
  print: "Impression interdite",
  camera_lost: "Caméra coupée",
  camera_denied: "Caméra refusée",
};
const VIOLATIONS = new Set(["copy", "cut", "paste", "context_menu", "tab_switch", "blur", "resize", "fullscreen_exit", "shortcut", "devtools", "print", "camera_lost", "camera_denied"]);

export function TakeExam({ attemptId, studentName }: { attemptId: string; studentName: string }) {
  const toast = useToast();
  const router = useRouter();
  const [data, setData] = useState<AttemptPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [files, setFiles] = useState<Record<string, string>>({});
  const [started, setStarted] = useState(false);
  const [page, setPage] = useState(0);
  const [maxPage, setMaxPage] = useState(0);
  /** Début de la question affichée (heure du serveur), pour le minuteur par question */
  const [qStart, setQStart] = useState<number | null>(null);
  /** Alerte de triche : cadre rouge autour de l'écran + fenêtre d'avertissement */
  const [cheatAlert, setCheatAlert] = useState<{ title: string; body: string; n: number } | null>(null);
  const [flash, setFlash] = useState(false);
  const [violations, setViolations] = useState(0);
  const [fsLost, setFsLost] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [camState, setCamState] = useState<"off" | "on" | "denied">("off");
  const [online, setOnline] = useState(true);
  /** Connexion lente : signal du navigateur (2G, latence élevée) ou envoi/ping mesuré trop long */
  const [weakNav, setWeakNav] = useState(false);
  const [weakMeasured, setWeakMeasured] = useState(false);
  const [queuedSubmit, setQueuedSubmit] = useState<null | "submit" | "timeout">(null);
  const offset = useRef(0);
  const pending = useRef<Record<string, unknown>>({});
  const submittingRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micRef = useRef<MediaStream | null>(null);
  const [mic, setMic] = useState<MediaStream | null>(null);
  const finished = useRef(false);

  const load = useCallback(async () => {
    try {
      let d: AttemptPayload;
      const payloadKey = `attempt:${attemptId}:payload`;
      try {
        d = await api<AttemptPayload>(`/api/attempts/${attemptId}`);
        offset.current = new Date(d.server_now).getTime() - Date.now();
        // Copie locale du sujet : permet de recharger la page même sans réseau
        try {
          if (d.status === "in_progress") localStorage.setItem(payloadKey, JSON.stringify({ d, offset: offset.current }));
          else localStorage.removeItem(payloadKey);
        } catch {
          /* ignore */
        }
      } catch (e) {
        let cached: { d: AttemptPayload; offset: number } | null = null;
        try {
          cached = JSON.parse(localStorage.getItem(payloadKey) || "null");
        } catch {
          /* ignore */
        }
        // Sans réseau : on reprend le sujet gardé sur l'appareil (l'horloge reste calée sur celle du serveur)
        if (cached?.d && e instanceof ApiError && (e.status === 503 || e.status === 408)) {
          d = cached.d;
          offset.current = cached.offset;
          setOnline(false);
        } else throw e;
      }
      setData(d);
      setViolations(d.violations);
      const a: Record<string, unknown> = {};
      const f: Record<string, string> = {};
      d.questions.forEach((q) => {
        if (q.answer !== null && q.answer !== undefined) a[q.id] = q.answer;
        if (q.file_name) f[q.id] = q.file_name;
      });
      // Récupération d'une sauvegarde locale plus récente (coupure réseau)
      try {
        const local = JSON.parse(localStorage.getItem(`attempt:${attemptId}`) || "{}");
        Object.assign(a, local);
        if (Object.keys(local).length) pending.current = { ...local };
      } catch {
        /* ignore */
      }
      setAnswers(a);
      setFiles(f);
      if (d.status !== "in_progress") finished.current = true;
      // Pendant le test, les photos-preuves restent sur l'appareil jusqu'au dépôt
      if (d.status === "in_progress") holdEvidence(attemptId);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [attemptId]);

  useEffect(() => {
    load();
  }, [load]);

  // Photos-preuves restées sur l'appareil : envoyées seulement une fois la copie déposée
  useEffect(() => {
    if (data && data.status !== "in_progress") void resumeEvidence(attemptId);
  }, [attemptId, data]);

  // Une fois le sujet chargé : mise en cache de l'application pour pouvoir la recharger sans réseau
  useEffect(() => {
    if (data?.status === "in_progress") warmOfflineCache();
  }, [data?.status]);

  const settings: Settings = (data?.settings as Settings) || {};
  const settingsRef = useRef<Settings>(settings);
  settingsRef.current = settings;
  const inProgress = data?.status === "in_progress";
  const deadline = data?.deadline_at ? new Date(data.deadline_at).getTime() : null;
  const remaining = deadline ? Math.max(0, deadline - (now + offset.current)) : null;

  /* ───────── Test « d'abord dans le navigateur » ─────────
   * Tout se passe sur l'appareil : chaque réponse et chaque événement de surveillance est écrit
   * dans le navigateur (localStorage), sans aucun appel au serveur pendant le test.
   * Le serveur ne reçoit qu'une requête : le dépôt, avec la copie complète et le journal.
   * Sans réseau au moment du dépôt, il est mis en attente et repart dès le retour de la connexion.
   */
  const localKey = `attempt:${attemptId}`;
  const submitKey = `attempt:${attemptId}:submit`;
  const eventsKey = `attempt:${attemptId}:events`;
  const eventQueue = useRef<{ type: string; detail?: unknown; at: number }[]>([]);
  const answersRef = useRef<Record<string, unknown>>({});
  answersRef.current = answers;

  const persistEvents = useCallback(() => {
    try {
      if (eventQueue.current.length) localStorage.setItem(eventsKey, JSON.stringify(eventQueue.current));
      else localStorage.removeItem(eventsKey);
    } catch {
      /* ignore */
    }
  }, [eventsKey]);

  // Reprise du journal resté sur l'appareil (page rechargée)
  useEffect(() => {
    try {
      const q = JSON.parse(localStorage.getItem(eventsKey) || "[]");
      if (Array.isArray(q) && q.length && !eventQueue.current.length) {
        eventQueue.current = q;
        setViolations((v) => Math.max(v, (data?.violations ?? 0) + q.filter((e: { type: string }) => VIOLATIONS.has(e.type)).length));
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventsKey, data?.id]);

  const submitRef = useRef<(reason: "submit" | "timeout" | "violations") => void>(() => {});


  const setAnswer = (qid: string, v: unknown) => {
    setAnswers((a) => ({ ...a, [qid]: v }));
    pending.current[qid] = v;
    try {
      const local = JSON.parse(localStorage.getItem(localKey) || "{}");
      localStorage.setItem(localKey, JSON.stringify({ ...local, [qid]: v }));
    } catch {
      /* ignore */
    }
  };

  // Horloge
  useEffect(() => {
    if (!inProgress || !started) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [inProgress, started]);

  // État du réseau (affiché à l'étudiant ; aucun envoi pendant le test)
  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    if (navigator.onLine === false) setOnline(false);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Qualité du réseau annoncée par le navigateur (Chrome/Android) : 2G, latence très élevée…
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: EventTarget & { effectiveType?: string; rtt?: number; downlink?: number } }).connection;
    if (!c) return;
    const check = () => setWeakNav(c.effectiveType === "slow-2g" || c.effectiveType === "2g" || (c.rtt ?? 0) >= 1500 || (c.downlink != null && c.downlink > 0 && c.downlink < 0.15));
    check();
    c.addEventListener("change", check);
    return () => c.removeEventListener("change", check);
  }, []);

  // Hors ligne : petit test de connexion toutes les ~15 s (route sans base de données) pour savoir
  // dès que le réseau revient.
  useEffect(() => {
    if (online) return;
    if (!started || !inProgress) return;
    let stop = false;
    const probe = async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const t0 = Date.now();
      try {
        const r = await fetch(`/api/health?t=${t0}`, { cache: "no-store", signal: ctrl.signal });
        if (stop || !r.ok) return;
        setWeakMeasured(Date.now() - t0 > 3000);
        setOnline(true);
      } catch {
        /* toujours hors ligne */
      } finally {
        clearTimeout(timer);
      }
    };
    const t = setInterval(probe, 12_000 + Math.floor(Math.random() * 6000));
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [online, started, inProgress]);

  const net: "online" | "weak" | "offline" = !online ? "offline" : weakNav || weakMeasured ? "weak" : "online";
  const prevNet = useRef(net);
  useEffect(() => {
    if (!started || !inProgress || prevNet.current === net) return;
    if (net === "weak") toast.warning("Connexion faible", "Continuez normalement : vos réponses restent gardées sur cet appareil.");
    else if (net === "online" && prevNet.current === "offline") toast.success("Connexion rétablie");
    prevNet.current = net;
  }, [net, started, inProgress, toast]);

  /* ───────── Alerte de triche : cadre rouge + fenêtre ───────── */
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warnCheat = (title: string, body: string, n: number) => {
    setCheatAlert({ title, body, n });
    setFlash(true);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(false), 4000);
  };

  /* ───────── Journal d'infractions (compté sur l'appareil, envoyé avec le dépôt) ───────── */
  const lastEvent = useRef<Record<string, number>>({});
  const violationsRef = useRef(0);
  violationsRef.current = violations;
  const report = useCallback(
    (type: string, detail?: unknown) => {
      if (finished.current) return;
      const t = Date.now();
      if (lastEvent.current[type] && t - lastEvent.current[type] < 1500) return; // anti-rafale
      lastEvent.current[type] = t;
      eventQueue.current.push({ type, detail, at: t });
      persistEvents();
      if (!VIOLATIONS.has(type)) return;
      const n = violationsRef.current + 1;
      setViolations(n);
      const max = Number(settingsRef.current.max_violations || 0);
      if (max > 0 && n >= max) {
        toast.error("Copie déposée automatiquement", "Nombre maximal d'infractions atteint.");
        submitRef.current("violations");
      } else {
        warnCheat(VIOLATION_LABEL[type] ?? "Action interdite", max > 0 ? `Infraction ${n} sur ${max} : au-delà, votre copie sera déposée automatiquement.` : "Cette action est enregistrée et visible par votre enseignant.", n);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [persistEvents, toast]
  );

  /* ───────── Dépôt : la copie complète en une requête ───────── */
  const submit = useCallback(
    async (reason: "submit" | "timeout" | "violations" = "submit") => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      finished.current = true; // plus de copies de secours pendant le dépôt
      try {
        const all = { ...answersRef.current, ...pending.current };
        const r = await api<{ already?: boolean; late_seconds?: number | null }>(`/api/attempts/${attemptId}/submit`, {
          timeout: 90_000,
          body: {
            reason,
            answers: Object.entries(all).map(([question_id, answer]) => ({ question_id, answer: answer ?? null })),
            events: eventQueue.current,
          },
        });
        pending.current = {};
        eventQueue.current = [];
        setQueuedSubmit(null);
        try {
          localStorage.removeItem(localKey);
          localStorage.removeItem(submitKey);
          localStorage.removeItem(eventsKey);
          localStorage.removeItem(`attempt:${attemptId}:payload`);
        } catch {
          /* ignore */
        }
        void releaseEvidence(attemptId);
        if (r.late_seconds) toast.warning("Copie reçue en retard", `Elle est arrivée ${Math.ceil(r.late_seconds / 60)} min après l'heure limite. Votre enseignant en est informé.`);
        if (fsElement()) void exitFullscreen();
        streamRef.current?.getTracks().forEach((t) => t.stop());
        micRef.current?.getTracks().forEach((t) => t.stop());
        await load();
      } catch (e) {
        if (e instanceof ApiError && e.status < 500 && e.status !== 408) {
          finished.current = false;
          toast.error(e.message);
        } else {
          // Pas de réseau : le dépôt est mis en attente et sera envoyé automatiquement
          setQueuedSubmit(reason === "violations" ? "timeout" : reason);
          setOnline(false);
          try {
            localStorage.setItem(submitKey, reason);
          } catch {
            /* ignore */
          }
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
        setConfirmOpen(false);
      }
    },
    [attemptId, load, toast, localKey, submitKey, eventsKey]
  );
  submitRef.current = submit;

  // Dépôt en attente : nouvel essai toutes les 15 s (± quelques secondes) et au retour du réseau
  useEffect(() => {
    if (!queuedSubmit) return;
    const retry = () => !submittingRef.current && submit(queuedSubmit);
    const t = setInterval(retry, 15_000 + Math.floor(Math.random() * 5000));
    window.addEventListener("online", retry);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", retry);
    };
  }, [queuedSubmit, submit]);

  // Reprise d'un dépôt resté en attente (page rechargée hors ligne), ou copie à envoyer
  // après une clôture par le serveur à l'heure limite
  useEffect(() => {
    if (!data) return;
    try {
      const r = localStorage.getItem(submitKey) as "submit" | "timeout" | null;
      const hasLocal = !!localStorage.getItem(localKey);
      if (data.status === "in_progress" && r) setQueuedSubmit(r);
      else if (data.awaiting_copy && (r || hasLocal)) submit("timeout");
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.status, data?.awaiting_copy, submitKey, localKey]);

  // Temps écoulé
  useEffect(() => {
    if (started && inProgress && remaining === 0 && !finished.current) {
      finished.current = true;
      toast.warning("Temps écoulé", "Votre copie est déposée automatiquement.");
      // 0 à 45 s au hasard : les copies n'arrivent pas toutes dans la même seconde
      // (tolérance du serveur : 90 s, la copie n'est donc pas marquée en retard)
      setTimeout(() => submit("timeout"), Math.floor(Math.random() * 45_000));
    }
  }, [remaining, started, inProgress, submit, toast]);

  /* ───────── Anti-triche ───────── */
  useEffect(() => {
    if (!started || !inProgress) return;
    const s = settings;
    const onCopy = (e: ClipboardEvent) => {
      if (s.block_copy) {
        e.preventDefault();
        report(e.type === "cut" ? "cut" : "copy");
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      if (s.block_paste) {
        e.preventDefault();
        report("paste");
      }
    };
    const onContext = (e: MouseEvent) => {
      if (s.block_context_menu) {
        e.preventDefault();
        report("context_menu");
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (s.block_copy && mod && ["c", "x", "a"].includes(k) && !(k === "a" && (e.target as HTMLElement).tagName.match(/INPUT|TEXTAREA/))) {
        e.preventDefault();
        report("copy");
      }
      if (s.block_paste && mod && k === "v") {
        e.preventDefault();
        report("paste");
      }
      if (s.block_shortcuts) {
        if (k === "f12" || (mod && e.shiftKey && ["i", "j", "c"].includes(k)) || (mod && k === "u")) {
          e.preventDefault();
          report("devtools");
        } else if (mod && ["p", "s"].includes(k)) {
          e.preventDefault();
          report(k === "p" ? "print" : "shortcut");
        } else if (k === "printscreen") report("shortcut");
      }
    };
    // Page cachée (autre application, onglet, écran du téléphone éteint) : tolérée moins de 3 s,
    // au-delà l'infraction est enregistrée au retour avec sa durée.
    let hiddenAt = 0;
    const onVis = () => {
      if (!s.detect_tab_switch) return;
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt) {
        const ms = Date.now() - hiddenAt;
        hiddenAt = 0;
        if (ms >= 3000 && !finished.current) report("tab_switch", { duree_s: Math.round(ms / 100) / 10 });
      }
    };
    let blurT: ReturnType<typeof setTimeout> | null = null;
    const onBlur = () => {
      if (!s.detect_tab_switch) return;
      blurT = setTimeout(() => document.visibilityState === "visible" && !document.hasFocus() && !typing() && report("blur"), 400);
    };
    const onFocus = () => blurT && clearTimeout(blurT);
    let resizeT: ReturnType<typeof setTimeout> | null = null;
    // Sur téléphone/tablette, ouvrir le clavier pour écrire réduit la hauteur de la page : ce n'est pas de la triche.
    // On ne regarde donc que la largeur sur écran tactile, et jamais pendant la saisie.
    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    const onResize = () => {
      if (!s.detect_resize) return;
      if (resizeT) clearTimeout(resizeT);
      resizeT = setTimeout(() => {
        if (typing()) return;
        const narrow = window.innerWidth < screen.availWidth * 0.8 && window.innerWidth < screen.availHeight * 0.8;
        const short = !touch && window.innerHeight < screen.availHeight * 0.7;
        if (narrow || short) report("resize", { w: window.innerWidth, h: window.innerHeight });
      }, 600);
    };
    const onFs = () => {
      if (!s.require_fullscreen || !fsSupported()) return;
      if (!fsElement() && !finished.current) {
        setFsLost(true);
        report("fullscreen_exit");
      } else setFsLost(false);
    };
    const onSelect = (e: Event) => {
      if (s.block_copy && !(e.target as HTMLElement)?.closest?.("input,textarea")) e.preventDefault();
    };
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCopy);
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("contextmenu", onContext);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    document.addEventListener("selectstart", onSelect);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("resize", onResize);
    const before = (e: BeforeUnloadEvent) => {
      if (!finished.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", before);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCopy);
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("contextmenu", onContext);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      document.removeEventListener("selectstart", onSelect);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("beforeunload", before);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, inProgress, report, JSON.stringify(settings)]);

  /* ───────── Écran toujours allumé pendant le test (Wake Lock, Chrome/Android, Safari 16.4+) ───────── */
  useEffect(() => {
    if (!started || !inProgress) return;
    type Lock = { release: () => Promise<void> };
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<Lock> } }).wakeLock;
    if (!wl) return;
    let lock: Lock | null = null;
    let off = false;
    const take = () => {
      if (off || document.visibilityState !== "visible") return;
      wl.request("screen")
        .then((l) => (off ? void l.release() : (lock = l)))
        .catch(() => {});
    };
    take();
    // Le verrou est perdu quand la page est cachée : on le reprend au retour
    document.addEventListener("visibilitychange", take);
    return () => {
      off = true;
      document.removeEventListener("visibilitychange", take);
      void lock?.release().catch(() => {});
    };
  }, [started, inProgress]);

  /* ───────── Caméra ───────── */
  const startCamera = useCallback(async () => {
    try {
      // 640×480 : assez de détails pour repérer un petit téléphone tenu au-dessus de l'écran
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      // Caméra relancée : la vidéo déjà affichée reçoit le nouveau flux
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => {});
      }
      setCamState("on");
      stream.getVideoTracks()[0].addEventListener("ended", () => {
        // Écran éteint ou page cachée : le téléphone coupe la caméra ; elle est relancée au retour (sans infraction)
        if (document.visibilityState === "hidden") return;
        setCamState("denied");
        report("camera_lost");
      });
      report("camera_on");
      return true;
    } catch {
      setCamState("denied");
      report("camera_denied");
      return false;
    }
  }, [report]);

  // Retour sur la page après un écran éteint : caméra coupée par le téléphone → on la relance
  useEffect(() => {
    if (!started || !inProgress || !settings.camera) return;
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      const t = streamRef.current?.getVideoTracks()[0];
      if (!t || t.readyState === "ended") void startCamera();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [started, inProgress, settings.camera, startCamera]);

  // Une seule vidéo, toujours affichée (même réduite) et lancée explicitement :
  // une vidéo cachée (display:none) est mise en pause par les navigateurs mobiles et l'IA verrait une image figée.
  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && streamRef.current) {
      if (el.srcObject !== streamRef.current) el.srcObject = streamRef.current;
      void el.play().catch(() => {});
    }
  }, []);

  /** L'étudiant peut afficher ou masquer son visage (la surveillance continue dans les deux cas). */
  const [selfView, setSelfView] = useState(() => {
    try {
      return localStorage.getItem("exam:self-view") !== "0";
    } catch {
      return true;
    }
  });
  const toggleSelfView = () =>
    setSelfView((v) => {
      try {
        localStorage.setItem("exam:self-view", v ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !v;
    });


  /* ───────── Surveillance IA : analyse sur l'appareil ; seule une situation suspecte est photographiée,
   *            et la photo reste sur l'appareil jusqu'au dépôt ───────── */
  /* Tout le nécessaire de la surveillance IA (moteur + modèles, ~30 Mo, gardés ensuite en cache)
   * est chargé dès l'ouverture de la page, AVANT le début du test : l'analyse démarre tout de suite. */
  const [aiPrep, setAiPrep] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const needAi = !!settings.camera && !!settings.ai_proctoring && inProgress;
  useEffect(() => {
    if (!needAi) return;
    let off = false;
    setAiPrep((p) => (p === "ready" ? p : "loading"));
    loadProctorModels()
      .then(() => !off && setAiPrep("ready"))
      .catch(() => !off && setAiPrep("error"));
    return () => {
      off = true;
    };
  }, [needAi]);

  const evidenceSent = useRef(0);
  const lastTypedAt = useRef(0);
  useEffect(() => {
    const mark = () => (lastTypedAt.current = Date.now());
    document.addEventListener("input", mark, true);
    document.addEventListener("keydown", mark, true);
    return () => {
      document.removeEventListener("input", mark, true);
      document.removeEventListener("keydown", mark, true);
    };
  }, []);
  const sendEvidence = useCallback(
    (flag: Flag) => {
      const v = videoRef.current;
      // Au plus 12 photos-preuves par tentative (stockage et réseau limités)
      if (!v || !v.videoWidth || finished.current || evidenceSent.current >= 12) return;
      evidenceSent.current++;
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = Math.round((320 * v.videoHeight) / v.videoWidth);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(
        (b) => {
          if (!b) return;
          queueEvidence(attemptId, "ai_evidence", b, { reason: flag.type, ...flag.detail });
        },
        "image/jpeg",
        0.6
      );
    },
    [attemptId]
  );

  const aiStatus = useAiProctor(
    videoRef,
    started && inProgress && !!settings.camera && !!settings.ai_proctoring && camState === "on",
    (flag) => {
      if (finished.current) return;
      report(flag.type, flag.detail); // journal (envoyé avec le dépôt), non compté comme infraction
      sendEvidence(flag);
      warnCheat(flag.detail.camera_couverte ? "Caméra couverte" : FLAG_LABEL[flag.type], "Une photo a été enregistrée pour votre enseignant. Restez seul, face à la caméra, sans téléphone ni document.", violationsRef.current);
    },
    (error) => report("ai_unavailable", { error }),
    // En train d'écrire (frappe il y a moins de 4 s dans un champ) : regarder le clavier est normal
    () => typing() && Date.now() - lastTypedAt.current < 4000
  );

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      micRef.current?.getTracks().forEach((t) => t.stop());
    },
    []
  );

  /* ───────── Micro : détection de parole (niveau sonore analysé sur l'appareil, rien n'est enregistré) ───────── */
  const startMic = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false }, video: false });
      micRef.current?.getTracks().forEach((t) => t.stop());
      micRef.current = s;
      setMic(s);
      return true;
    } catch {
      return false;
    }
  }, []);
  useVoiceDetector(mic, started && inProgress && !!settings.detect_voice, (f) => {
    if (finished.current) return;
    report("ai_voice", f.detail); // journal envoyé au dépôt ; non compté comme infraction
    warnCheat("Parole détectée", "Vous parlez pendant le test. Le test se fait seul et en silence : c'est signalé à votre enseignant.", violationsRef.current);
  });
  // Retour après écran éteint : micro coupé par le téléphone → relancé
  useEffect(() => {
    if (!started || !inProgress || !settings.detect_voice) return;
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      const t = micRef.current?.getAudioTracks()[0];
      if (!t || t.readyState === "ended") void startMic();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [started, inProgress, settings.detect_voice, startMic]);

  const begin = async () => {
    // Plein écran EN PREMIER : Safari ne l'accepte que tout de suite après le clic,
    // pas après la demande d'accès à la caméra. Sur iPhone (pas de plein écran pour les pages), on passe.
    if (settings.require_fullscreen && fsSupported() && !fsElement()) {
      try {
        await enterFullscreen();
      } catch {
        toast.error("Plein écran requis", "Votre navigateur a refusé le plein écran. Réessayez.");
        return;
      }
    }
    if (settings.camera) {
      const ok = await startCamera();
      if (!ok) {
        if (fsElement()) void exitFullscreen();
        toast.error("Caméra requise", "Autorisez l'accès à la caméra pour passer ce test.");
        return;
      }
    }
    if (settings.detect_voice && !micRef.current) {
      const ok = await startMic();
      if (!ok) {
        if (fsElement()) void exitFullscreen();
        toast.error("Micro requis", "Autorisez l'accès au micro pour passer ce test (aucun son n'est enregistré).");
        return;
      }
    }
    report(Object.keys(answers).length ? "resume" : "start");
    if (qTimer && qStart === null) setQStart(Date.now() + offset.current);
    setStarted(true);
  };

  /* ───────── Rendu ───────── */
  const questions = data?.questions || [];
  const isAnswered = (q: AttemptQuestion) => {
    if (q.type === "file") return Boolean(files[q.id]);
    const v = answers[q.id];
    return !(v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length));
  };
  const answeredCount = questions.filter(isAnswered).length;
  const perPage = onePerPage(settings);
  const lockBack = noGoingBack(settings);
  const qTimer = perQuestionTimer(settings);
  const visibleQs = perPage ? questions.slice(page, page + 1) : questions;
  const unansweredRequired = questions.filter((q) => q.required && !isAnswered(q));
  const serverNow = () => Date.now() + offset.current;

  const goto = (p: number) => {
    if (lockBack && p < maxPage) return;
    setPage(p);
    setMaxPage((m) => Math.max(m, p));
    if (qTimer) setQStart(serverNow());
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navDisabled = (i: number) => Boolean(lockBack && (i < maxPage || i > maxPage));

  /* ───────── Position et minuteur par question, gardés sur l'appareil (rechargement de la page) ───────── */
  const navKey = `attempt:${attemptId}:nav`;
  const navLoaded = useRef(false);
  useEffect(() => {
    if (!data || navLoaded.current || !perPage) return;
    navLoaded.current = true;
    try {
      const n = JSON.parse(localStorage.getItem(navKey) || "null") as { page: number; maxPage: number; qStart: number | null } | null;
      if (n && n.page < questions.length) {
        setPage(n.page);
        setMaxPage(Math.max(n.page, n.maxPage || 0));
        if (n.qStart) setQStart(n.qStart);
      }
    } catch {
      /* ignore */
    }
  }, [data, perPage, navKey, questions.length]);
  useEffect(() => {
    if (!navLoaded.current || !inProgress) return;
    try {
      localStorage.setItem(navKey, JSON.stringify({ page, maxPage, qStart }));
    } catch {
      /* ignore */
    }
  }, [page, maxPage, qStart, inProgress, navKey]);

  const qDuration = qTimer && questions[page] ? questionSeconds(settings, questions[page].id) * 1000 : 0;
  const qRemaining = qTimer && qStart !== null ? Math.max(0, qDuration - (now + offset.current - qStart)) : null;

  // Temps d'une question écoulé : question suivante (plusieurs d'un coup si la page était fermée), dépôt après la dernière
  useEffect(() => {
    if (!qTimer || !started || !inProgress || qStart === null || finished.current || !questions.length) return;
    const t = now + offset.current;
    let p = page;
    let s0 = qStart;
    while (p < questions.length && t - s0 >= questionSeconds(settings, questions[p].id) * 1000) {
      s0 += questionSeconds(settings, questions[p].id) * 1000;
      p++;
    }
    if (p === page) return;
    if (p >= questions.length) {
      finished.current = true;
      toast.warning("Temps écoulé", "Dernière question terminée : votre copie est déposée automatiquement.");
      setTimeout(() => submit("timeout"), Math.floor(Math.random() * 45_000));
      return;
    }
    toast.warning(`Temps écoulé pour la question ${page + 1}`, "Question suivante.");
    setPage(p);
    setMaxPage((m) => Math.max(m, p));
    setQStart(s0);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, qTimer, started, inProgress, qStart, page]);
  const jump = (i: number) => {
    if (perPage) goto(i);
    else document.getElementById(`q-${questions[i].id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  /** Sortie du test : remplace l'historique pour ne pas revenir sur la copie par « Précédent ». */
  const leave = (href: string) => {
    navStart();
    router.replace(href);
  };

  const fmtRemaining = useMemo(() => {
    const ms = qTimer ? qRemaining : remaining;
    if (ms === null) return null;
    const s = Math.ceil(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }, [remaining, qRemaining, qTimer]);

  if (error)
    return (
      <Centered>
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <p className="mt-4 font-medium">{error}</p>
        <Link href="/student/exams" className="mt-4 inline-block text-sm text-accent hover:underline">
          ← Retour à mes tests
        </Link>
      </Centered>
    );
  if (!data)
    return (
      <Centered>
        <Spinner size="lg" className="mx-auto" />
        <p className="mt-3 text-sm text-muted">Chargement du test…</p>
      </Centered>
    );

  const backHref = `/student/exams/${data.exam_id}`;

  /* ── Résultat ── */
  if (!inProgress) {
    const pct = data.score != null && data.max_score ? (data.score / data.max_score) * 100 : null;
    return (
      <div className="min-h-screen bg-bg">
        <TopBar title={data.title} />
        <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
          <section className="border-b border-line pb-8">
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-success-600 dark:text-success-400">
              <CheckCircle2 className="h-4 w-4" /> Copie déposée
              {data.submitted_at && <span className="font-normal text-muted">· {fmtDateTime(data.submitted_at)}</span>}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">{data.title}</h1>
            {data.submit_reason === "timeout" && <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">Dépôt automatique : le temps imparti était écoulé.</p>}
            {data.submit_reason === "violations" && <p className="mt-2 text-sm text-red-600 dark:text-red-400">Dépôt automatique : trop d&apos;infractions aux règles du test.</p>}

            {data.results_visible && data.score !== null ? (
              <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-3">
                <div className={cn("text-5xl font-semibold tabular", pct != null && (pct >= 50 ? "text-success-600 dark:text-success-400" : "text-red-600 dark:text-red-400"))}>
                  {fmtScore(data.score)}
                  <span className="text-xl font-normal text-muted"> / {fmtScore(data.max_score)}</span>
                </div>
                {data.status === "pending_review" && <p className="w-full text-xs text-amber-600 dark:text-amber-400">Note provisoire : des questions ouvertes restent à corriger.</p>}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">
                {data.status === "pending_review"
                  ? "Certaines questions sont corrigées par l'enseignant. La note sera publiée après correction."
                  : "Votre note sera communiquée ultérieurement."}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => leave("/student/exams")} icon={<ArrowLeft className="h-4 w-4" />}>
                Mes tests
              </Button>
              <Button variant="ghost" onClick={() => leave(backHref)}>
                Détails du test
              </Button>
            </div>
          </section>

          <section className="pt-8">
            <h2 className="text-sm font-semibold">Surveillance du test</h2>
            {!data.incidents?.length ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-success-600 dark:text-success-400">
                <ShieldCheck className="h-4 w-4 shrink-0" /> Aucune tentative de triche enregistrée.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">
                  {data.incidents.length} tentative(s) enregistrée(s) et transmise(s) à votre enseignant :
                </p>
                <ol className="mt-3 divide-y divide-line border-y border-line">
                  {data.incidents.map((e, k) => (
                    <li key={k} className="flex items-start gap-3 py-2.5 text-sm">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{incidentLabel(e.type, e.detail)}</span>
                        {typeof e.detail?.duree_s === "number" && <span className="text-muted"> · {e.detail.duree_s} s</span>}
                      </span>
                      <span className="shrink-0 text-xs text-muted tabular">{new Date(e.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        </main>
      </div>
    );
  }

  /* ── Écran d'accueil ── */
  if (!started) {
    const active: { key: string; label: string }[] = [
      ...(perPage ? [{ key: "page", label: "Une question à la fois" }] : []),
      ...(lockBack ? [{ key: "back", label: "Pas de retour aux questions précédentes" }] : []),
      ...(qTimer ? [{ key: "qt", label: "Temps limité pour chaque question" }] : []),
      ...RULES.filter((r) => settings[r.key]),
    ];
    const qTotal = qTimer ? totalSeconds(settings, questions.map((q) => q.id)) : 0;
    const totalMin = data.deadline_at ? Math.round((new Date(data.deadline_at).getTime() - new Date(data.started_at).getTime()) / 60000) : null;
    return (
      <div className="min-h-screen bg-bg">
        <TopBar title={data.title} back={backHref} />
        <main className="mx-auto max-w-2xl px-4 py-10">
          <p className="text-sm text-muted">Bonjour {studentName.split(" ").slice(-1)[0] || studentName},</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{data.title}</h1>

          <dl className="mt-6 grid grid-cols-3 divide-x divide-line border-y border-line">
            <Stat label="Questions" value={String(questions.length)} />
            <Stat label="Points" value={fmtScore(data.max_score)} />
            <Stat
              label={qTimer ? "Durée totale" : answeredCount ? "Temps restant" : "Durée"}
              value={qTimer ? fmtSeconds(qTotal) : (fmtRemaining ?? (totalMin ? `${totalMin} min` : "Libre"))}
            />
          </dl>

          {qTimer && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
              <Timer className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Chaque question a son propre temps. Quand il est écoulé, la question suivante s&apos;affiche toute seule et vous ne pouvez pas revenir en
                arrière. Le chronomètre démarre dès que vous cliquez sur « {answeredCount ? "Reprendre" : "Commencer"} ».
              </span>
            </p>
          )}

          {answeredCount > 0 && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-accent-soft px-4 py-2.5 text-sm text-accent">
              <RotateCcw className="h-4 w-4" /> Reprise : {answeredCount} réponse(s) déjà enregistrée(s).
            </p>
          )}

          {data.instructions && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold">Consignes</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{data.instructions}</p>
            </section>
          )}

          {active.length > 0 && (
            <section className="mt-8">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="h-4 w-4 text-accent" /> Règles du test
              </h2>
              <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {active.map((r) => (
                  <li key={r.key} className="flex items-center gap-2 text-sm text-muted">
                    <Check className="h-4 w-4 shrink-0 text-success-600 dark:text-success-400" /> {r.label}
                  </li>
                ))}
              </ul>
              {!!settings.max_violations && (
                <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">
                  Au-delà de {settings.max_violations} infraction(s), la copie est déposée automatiquement.
                </p>
              )}
            </section>
          )}

          {data.attachments.length > 0 && (
            <section className="mt-8">
              <h2 className="text-sm font-semibold">Documents</h2>
              <div className="mt-3">
                <AttachmentList items={data.attachments} />
              </div>
            </section>
          )}

          {settings.camera && camState === "denied" && (
            <div className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              <p className="flex items-center gap-2 font-medium">
                <CameraOff className="h-4 w-4 shrink-0" /> La caméra est bloquée
              </p>
              <p className="mt-1">{CAMERA_HELP}</p>
              <p className="mt-1">Puis touchez à nouveau « {answeredCount ? "Reprendre" : "Commencer"} le test » : l&apos;autorisation sera redemandée.</p>
            </div>
          )}

          {needAi && (
            <p
              className={cn(
                "mt-8 flex items-center gap-2 text-sm",
                aiPrep === "ready" ? "text-success-600 dark:text-success-400" : aiPrep === "error" ? "text-amber-600 dark:text-amber-400" : "text-muted"
              )}
            >
              {aiPrep === "ready" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : aiPrep === "error" ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
              {aiPrep === "ready"
                ? "Surveillance prête"
                : aiPrep === "error"
                  ? "La surveillance IA n'a pas pu se charger sur cet appareil. Vérifiez la connexion puis rechargez la page."
                  : "Préparation de la surveillance… (la première fois peut prendre quelques secondes)"}
            </p>
          )}

          <Button
            variant="primary"
            size="lg"
            className={cn("w-full", needAi ? "mt-4" : "mt-10")}
            onClick={begin}
            disabled={needAi && aiPrep === "loading"}
            icon={settings.require_fullscreen ? <Maximize className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          >
            {needAi && aiPrep === "loading" ? "Préparation…" : answeredCount ? "Reprendre le test" : "Commencer le test"}
          </Button>
          <p className="mt-3 text-center text-xs text-faint">Vos réponses sont gardées sur cet appareil et envoyées au dépôt de la copie.</p>
        </main>
      </div>
    );
  }

  /* ── Test en cours ── */
  const lowTime = qTimer ? qRemaining !== null && (qRemaining < 10_000 || qRemaining < qDuration * 0.2) : remaining !== null && remaining < 5 * 60000;
  const progress = questions.length ? (answeredCount / questions.length) * 100 : 0;
  const totalMs = data.deadline_at ? Math.max(1, new Date(data.deadline_at).getTime() - new Date(data.started_at).getTime()) : 0;

  return (
    <div className={cn("min-h-screen bg-bg", settings.block_copy && "no-select")}>
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <LogoMark size={26} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{data.title}</div>
            <div className="flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-xs text-muted [&>span]:truncate">
              <span className="inline-flex items-center gap-1">
                <Check className="h-3 w-3 shrink-0" /> <span className="truncate">Réponses gardées sur cet appareil</span>
              </span>
            </div>
          </div>

          <NetBadge state={net} />
          {violations > 0 && (
            <span className="hidden items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-xs font-medium text-red-600 sm:inline-flex dark:bg-red-500/10 dark:text-red-400">
              <AlertTriangle className="h-3.5 w-3.5" /> {violations}
              {settings.max_violations ? `/${settings.max_violations}` : ""}
            </span>
          )}
          {fmtRemaining && (
            <div
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-mono sm:px-3 text-[15px] font-semibold tabular",
                lowTime ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400" : "bg-subtle text-fg"
              )}
            >
              {qTimer ? <Timer className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              {qTimer && <span className="hidden text-xs font-medium sm:inline">Q{page + 1}</span>} {fmtRemaining}
            </div>
          )}
          <Button variant="success" size="sm" icon={<Send className="h-4 w-4" />} onClick={() => setConfirmOpen(true)}>
            <span className="hidden sm:inline">Déposer</span>
          </Button>
        </div>
        {/* Barre : temps restant (ou progression si pas de minuterie) */}
        <div className="h-0.5 bg-hover">
          <div
            className={cn("h-full transition-all", lowTime ? "bg-red-500" : "bg-brand-500")}
            style={{
              width: `${qTimer && qRemaining !== null && qDuration ? (qRemaining / qDuration) * 100 : remaining !== null && totalMs ? (remaining / totalMs) * 100 : progress}%`,
            }}
          />
        </div>
      </header>

      {/* Connexion perdue : rien n'est perdu, tout est gardé sur l'appareil */}
      {!online && !queuedSubmit && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              <b>Connexion perdue.</b> Continuez normalement : vos réponses sont gardées sur cet appareil. Il faudra du réseau seulement pour
              déposer la copie. Ne fermez pas cette page.
            </span>
          </div>
        </div>
      )}

      {net === "weak" && (
        <div className="border-b border-amber-200 bg-amber-50/70 px-4 py-1.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <Wifi className="h-3.5 w-3.5 shrink-0" /> Connexion faible : pas de souci, vos réponses restent sur l&apos;appareil jusqu&apos;au dépôt.
          </div>
        </div>
      )}

      {/* Navigation mobile */}
      <div className="no-scrollbar sticky top-[58px] z-20 flex gap-1.5 overflow-x-auto border-b border-line bg-bg px-4 py-2 lg:hidden">
        {questions.map((q, i) => (
          <QChip key={q.id} n={i + 1} answered={isAnswered(q)} current={perPage ? i === page : false} disabled={navDisabled(i)} onClick={() => jump(i)} />
        ))}
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <div>
              <div className="flex items-baseline justify-between">
                <p className="text-xs font-medium text-muted">Progression</p>
                <p className="text-xs tabular text-muted">
                  <b className="text-fg">{answeredCount}</b> / {questions.length}
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-hover">
                <div className="h-full rounded-full bg-success-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-4 grid grid-cols-5 gap-1.5">
                {questions.map((q, i) => (
                  <QChip key={q.id} n={i + 1} answered={isAnswered(q)} current={perPage ? i === page : false} disabled={navDisabled(i)} onClick={() => jump(i)} />
                ))}
              </div>
              <div className="mt-3 flex gap-3 text-[11px] text-faint">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-brand-500" /> Répondue
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm border border-line-strong" /> À faire
                </span>
              </div>
            </div>

            {data.attachments.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted">Documents</p>
                <AttachmentList items={data.attachments} compact />
              </div>
            )}
          </div>
        </aside>

        <main className="min-w-0">
          <div className="divide-y divide-line">
          {visibleQs.map((q) => {
            const i = questions.indexOf(q);
            return (
              <section key={q.id} id={`q-${q.id}`} className="scroll-mt-28 py-8 first:pt-0 sm:py-10 sm:first:pt-2">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-semibold text-accent">
                    Question {i + 1} <span className="font-normal text-faint">sur {questions.length}</span>
                    {q.required && <span className="ml-1 text-red-500">*</span>}
                  </span>
                  <span className="text-xs text-muted tabular">
                    {fmtScore(q.points)} pt{q.points > 1 ? "s" : ""}
                  </span>
                </div>
                {qTimer && qRemaining !== null && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Timer className="h-3.5 w-3.5" /> Temps pour cette question
                      </span>
                      <b className={cn("font-mono tabular", lowTime ? "text-red-600 dark:text-red-400" : "text-fg")}>{fmtRemaining}</b>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-hover">
                      <div
                        className={cn("h-full rounded-full transition-[width] duration-1000 ease-linear", lowTime ? "bg-red-500" : "bg-brand-500")}
                        style={{ width: `${qDuration ? (qRemaining / qDuration) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                )}
                <p className="mt-2 whitespace-pre-wrap text-lg font-medium leading-relaxed">{q.prompt}</p>
                <QuestionAttachment q={q} />
                <div className="mt-5">
                  <AnswerInput q={q} value={answers[q.id]} fileName={files[q.id]} onChange={(v) => setAnswer(q.id, v)} attemptId={attemptId} onFile={(n) => setFiles((f) => ({ ...f, [q.id]: n }))} />
                </div>
              </section>
            );
          })}
          </div>

          {perPage ? (
            <div className="space-y-2 border-t border-line pt-5">
            <div className="flex items-center justify-between gap-3">
              {lockBack ? (
                <span />
              ) : (
                <Button variant="ghost" disabled={page === 0} onClick={() => goto(page - 1)} icon={<ArrowLeft className="h-4 w-4" />}>
                  Précédente
                </Button>
              )}
              {page < questions.length - 1 ? (
                <Button variant="primary" onClick={() => goto(page + 1)}>
                  Suivante <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="success" onClick={() => setConfirmOpen(true)} icon={<Send className="h-4 w-4" />}>
                  Terminer et déposer
                </Button>
              )}
            </div>
            {lockBack && page < questions.length - 1 && (
              <p className="text-right text-xs text-faint">Après « Suivante », vous ne pourrez plus revenir à cette question.</p>
            )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 border-t border-line py-8">
              <Button variant="success" size="lg" onClick={() => setConfirmOpen(true)} icon={<Send className="h-4 w-4" />}>
                Terminer et déposer
              </Button>
              <p className="text-xs text-faint">
                {answeredCount} / {questions.length} question(s) répondue(s)
              </p>
            </div>
          )}
        </main>
      </div>

      {queuedSubmit && (
        <div className="fixed inset-0 z-[150] grid place-items-center bg-bg/95 p-6 text-center">
          <div className="max-w-sm">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <CloudOff className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">Dépôt en attente de connexion</h2>
            <p className="mt-2 text-sm text-muted">
              Votre copie est prête et gardée sur cet appareil. Elle sera déposée automatiquement dès que la connexion reviendra.
              <b className="text-fg"> Ne fermez pas cette page.</b>
            </p>
            <Button variant="primary" className="mt-6" loading={submitting} onClick={() => submit(queuedSubmit)}>
              Réessayer maintenant
            </Button>
          </div>
        </div>
      )}

      {settings.camera && camState !== "off" && (
        <SelfView
          attach={attachVideo}
          camOn={camState === "on"}
          show={selfView}
          onToggle={toggleSelfView}
          ai={settings.ai_proctoring ? aiStatus : null}
          onRetry={async () => {
            if (!(await startCamera())) toast.error("Caméra toujours bloquée", CAMERA_HELP);
          }}
        />
      )}

      {/* Tentative de triche : cadre rouge autour de l'écran + fenêtre d'avertissement */}
      {flash && <div aria-hidden className="pointer-events-none fixed inset-0 z-[180] animate-pulse border-[6px] border-red-600 shadow-[inset_0_0_40px_rgba(220,38,38,0.45)]" />}
      {cheatAlert && (
        <div role="alertdialog" aria-modal className="fixed inset-0 z-[190] grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-red-600 bg-surface shadow-2xl">
            <div className="flex items-center gap-3 bg-red-600 px-5 py-3 text-white">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <p className="font-semibold">Tentative de triche détectée</p>
            </div>
            <div className="px-5 py-4">
              <p className="font-medium">{cheatAlert.title}</p>
              <p className="mt-1 text-sm text-muted">{cheatAlert.body}</p>
              {cheatAlert.n > 0 && (
                <p className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
                  Infractions : {cheatAlert.n}
                  {settings.max_violations ? ` / ${settings.max_violations}` : ""}
                </p>
              )}
              <Button variant="danger" className="mt-4 w-full" onClick={() => setCheatAlert(null)}>
                J&apos;ai compris, je reprends le test
              </Button>
            </div>
          </div>
        </div>
      )}

      {fsLost && settings.require_fullscreen && (
        <div className="fixed inset-0 z-[200] grid place-items-center bg-navy-950/95 p-6 text-center text-white">
          <div>
            <Maximize className="mx-auto h-10 w-10" />
            <p className="mt-4 text-xl font-semibold">Plein écran requis</p>
            <p className="mt-1 text-sm text-white/70">La sortie du plein écran a été enregistrée. Revenez en plein écran pour continuer.</p>
            <Button variant="accent" className="mt-6" onClick={() => void enterFullscreen().catch(() => {})}>
              Revenir en plein écran
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Déposer votre copie ?"
        footer={
          <>
            <Button onClick={() => setConfirmOpen(false)}>Continuer</Button>
            <Button variant="success" loading={submitting} onClick={() => submit("submit")} icon={<Send className="h-4 w-4" />}>
              Déposer définitivement
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-4">
          <div className="text-3xl font-semibold tabular">
            {answeredCount}
            <span className="text-base font-normal text-muted"> / {questions.length}</span>
          </div>
          <p className="text-sm text-muted">question(s) répondue(s). Après le dépôt, vous ne pourrez plus modifier vos réponses.</p>
        </div>
        {unansweredRequired.length > 0 && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            Obligatoire(s) sans réponse : {unansweredRequired.map((q) => questions.indexOf(q) + 1).join(", ")}
          </p>
        )}
      </Modal>
    </div>
  );
}

/**
 * Caméra de l'étudiant, sur ordinateur comme sur mobile.
 * « Voir mon visage » : petite vignette en miroir, qu'on peut changer de coin ou réduire.
 * Réduite, la vidéo reste dans la page (1 px) : la surveillance continue, seule l'image est masquée.
 */
function SelfView({
  attach,
  camOn,
  show,
  onToggle,
  ai,
  onRetry,
}: {
  onRetry: () => void;
  attach: (el: HTMLVideoElement | null) => void;
  camOn: boolean;
  show: boolean;
  onToggle: () => void;
  ai: AiStatus | null;
}) {
  const [left, setLeft] = useState(false);
  const aiLabel = ai === "active" ? "IA active" : ai === "loading" ? "IA…" : ai === "unavailable" ? "IA indisponible" : null;
  return (
    <div className={cn("fixed bottom-3 z-[60] print:hidden sm:bottom-4", left ? "left-3 sm:left-4" : "right-3 sm:right-4")}>
      {show ? (
        <div className="relative w-28 overflow-hidden rounded-xl bg-navy-950 shadow-lg ring-2 ring-white/80 dark:ring-white/20 sm:w-44">
          <div className="aspect-[4/3]">
            {camOn ? (
              <video ref={attach} muted playsInline autoPlay onClick={() => setLeft((x) => !x)} className="h-full w-full -scale-x-100 cursor-pointer object-cover" title="Changer de coin" />
            ) : (
              <button onClick={onRetry} className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center text-[11px] font-medium text-white">
                <CameraOff className="h-5 w-5 text-red-400" />
                Réactiver la caméra
              </button>
            )}
          </div>
          <div className="absolute inset-x-0 top-0 flex items-center gap-1 bg-gradient-to-b from-black/60 to-transparent px-1.5 pb-3 pt-1 text-[10px] font-medium text-white">
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", camOn ? "animate-pulse bg-red-500" : "bg-slate-400")} />
            <span className="truncate">{camOn ? aiLabel ?? "Caméra" : "Caméra coupée"}</span>
            <button onClick={onToggle} className="ml-auto grid h-5 w-5 shrink-0 place-items-center rounded bg-black/40 hover:bg-black/60" title="Masquer mon visage" aria-label="Masquer mon visage">
              <EyeOff className="h-3 w-3" />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={onToggle}
          className="flex h-9 items-center gap-1.5 rounded-full bg-navy-950 pl-2.5 pr-3 text-xs font-medium text-white shadow-lg ring-2 ring-white/80 dark:ring-white/20"
          title="Voir mon visage"
        >
          <span className={cn("h-2 w-2 rounded-full", camOn ? "animate-pulse bg-red-500" : "bg-slate-400")} />
          <Eye className="h-3.5 w-3.5" /> {camOn ? "Voir mon visage" : "Caméra coupée"}
          {/* Vidéo réduite mais présente : la surveillance continue */}
          {camOn && <video ref={attach} muted playsInline autoPlay aria-hidden className="pointer-events-none h-px w-px opacity-[0.01]" />}
        </button>
      )}
    </div>
  );
}

/** Libellé d'une tentative de triche (infraction ou alerte de la surveillance IA) */
function incidentLabel(type: string, detail?: Record<string, unknown> | null) {
  if (type === "ai_no_face" && detail?.camera_couverte) return "Caméra couverte";
  if (type === "tab_switch") return "Test quitté (autre application, onglet ou écran éteint)";
  if (type === "ai_voice") return `Parole détectée${typeof detail?.parole_s === "number" ? ` (${detail.parole_s} s en ${detail.fenetre_s ?? 15} s)` : ""}`;
  return VIOLATION_LABEL[type] ?? (FLAG_LABEL as Record<string, string>)[type] ?? type;
}

/** Rond (choix unique) ou case (choix multiples) */
function Mark({ on, multi }: { on: boolean; multi: boolean }) {
  return (
    <span
      className={cn(
        "grid h-5 w-5 shrink-0 place-items-center border-2 transition",
        multi ? "rounded" : "rounded-full",
        on ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong bg-surface"
      )}
    >
      {on && (multi ? <Check className="h-3.5 w-3.5" /> : <span className="h-2 w-2 rounded-full bg-white" />)}
    </span>
  );
}

/** Badge réseau toujours visible pendant le test */
function NetBadge({ state }: { state: "online" | "weak" | "offline" }) {
  const cfg = {
    online: { icon: <Wifi className="h-3.5 w-3.5" />, label: "En ligne", cls: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400", dot: "bg-success-500" },
    weak: { icon: <Wifi className="h-3.5 w-3.5" />, label: "Faible", cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300", dot: "bg-amber-500" },
    offline: { icon: <WifiOff className="h-3.5 w-3.5" />, label: "Hors ligne", cls: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400", dot: "bg-red-500" },
  }[state];
  return (
    <span
      role="status"
      title={state === "online" ? "Connexion OK" : state === "weak" ? "Connexion faible" : "Pas de connexion : réponses gardées sur l'appareil"}
      className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium", cfg.cls)}
    >
      <span className="relative flex h-2 w-2">
        {state !== "online" && <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", cfg.dot)} />}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", cfg.dot)} />
      </span>
      {cfg.icon}
      <span className={cn(state === "online" && "hidden sm:inline")}>{cfg.label}</span>
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3 text-center">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular">{value}</dd>
    </div>
  );
}

function QChip({ n, answered, current, disabled, onClick }: { n: number; answered: boolean; current: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "h-8 min-w-8 shrink-0 rounded-lg px-1.5 text-xs font-semibold tabular transition disabled:cursor-not-allowed disabled:opacity-35",
        answered ? "bg-brand-500 text-white hover:bg-brand-600" : "border border-line-strong text-muted hover:border-brand-400 hover:text-fg",
        current && "ring-2 ring-brand-500 ring-offset-2 ring-offset-bg"
      )}
    >
      {n}
    </button>
  );
}

function AnswerInput({
  q,
  value,
  fileName,
  onChange,
  attemptId,
  onFile,
}: {
  q: AttemptQuestion;
  value: unknown;
  fileName?: string;
  onChange: (v: unknown) => void;
  attemptId: string;
  onFile: (name: string) => void;
}) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  if (q.type === "single" || q.type === "true_false" || q.type === "multiple") {
    const multi = q.type === "multiple";
    const sel = multi ? new Set((value as string[]) || []) : new Set(value ? [String(value)] : []);
    const hasImages = q.options.some((o) => o.image_url);
    return (
      <div className={cn(hasImages ? "grid gap-3 sm:grid-cols-2" : "-mx-3 flex flex-col")}>
        {multi && <p className={cn("mb-1 text-xs text-muted", hasImages ? "sm:col-span-2" : "px-3")}>Plusieurs réponses possibles</p>}
        {q.options.map((o, i) => {
          const on = sel.has(o.id);
          return (
            <button
              key={o.id}
              onClick={() => {
                if (multi) {
                  const n = new Set(sel);
                  n.has(o.id) ? n.delete(o.id) : n.add(o.id);
                  onChange([...n]);
                } else onChange(on ? null : o.id);
              }}
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              className={cn(
                "flex w-full gap-3 text-left text-[15px] transition",
                hasImages
                  ? cn("flex-col rounded-xl p-2", on ? "bg-accent-soft ring-2 ring-brand-500" : "ring-1 ring-line hover:ring-brand-300")
                  : cn("items-center rounded-lg px-3 py-3", on ? "bg-accent-soft font-medium" : "hover:bg-subtle")
              )}
            >
              {!hasImages && <Mark on={on} multi={multi} />}
              {hasImages ? (
                <>
                  {o.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={o.image_url} alt={o.label || `Choix ${String.fromCharCode(65 + i)}`} loading="lazy" className="max-h-52 w-full rounded-lg bg-white object-contain" />
                  ) : null}
                  <span className="flex items-center gap-2.5 px-1 pb-1">
                    <Mark on={on} multi={multi} />
                    <span className="min-w-0 break-words">{o.label || `Choix ${String.fromCharCode(65 + i)}`}</span>
                  </span>
                </>
              ) : (
                <span className="min-w-0 flex-1 break-words">{o.label}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }
  if (q.type === "long_text") {
    const text = (value as string) || "";
    return (
      <div>
        <textarea
          value={text}
          onChange={(e) => onChange(e.target.value)}
          rows={8}
          placeholder="Rédigez votre réponse…"
          className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
        />
        <p className="mt-1 text-right text-xs text-faint">{text.trim() ? text.trim().split(/\s+/).length : 0} mot(s)</p>
      </div>
    );
  }
  if (q.type === "file") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <label className={cn("inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line-strong px-5 py-4 text-sm hover:border-brand-400 hover:bg-subtle", uploading && "opacity-60")}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
          {fileName ? "Remplacer le fichier" : "Déposer un fichier"}
          <input
            type="file"
            hidden
            disabled={uploading}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setUploading(true);
              const fd = new FormData();
              fd.append("question_id", q.id);
              fd.append("file", f);
              try {
                const r = await api<{ file_name: string }>(`/api/attempts/${attemptId}/upload`, { form: fd });
                onFile(r.file_name);
                toast.success("Fichier déposé", `${f.name} (${fileSize(f.size)})`);
              } catch (err) {
                toast.error((err as Error).message);
              } finally {
                setUploading(false);
                e.target.value = "";
              }
            }}
          />
        </label>
        {fileName && (
          <FileChip name={fileName} className="w-fit max-w-full sm:min-w-[220px]" trailing={<Check className="h-4 w-4 shrink-0 text-success-600" />} />
        )}
      </div>
    );
  }
  return (
    <input
      value={(value as string) ?? ""}
      onChange={(e) => onChange(e.target.value)}
      inputMode={q.type === "number" ? "decimal" : "text"}
      placeholder={q.type === "number" ? "Votre réponse (nombre)" : "Votre réponse"}
      className="h-12 w-full max-w-md rounded-xl border border-line bg-surface px-4 text-[15px] outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
    />
  );
}

function AttachmentList({ items, compact }: { items: AttemptPayload["attachments"]; compact?: boolean }) {
  return (
    <ul className="space-y-1.5">
      {items.map((d) => (
        <li key={d.id}>
          <FileChip
            name={d.file_name}
            mime={d.mime_type}
            title={d.title}
            sizeBytes={d.size_bytes}
            href={`/api/documents/${d.id}/download?inline=1`}
            compact={compact}
            trailing={<Download className="h-3.5 w-3.5 shrink-0 text-faint" />}
          />
        </li>
      ))}
    </ul>
  );
}

function TopBar({ title, back }: { title: string; back?: string }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        {back ? (
          <Link href={back} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg" title="Retour">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        ) : (
          <LogoMark size={26} />
        )}
        <span className="truncate text-sm font-semibold">{title}</span>
        <ThemeToggle className="ml-auto" />
      </div>
    </header>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-screen place-items-center p-6 text-center">{<div>{children}</div>}</div>;
}


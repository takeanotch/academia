"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  BookOpen,
  Camera,
  CameraOff,
  Cpu,
  Crosshair,
  Eye,
  EyeOff,
  Maximize,
  Minimize,
  Play,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Square,
  UserX,
  Users,
} from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui/layout";
import { Button } from "@/components/ui/button";
import { Badge, Progress, Spinner } from "@/components/ui/feedback";
import { Switch } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  analyzeFrame,
  FLAG_HOLD_MS,
  FLAG_LABEL,
  FLAG_TYPES,
  FLAG_WEIGHT,
  headDirection,
  isLookingAway,
  KEY_POINTS,
  loadProctorModels,
  ProctorRules,
  type Delegate,
  type Flag,
  type FlagType,
  type FrameResult,
  type HeadDirection,
  type ObjInfo,
  type ProctorModels,
  type RuleState,
} from "@/components/exam/ai-proctor";

const FLAG_ICON: Record<FlagType, ReactNode> = {
  ai_no_face: <UserX />,
  ai_multi_face: <Users />,
  ai_look_away: <EyeOff />,
  ai_phone: <Smartphone />,
  ai_book: <BookOpen />,
};

const OBJ_LABEL: Record<string, string> = { "cell phone": "Téléphone", book: "Livre", person: "Personne", laptop: "Ordinateur" };
const DIR_LABEL: Record<HeadDirection, string> = { face: "Face à l'écran", gauche: "Tournée à gauche", droite: "Tournée à droite", haut: "Levée", bas: "Baissée" };

const COLORS = { ok: "#22c55e", warn: "#f59e0b", bad: "#ef4444", person: "#38bdf8", mesh: "rgba(103, 232, 249, 0.75)" };

type Live = {
  faces: number;
  dir: HeadDirection | null;
  yaw: number | null;
  pitch: number | null;
  gaze: number | null;
  objects: ObjInfo[];
  fps: number;
  ms: number;
  states: RuleState[];
};

type LogItem = Flag & { id: number; img: string | null };

const EMPTY_LIVE: Live = { faces: 0, dir: null, yaw: null, pitch: null, gaze: null, objects: [], fps: 0, ms: 0, states: [] };

/**
 * Démo en direct de la surveillance IA (admin) : même moteur et mêmes règles que pendant un test,
 * avec affichage des points du visage, des objets détectés et des signalements en temps réel.
 * Rien n'est envoyé au serveur : tout est calculé dans ce navigateur.
 */
export default function SurveillanceIaPage() {
  const toast = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const modelsRef = useRef<ProctorModels | null>(null);
  const rafRef = useRef<number | null>(null);
  // Démo : un même signalement peut revenir après 8 s (30 s pendant un vrai test)
  const rulesRef = useRef(new ProctorRules(undefined, 8_000));
  const frameRef = useRef<FrameResult | null>(null);
  const objectsRef = useRef<ObjInfo[]>([]);
  const optsRef = useRef({ mesh: true, boxes: true });
  const logId = useRef(0);

  const [status, setStatus] = useState<"idle" | "loading" | "running" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [delegate, setDelegate] = useState<Delegate | null>(null);
  const [live, setLive] = useState<Live>(EMPTY_LIVE);
  const [log, setLog] = useState<LogItem[]>([]);
  const [counts, setCounts] = useState<Record<FlagType, number>>({ ai_no_face: 0, ai_multi_face: 0, ai_look_away: 0, ai_phone: 0, ai_book: 0 });
  const [flash, setFlash] = useState<FlagType | null>(null);
  const [showMesh, setShowMesh] = useState(true);
  const [showBoxes, setShowBoxes] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  optsRef.current = { mesh: showMesh, boxes: showBoxes };

  /* ───────── Dessin ───────── */
  const draw = useCallback((ctx: CanvasRenderingContext2D, v: HTMLVideoElement) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const k = W / 640;
    // Image miroir (comme une glace) : les textes restent lisibles
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, W, H);
    ctx.restore();

    const f = frameRef.current;
    if (!f) return;
    const X = (x: number) => (1 - x) * W;
    const Y = (y: number) => y * H;
    const cal = rulesRef.current.calibration;

    const label = (text: string, x: number, y: number, color: string) => {
      ctx.font = `600 ${Math.round(13 * k)}px ui-sans-serif, system-ui, sans-serif`;
      const w = ctx.measureText(text).width + 10 * k;
      const h = 20 * k;
      const ty = Math.max(0, y - h);
      ctx.fillStyle = color;
      ctx.fillRect(x, ty, w, h);
      ctx.fillStyle = "#fff";
      ctx.fillText(text, x + 5 * k, ty + 14.5 * k);
    };

    // Objets
    if (optsRef.current.boxes) {
      for (const o of objectsRef.current) {
        const color = o.label === "person" ? COLORS.person : COLORS.bad;
        const x = X(o.box.x + o.box.w);
        const y = Y(o.box.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5 * k;
        ctx.setLineDash(o.label === "person" ? [6 * k, 4 * k] : []);
        ctx.strokeRect(x, y, o.box.w * W, o.box.h * H);
        ctx.setLineDash([]);
        label(`${OBJ_LABEL[o.label] ?? o.label} ${Math.round(o.score * 100)} %`, x, y, color);
      }
    }

    // Visages
    f.faces.forEach((face, i) => {
      const away = isLookingAway(face, cal);
      const color = f.faces.length > 1 ? COLORS.bad : away ? COLORS.warn : COLORS.ok;

      if (optsRef.current.mesh) {
        ctx.fillStyle = COLORS.mesh;
        const r = 1.1 * k;
        for (const p of face.points) {
          ctx.fillRect(X(p.x) - r, Y(p.y) - r, r * 2, r * 2);
        }
      }

      if (optsRef.current.boxes) {
        const x = X(face.box.x + face.box.w);
        const y = Y(face.box.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5 * k;
        ctx.strokeRect(x, y, face.box.w * W, face.box.h * H);
        const dir = headDirection(face, cal);
        label(`Visage ${i + 1} · ${dir === "face" ? (face.gaze > 0.6 ? "yeux de côté" : "de face") : DIR_LABEL[dir].toLowerCase()}`, x, y, color);
      }

      // Points clés + direction de la tête
      const nose = face.points[KEY_POINTS.nose];
      ctx.fillStyle = color;
      for (const idx of [KEY_POINTS.nose, KEY_POINTS.cheekR, KEY_POINTS.cheekL, KEY_POINTS.forehead, KEY_POINTS.chin]) {
        const p = face.points[idx];
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), 3.5 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      const nx = X(nose.x);
      const ny = Y(nose.y);
      const dx = (cal.yaw - face.yaw) * face.box.w * W * 2.2;
      const dy = (face.pitch - cal.pitch) * face.box.h * H * 2.2;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3 * k;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + dx, ny + dy);
      ctx.stroke();
    });
  }, []);

  /* ───────── Boucle ───────── */
  const loop = useCallback(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    const m = modelsRef.current;
    if (!v || !c || !m) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    let lastFace = 0;
    let lastObj = 0;
    let lastUi = 0;
    let frames = 0;
    let fpsT = performance.now();
    let fps = 0;
    let ms = 0;

    const step = () => {
      const now = performance.now();
      // Vidéo mise en pause par le navigateur (mobile, économie d'énergie) : on la relance
      if (v.paused && v.srcObject) void v.play().catch(() => {});
      if (v.readyState >= 2 && v.videoWidth) {
        if (c.width !== v.videoWidth) {
          c.width = v.videoWidth;
          c.height = v.videoHeight;
        }
        // Visages ~15 fois/s, objets 2 fois/s (la démo est plus rapide qu'un vrai test)
        if (now - lastFace > 66) {
          lastFace = now;
          const withObjects = now - lastObj > 500;
          if (withObjects) lastObj = now;
          try {
            const fr = analyzeFrame(m, v, withObjects);
            frameRef.current = fr;
            if (fr.objects) objectsRef.current = fr.objects;
            ms = fr.ms;
            frames++;
            const { states, flags } = rulesRef.current.update(fr);
            if (flags.length) onFlags(flags);
            if (now - lastUi > 200) {
              lastUi = now;
              const single = fr.faces.length === 1 ? fr.faces[0] : null;
              setLive({
                faces: fr.faces.length,
                dir: single ? headDirection(single, rulesRef.current.calibration) : null,
                yaw: single?.yaw ?? null,
                pitch: single?.pitch ?? null,
                gaze: single?.gaze ?? null,
                objects: objectsRef.current,
                fps,
                ms,
                states,
              });
            }
          } catch {
            /* image illisible */
          }
        }
        if (now - fpsT >= 1000) {
          fps = Math.round((frames * 1000) / (now - fpsT));
          frames = 0;
          fpsT = now;
        }
        draw(ctx, v);
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw]);

  /** Signalement : capture-preuve (image annotée) + journal. */
  const onFlags = (flags: Flag[]) => {
    const c = canvasRef.current;
    let img: string | null = null;
    if (c && c.width) {
      const t = document.createElement("canvas");
      t.width = 320;
      t.height = Math.round((320 * c.height) / c.width);
      t.getContext("2d")?.drawImage(c, 0, 0, t.width, t.height);
      img = t.toDataURL("image/jpeg", 0.75);
    }
    setLog((l) => [...flags.map((f) => ({ ...f, id: ++logId.current, img })).reverse(), ...l].slice(0, 40));
    setCounts((cur) => {
      const n = { ...cur };
      flags.forEach((f) => (n[f.type] += 1));
      return n;
    });
    setFlash(flags[0].type);
    setTimeout(() => setFlash(null), 1400);
  };

  const start = async () => {
    setError(null);
    setStatus("loading");
    try {
      const [stream, models] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false }),
        loadProctorModels(),
      ]);
      streamRef.current = stream;
      modelsRef.current = models;
      setDelegate(models.delegate);
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play().catch(() => {});
      rulesRef.current.reset();
      setStatus("running");
      loop();
    } catch (e) {
      const err = e as Error;
      const msg =
        err?.name === "NotAllowedError"
          ? "Accès à la caméra refusé. Autorisez la caméra dans le navigateur."
          : err?.name === "NotFoundError"
            ? "Aucune caméra trouvée sur cet appareil."
            : `Impossible de charger les modèles IA (${err?.message || "erreur inconnue"}). Vérifiez le dossier public/mediapipe.`;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setError(msg);
      setStatus("error");
    }
  };

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    frameRef.current = null;
    objectsRef.current = [];
    setLive(EMPTY_LIVE);
    setStatus("idle");
  }, []);

  useEffect(() => stop, [stop]);

  // Moteur et modèles chargés dès l'ouverture de la page : « Démarrer » répond tout de suite
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let off = false;
    loadProctorModels()
      .then(() => !off && setReady(true))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const calibrate = () => {
    const f = frameRef.current;
    if (!f || f.faces.length !== 1) {
      toast.error("Calibration impossible", "Un seul visage doit être face à la caméra.");
      return;
    }
    rulesRef.current.calibration = { yaw: f.faces[0].yaw, pitch: f.faces[0].pitch };
    toast.success("Position de référence enregistrée", "La direction « de face » est maintenant votre position actuelle.");
  };

  const resetLog = () => {
    setLog([]);
    setCounts({ ai_no_face: 0, ai_multi_face: 0, ai_look_away: 0, ai_phone: 0, ai_book: 0 });
    rulesRef.current.reset();
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrapRef.current?.requestFullscreen();
    } catch {
      /* refusé */
    }
  };

  const score = useMemo(() => FLAG_TYPES.reduce((s, t) => s + counts[t] * FLAG_WEIGHT[t], 0), [counts]);
  const level = score === 0 ? { label: "Aucune alerte", tone: "green" as const } : score < 5 ? { label: "Faible", tone: "amber" as const } : score < 12 ? { label: "Moyen", tone: "amber" as const } : { label: "Élevé", tone: "red" as const };
  const activeStates = live.states.filter((s) => s.active);
  const running = status === "running";

  return (
    <div ref={wrapRef} className={cn(fullscreen && "overflow-auto bg-surface p-4 sm:p-6")}>
      <PageHeader
        title={
          <>
            <ScanFace className="h-6 w-6 text-accent" /> Surveillance IA — démo en direct
          </>
        }
        description="Les mêmes règles que pendant un test en ligne : visages, direction de la tête et du regard, téléphone, livre, autre personne. Tout est calculé dans ce navigateur, rien n'est envoyé."
        actions={
          running ? (
            <>
              <Button variant="outline" icon={<Crosshair />} onClick={calibrate}>
                Calibrer
              </Button>
              <Button variant="outline" icon={<RotateCcw />} onClick={resetLog}>
                Réinitialiser
              </Button>
              <Button variant="outline" size="icon" onClick={toggleFullscreen} title="Mode présentation">
                {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </Button>
              <Button variant="danger" icon={<Square />} onClick={stop}>
                Arrêter
              </Button>
            </>
          ) : (
            <Button variant="accent" icon={<Play />} onClick={start} loading={status === "loading"}>
              Démarrer la démo
            </Button>
          )
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ───── Scène caméra ───── */}
        <div className="space-y-3">
          <div
            className={cn(
              "relative aspect-[4/3] overflow-hidden rounded-2xl bg-navy-950 ring-4 transition-all duration-300",
              flash ? "ring-red-500" : activeStates.length && running ? "ring-amber-400/70" : "ring-transparent"
            )}
          >
            {/* Vidéo source : présente dans la page (1 px) car une vidéo masquée (display:none) se fige sur mobile */}
            <video ref={videoRef} muted playsInline aria-hidden className="pointer-events-none absolute h-px w-px opacity-[0.01]" />
            <canvas ref={canvasRef} className={cn("h-full w-full object-contain", !running && "hidden")} />

            {!running && (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
                {status === "loading" ? (
                  <div className="flex flex-col items-center gap-3">
                    <Spinner size="lg" />
                    <p className="text-sm text-white/80">Chargement des modèles IA et de la caméra…</p>
                  </div>
                ) : (
                  <div className="max-w-md">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/10">
                      {status === "error" ? <CameraOff className="h-7 w-7 text-red-400" /> : <Camera className="h-7 w-7" />}
                    </span>
                    <p className="mt-4 text-lg font-semibold">{status === "error" ? "La démo n'a pas pu démarrer" : ready ? "Prêt pour la démonstration" : "Préparation des modèles IA…"}</p>
                    <p className="mt-1 text-sm text-white/70">
                      {error ?? "Placez-vous face à la caméra, puis essayez : tourner la tête, sortir du champ, montrer un téléphone ou un livre, faire entrer une deuxième personne."}
                    </p>
                    <Button variant="accent" className="mt-5" icon={<Play />} onClick={start}>
                      {status === "error" ? "Réessayer" : "Démarrer la démo"}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {running && (
              <>
                <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> IA active
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
                    <ShieldCheck className="h-3.5 w-3.5 text-success-400" /> 100 % local
                  </span>
                </div>
                <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white tabular backdrop-blur">
                  {live.fps} img/s · {live.ms.toFixed(0)} ms · {delegate}
                </div>
                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col gap-1.5">
                  {activeStates.map((s) => (
                    <div
                      key={s.type}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white backdrop-blur [&>svg]:h-4 [&>svg]:w-4",
                        s.progress >= 1 ? "bg-red-600/85" : "bg-amber-500/85"
                      )}
                    >
                      {FLAG_ICON[s.type]}
                      <span className="flex-1">{FLAG_LABEL[s.type]}</span>
                      <span className="text-xs tabular opacity-90">{s.progress >= 1 ? "Signalé" : `${((FLAG_HOLD_MS[s.type] * (1 - s.progress)) / 1000).toFixed(1)} s`}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-line px-4 py-3">
            <Switch checked={showMesh} onChange={setShowMesh} label="Points du visage (478)" />
            <Switch checked={showBoxes} onChange={setShowBoxes} label="Cadres et étiquettes" />
            <span className="ml-auto text-xs text-muted">Astuce : « Calibrer » si la caméra n'est pas en face de vous.</span>
          </div>
        </div>

        {/* ───── Panneau d'analyse ───── */}
        <div className="space-y-5">
          <Card>
            <CardHeader title="Analyse en direct" icon={<Activity />} description="Mise à jour 5 fois par seconde" />
            <div className="grid grid-cols-2 gap-px bg-line">
              <Tile icon={<Users />} label="Visages" value={running ? String(live.faces) : "—"} tone={live.faces === 1 ? "ok" : running ? "bad" : undefined} />
              <Tile icon={<ScanFace />} label="Tête" value={live.dir ? DIR_LABEL[live.dir] : "—"} tone={live.dir ? (live.dir === "face" ? "ok" : "warn") : undefined} />
              <Tile icon={<Eye />} label="Yeux de côté" value={live.gaze === null ? "—" : `${Math.round(live.gaze * 100)} %`} tone={live.gaze === null ? undefined : live.gaze > 0.6 ? "warn" : "ok"} />
              <Tile icon={<Cpu />} label="Moteur" value={delegate ? (delegate === "GPU" ? "GPU (WebGL)" : "CPU (WASM)") : "—"} />
            </div>
            <div className="space-y-2 px-4 py-3 sm:px-5">
              <div className="text-xs font-medium text-muted">Objets détectés</div>
              {live.objects.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {live.objects.map((o, i) => (
                    <Badge key={i} tone={o.label === "person" ? "cyan" : o.label === "laptop" ? "gray" : "red"}>
                      {OBJ_LABEL[o.label] ?? o.label} · {Math.round(o.score * 100)} %
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-faint">Aucun objet</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Règles de triche" icon={<ShieldCheck />} description="Une situation doit durer avant d'être signalée" />
            <div className="divide-y divide-line">
              {FLAG_TYPES.map((t) => {
                const st = live.states.find((s) => s.type === t);
                return (
                  <div key={t} className="px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-lg [&>svg]:h-3.5 [&>svg]:w-3.5",
                          st?.active ? (st.progress >= 1 ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-amber-500/15 text-amber-600 dark:text-amber-400") : "bg-hover text-faint"
                        )}
                      >
                        {FLAG_ICON[t]}
                      </span>
                      <span className="flex-1 text-sm font-medium">{FLAG_LABEL[t]}</span>
                      <span className="text-xs text-faint">après {FLAG_HOLD_MS[t] / 1000} s</span>
                      <span className={cn("min-w-6 rounded-md px-1.5 text-center text-xs font-semibold tabular", counts[t] ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-hover text-muted")}>{counts[t]}</span>
                    </div>
                    <Progress value={(st?.progress ?? 0) * 100} tone={st && st.progress >= 1 ? "red" : "amber"} className="mt-2" />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-line px-4 py-3 sm:px-5">
              <span className="text-sm text-muted">Score de suspicion</span>
              <span className="flex items-center gap-2">
                <span className="text-xl font-semibold tabular">{score}</span>
                <Badge tone={level.tone}>{level.label}</Badge>
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* ───── Journal ───── */}
      <Card className="mt-5">
        <CardHeader title="Journal des signalements" icon={<Camera />} description="Chaque signalement garde une capture annotée comme preuve (ici, seulement dans ce navigateur)" />
        {log.length ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
            {log.map((l) => (
              <div key={l.id} className="overflow-hidden rounded-xl border border-line">
                {l.img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.img} alt="" className="aspect-[4/3] w-full bg-navy-950 object-cover" />
                )}
                <div className="space-y-1 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400 [&>svg]:h-3.5 [&>svg]:w-3.5">
                      {FLAG_ICON[l.type]} {FLAG_LABEL[l.type]}
                    </span>
                    <span className="text-xs text-faint tabular">{new Date(l.at).toLocaleTimeString("fr-FR")}</span>
                  </div>
                  <p className="truncate text-xs text-muted">{describe(l.detail)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted">{running ? "Aucun signalement pour l'instant." : "Démarrez la démo pour voir les signalements apparaître ici."}</p>
        )}
      </Card>
    </div>
  );
}

function Tile({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone?: "ok" | "warn" | "bad" }) {
  return (
    <div className="bg-surface px-4 py-3 sm:px-5">
      <div className="flex items-center gap-1.5 text-xs text-muted [&>svg]:h-3.5 [&>svg]:w-3.5">
        {icon} {label}
      </div>
      <div
        className={cn(
          "mt-1 truncate text-[15px] font-semibold",
          tone === "ok" && "text-success-600 dark:text-success-400",
          tone === "warn" && "text-amber-600 dark:text-amber-400",
          tone === "bad" && "text-red-600 dark:text-red-400"
        )}
      >
        {value}
      </div>
    </div>
  );
}

function describe(d: Record<string, unknown>) {
  const parts: string[] = [];
  if (d.direction) parts.push(`tête ${String(d.direction)}`);
  if (typeof d.yeux === "number" && d.yeux > 0.6) parts.push("yeux de côté");
  if (typeof d.visages === "number" && d.visages > 1) parts.push(`${d.visages} visages`);
  if (typeof d.personnes === "number" && d.personnes > 1) parts.push(`${d.personnes} personnes`);
  if (typeof d.confiance === "number") parts.push(`confiance ${Math.round(d.confiance * 100)} %`);
  if (typeof d.duree_s === "number") parts.push(`pendant ${d.duree_s} s`);
  return parts.join(" · ") || "—";
}

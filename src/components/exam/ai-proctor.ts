"use client";

/**
 * Surveillance IA, 100 % dans le navigateur (gratuit, rien n'est envoyé à un service externe).
 *
 * Modèles (Google MediaPipe, licence Apache 2.0) :
 *  - FaceLandmarker : 478 points par visage + blendshapes (mouvements des yeux)
 *  - ObjectDetector EfficientDet-Lite0 (COCO) : téléphone, livre, personne
 *
 * Fichiers attendus dans /public/mediapipe (voir scripts/setup-mediapipe.mjs) :
 *   /mediapipe/wasm/*                       (copié depuis node_modules/@mediapipe/tasks-vision/wasm)
 *   /mediapipe/face_landmarker.task
 *   /mediapipe/efficientdet_lite0.tflite
 * Si un modèle manque en local, il est chargé depuis le stockage officiel de Google.
 */

import type { FaceLandmarker, ObjectDetector, NormalizedLandmark, Category } from "@mediapipe/tasks-vision";

const LOCAL_BASE = "/mediapipe";

export const MODEL_URLS = {
  face: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  object: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite",
};

export type Delegate = "GPU" | "CPU";
export type ProctorModels = { face: FaceLandmarker; object: ObjectDetector; delegate: Delegate };

/* ───────── Chargement (une seule fois par page, partagé) ───────── */

let loading: Promise<ProctorModels> | null = null;

export function loadProctorModels(): Promise<ProctorModels> {
  if (!loading)
    loading = createModels().catch((e) => {
      loading = null; // nouvel essai possible
      throw e;
    });
  return loading;
}

async function reachable(url: string) {
  try {
    const r = await fetch(url, { method: "HEAD", cache: "force-cache" });
    return r.ok;
  } catch {
    return false;
  }
}

async function createModels(): Promise<ProctorModels> {
  const mp = await import("@mediapipe/tasks-vision");
  const fileset = await mp.FilesetResolver.forVisionTasks(`${LOCAL_BASE}/wasm`);

  const facePath = (await reachable(`${LOCAL_BASE}/face_landmarker.task`)) ? `${LOCAL_BASE}/face_landmarker.task` : MODEL_URLS.face;
  const objPath = (await reachable(`${LOCAL_BASE}/efficientdet_lite0.tflite`)) ? `${LOCAL_BASE}/efficientdet_lite0.tflite` : MODEL_URLS.object;

  // GPU (WebGL) si possible, sinon CPU (WebAssembly)
  let lastError: unknown = null;
  for (const delegate of ["GPU", "CPU"] as const) {
    try {
      const face = await mp.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: facePath, delegate },
        runningMode: "VIDEO",
        numFaces: 4,
        outputFaceBlendshapes: true,
        // Un peu plus strict que par défaut : un visage caché (téléphone devant, main…) est vite perdu
        // au lieu d'être « suivi » sur l'objet qui le cache.
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });
      const object = await mp.ObjectDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: objPath, delegate },
        runningMode: "VIDEO",
        // Seuil bas ici, filtré ensuite par objet (OBJECT_MIN_SCORE) : un téléphone tenu
        // au-dessus de l'écran est petit dans l'image et souvent vu de biais.
        scoreThreshold: 0.25,
        maxResults: 10,
        categoryAllowlist: ["cell phone", "book", "person", "laptop"],
      });
      return { face, object, delegate };
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Modèles IA indisponibles");
}

/* ───────── Analyse d'une image ───────── */

export type Box = { x: number; y: number; w: number; h: number }; // coordonnées normalisées 0..1 (image non miroir)

export type FaceInfo = {
  points: NormalizedLandmark[];
  box: Box;
  /** Position du nez entre les deux joues : ~0,5 = de face. */
  yaw: number;
  /** Position du nez entre le front et le menton : ~0,5 = de face. */
  pitch: number;
  /** Regard des yeux sur le côté (0 = droit devant, 1 = complètement de côté). */
  gaze: number;
};

export type ObjInfo = { label: string; score: number; box: Box };

/** covered : image presque noire ou uniforme (caméra couverte par une main, un téléphone, un cache…) */
export type FrameResult = { faces: FaceInfo[]; objects: ObjInfo[] | null; ms: number; covered?: boolean };

/* ───────── Caméra couverte : luminosité et contraste d'une miniature 32×24 ───────── */
let probe: CanvasRenderingContext2D | null = null;
export function isCovered(video: HTMLVideoElement): boolean {
  try {
    if (!probe) {
      const c = document.createElement("canvas");
      c.width = 32;
      c.height = 24;
      probe = c.getContext("2d", { willReadFrequently: true });
    }
    if (!probe) return false;
    probe.drawImage(video, 0, 0, 32, 24);
    const d = probe.getImageData(0, 0, 32, 24).data;
    let sum = 0;
    let sq = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sum += y;
      sq += y * y;
    }
    const mean = sum / n;
    const sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
    // Très sombre, ou image presque unie (objet collé contre l'objectif)
    return mean < 28 || sd < 9;
  } catch {
    return false;
  }
}

/** Points clés utilisés pour l'orientation de la tête. */
export const KEY_POINTS = { nose: 1, cheekR: 234, cheekL: 454, forehead: 10, chin: 152 };

const bs = (cats: Category[] | undefined, name: string) => cats?.find((c) => c.categoryName === name)?.score ?? 0;

let lastTs = 0;

export function analyzeFrame(m: ProctorModels, video: HTMLVideoElement, withObjects: boolean): FrameResult {
  const t0 = performance.now();
  // VIDEO : horodatage strictement croissant
  const ts = Math.max(lastTs + 1, Math.round(t0));
  lastTs = ts;

  const r = m.face.detectForVideo(video, ts);
  const faces: FaceInfo[] = r.faceLandmarks.map((p, i) => {
    let x0 = 1,
      y0 = 1,
      x1 = 0,
      y1 = 0;
    for (const q of p) {
      if (q.x < x0) x0 = q.x;
      if (q.y < y0) y0 = q.y;
      if (q.x > x1) x1 = q.x;
      if (q.y > y1) y1 = q.y;
    }
    const n = p[KEY_POINTS.nose],
      a = p[KEY_POINTS.cheekR],
      b = p[KEY_POINTS.cheekL],
      top = p[KEY_POINTS.forehead],
      chin = p[KEY_POINTS.chin];
    const yaw = (n.x - a.x) / (b.x - a.x || 1e-6);
    const pitch = (n.y - top.y) / (chin.y - top.y || 1e-6);
    const cats = r.faceBlendshapes?.[i]?.categories;
    const gaze = Math.max(
      (bs(cats, "eyeLookOutLeft") + bs(cats, "eyeLookInRight")) / 2,
      (bs(cats, "eyeLookInLeft") + bs(cats, "eyeLookOutRight")) / 2
    );
    return { points: p, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, yaw, pitch, gaze };
  });

  let objects: ObjInfo[] | null = null;
  if (withObjects && video.videoWidth) {
    const W = video.videoWidth,
      H = video.videoHeight;
    objects = m.object.detectForVideo(video, ts).detections.map((d) => {
      const c = d.categories[0];
      const bb = d.boundingBox;
      return {
        label: c?.categoryName ?? "?",
        score: c?.score ?? 0,
        box: bb ? { x: bb.originX / W, y: bb.originY / H, w: bb.width / W, h: bb.height / H } : { x: 0, y: 0, w: 0, h: 0 },
      };
    });
  }
  const covered = faces.length === 0 && isCovered(video);
  return { faces, objects, ms: performance.now() - t0, covered };
}

/* ───────── Règles de triche ───────── */

export type FlagType = "ai_no_face" | "ai_multi_face" | "ai_look_away" | "ai_phone" | "ai_book";

export const FLAG_TYPES: FlagType[] = ["ai_no_face", "ai_multi_face", "ai_look_away", "ai_phone", "ai_book"];

export const FLAG_LABEL: Record<FlagType, string> = {
  ai_no_face: "Aucun visage",
  ai_multi_face: "Plusieurs personnes",
  ai_look_away: "Regard détourné",
  ai_phone: "Téléphone détecté",
  ai_book: "Livre / document détecté",
};

/** Poids pour le score de suspicion (démo + page enseignant). */
export const FLAG_WEIGHT: Record<FlagType, number> = { ai_no_face: 2, ai_multi_face: 3, ai_look_away: 1, ai_phone: 3, ai_book: 2 };

/**
 * Temps cumulé pendant lequel la situation doit être vue avant d'être signalée (évite les faux positifs).
 * C'est un cumul, pas une durée d'affilée : si le visage réapparaît une fraction de seconde
 * (téléphone qui bouge devant la caméra), le compteur baisse doucement au lieu de repartir à zéro.
 */
export const FLAG_HOLD_MS: Record<FlagType, number> = { ai_no_face: 3000, ai_multi_face: 2000, ai_look_away: 4000, ai_phone: 1000, ai_book: 2000 };

/** Caméra couverte (image noire ou unie, aucun visage) : signalée beaucoup plus vite. */
export const COVERED_HOLD_MS = 1000;

/** Confiance minimale par objet détecté. */
export const OBJECT_MIN_SCORE: Record<string, number> = { "cell phone": 0.3, book: 0.4, person: 0.5, laptop: 0.5 };

/** Un « visage » minuscule (bord de l'image, reflet) ne compte pas comme l'étudiant. */
const MIN_FACE_WIDTH = 0.07;

export type Calibration = { yaw: number; pitch: number };
export const DEFAULT_CALIBRATION: Calibration = { yaw: 0.5, pitch: 0.5 };

/** Tolérances autour de la position « de face ». */
export const TOLERANCE = { yaw: 0.2, pitch: 0.16, gaze: 0.6 };

export type RuleState = { type: FlagType; active: boolean; progress: number };
export type Flag = { type: FlagType; detail: Record<string, unknown>; at: number };

export type HeadDirection = "face" | "gauche" | "droite" | "haut" | "bas";

/** Direction de la tête du point de vue de l'étudiant. */
export function headDirection(f: FaceInfo, cal: Calibration): HeadDirection {
  const dy = f.yaw - cal.yaw;
  const dp = f.pitch - cal.pitch;
  if (Math.abs(dy) > TOLERANCE.yaw && Math.abs(dy) / TOLERANCE.yaw >= Math.abs(dp) / TOLERANCE.pitch) return dy < 0 ? "droite" : "gauche";
  if (Math.abs(dp) > TOLERANCE.pitch) return dp > 0 ? "bas" : "haut";
  return "face";
}

export function isLookingAway(f: FaceInfo, cal: Calibration) {
  return headDirection(f, cal) !== "face" || f.gaze > TOLERANCE.gaze;
}

/**
 * Transforme les analyses image par image en signalements :
 * une situation doit durer FLAG_HOLD_MS, puis un même type n'est re-signalé qu'après `cooldownMs`.
 */
export class ProctorRules {
  /** Temps cumulé (ms) pendant lequel chaque situation a été vue, qui redescend quand elle cesse. */
  private acc: Partial<Record<FlagType, number>> = {};
  private seenAt: Partial<Record<FlagType, number>> = {};
  private prev = 0;
  private last: Partial<Record<FlagType, number>> = {};
  private objects: ObjInfo[] = [];

  /** Calibrage automatique : position « de face » mesurée sur les premières images (téléphone tenu plus bas, webcam décalée…). */
  private samples: Calibration[] = [];

  constructor(
    public calibration: Calibration = { ...DEFAULT_CALIBRATION },
    public cooldownMs = 30_000,
    private autoCalibrate = false
  ) {}

  private calibrate(f: FaceInfo) {
    if (!this.autoCalibrate || this.samples.length >= 15) return;
    this.samples.push({ yaw: f.yaw, pitch: f.pitch });
    if (this.samples.length < 15) return;
    const med = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const yaw = med(this.samples.map((x) => x.yaw));
    const pitch = med(this.samples.map((x) => x.pitch));
    // Seulement si la position mesurée reste plausible (sinon on garde « de face » par défaut)
    if (Math.abs(yaw - 0.5) < 0.18 && Math.abs(pitch - 0.5) < 0.18) this.calibration = { yaw, pitch };
  }

  /** Pendant le calibrage, le regard détourné n'est pas évalué. */
  get calibrating() {
    return this.autoCalibrate && this.samples.length < 15;
  }

  reset() {
    this.acc = {};
    this.seenAt = {};
    this.prev = 0;
    this.last = {};
    this.objects = [];
    this.samples = [];
  }

  /**
   * @param typing l'étudiant est en train d'écrire une réponse : regarder son clavier (tête vers le bas)
   *               n'est alors pas un regard détourné.
   */
  update(frame: FrameResult, now = Date.now(), typing = false): { states: RuleState[]; flags: Flag[] } {
    if (frame.objects) this.objects = frame.objects.filter((o) => o.score >= (OBJECT_MIN_SCORE[o.label] ?? 0.5));
    // Temps écoulé depuis la dernière image (borné : une pause de l'onglet ne compte pas comme du temps vu)
    const dt = this.prev ? Math.min(1000, Math.max(0, now - this.prev)) : 0;
    this.prev = now;
    const faces = frame.faces.filter((f) => f.box.w >= MIN_FACE_WIDTH);
    // Pour « plusieurs personnes », un visage plus petit compte aussi (quelqu'un derrière, plus loin)
    const allFaces = frame.faces.filter((f) => f.box.w >= MIN_FACE_WIDTH / 2);
    const persons = this.objects.filter((o) => o.label === "person").length;
    const phone = this.objects.filter((o) => o.label === "cell phone").sort((a, b) => b.score - a.score)[0];
    const book = this.objects.filter((o) => o.label === "book").sort((a, b) => b.score - a.score)[0];
    const single = faces.length === 1 ? faces[0] : null;
    if (single) this.calibrate(single);

    const active: Record<FlagType, boolean> = {
      ai_no_face: faces.length === 0,
      ai_multi_face: allFaces.length > 1 || persons > 1,
      ai_look_away: !!single && !this.calibrating && isLookingAway(single, this.calibration) && !(typing && headDirection(single, this.calibration) === "bas"),
      ai_phone: !!phone,
      ai_book: !!book,
    };
    const detail: Record<FlagType, Record<string, unknown>> = {
      ai_no_face: frame.covered ? { camera_couverte: true } : {},
      ai_multi_face: { visages: allFaces.length, personnes: persons },
      ai_look_away: single ? { direction: headDirection(single, this.calibration), yaw: +single.yaw.toFixed(2), pitch: +single.pitch.toFixed(2), yeux: +single.gaze.toFixed(2) } : {},
      ai_phone: phone ? { confiance: +phone.score.toFixed(2) } : {},
      ai_book: book ? { confiance: +book.score.toFixed(2) } : {},
    };

    const states: RuleState[] = [];
    const flags: Flag[] = [];
    for (const type of FLAG_TYPES) {
      const hold = type === "ai_no_face" && frame.covered ? COVERED_HOLD_MS : FLAG_HOLD_MS[type];
      let acc = this.acc[type] ?? 0;
      if (active[type]) {
        acc = Math.min(hold * 1.5, acc + dt);
        this.seenAt[type] ??= now;
      } else {
        // Redescend deux fois moins vite qu'il ne monte : un bref retour du visage n'efface pas tout
        acc = Math.max(0, acc - dt / 2);
        if (acc === 0) delete this.seenAt[type];
      }
      this.acc[type] = acc;
      states.push({ type, active: active[type], progress: Math.min(1, acc / hold) });
      if (active[type] && acc >= hold && now - (this.last[type] ?? 0) > this.cooldownMs) {
        this.last[type] = now;
        this.acc[type] = 0;
        const since = this.seenAt[type] ?? now;
        delete this.seenAt[type];
        flags.push({ type, detail: { ...detail[type], duree_s: Math.round((now - since) / 100) / 10 }, at: now });
      }
    }
    return { states, flags };
  }
}

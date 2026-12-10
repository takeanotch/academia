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
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      const object = await mp.ObjectDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: objPath, delegate },
        runningMode: "VIDEO",
        scoreThreshold: 0.45,
        maxResults: 8,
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

export type FrameResult = { faces: FaceInfo[]; objects: ObjInfo[] | null; ms: number };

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
  return { faces, objects, ms: performance.now() - t0 };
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

/** Durée pendant laquelle la situation doit persister avant d'être signalée (évite les faux positifs). */
export const FLAG_HOLD_MS: Record<FlagType, number> = { ai_no_face: 5000, ai_multi_face: 2000, ai_look_away: 4000, ai_phone: 1500, ai_book: 2500 };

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
  private since: Partial<Record<FlagType, number>> = {};
  private last: Partial<Record<FlagType, number>> = {};
  private objects: ObjInfo[] = [];

  constructor(
    public calibration: Calibration = { ...DEFAULT_CALIBRATION },
    public cooldownMs = 30_000
  ) {}

  reset() {
    this.since = {};
    this.last = {};
    this.objects = [];
  }

  update(frame: FrameResult, now = Date.now()): { states: RuleState[]; flags: Flag[] } {
    if (frame.objects) this.objects = frame.objects;
    const faces = frame.faces;
    const persons = this.objects.filter((o) => o.label === "person").length;
    const phone = this.objects.find((o) => o.label === "cell phone");
    const book = this.objects.find((o) => o.label === "book");
    const single = faces.length === 1 ? faces[0] : null;

    const active: Record<FlagType, boolean> = {
      ai_no_face: faces.length === 0,
      ai_multi_face: faces.length > 1 || persons > 1,
      ai_look_away: !!single && isLookingAway(single, this.calibration),
      ai_phone: !!phone,
      ai_book: !!book,
    };
    const detail: Record<FlagType, Record<string, unknown>> = {
      ai_no_face: {},
      ai_multi_face: { visages: faces.length, personnes: persons },
      ai_look_away: single ? { direction: headDirection(single, this.calibration), yaw: +single.yaw.toFixed(2), pitch: +single.pitch.toFixed(2), yeux: +single.gaze.toFixed(2) } : {},
      ai_phone: phone ? { confiance: +phone.score.toFixed(2) } : {},
      ai_book: book ? { confiance: +book.score.toFixed(2) } : {},
    };

    const states: RuleState[] = [];
    const flags: Flag[] = [];
    for (const type of FLAG_TYPES) {
      if (!active[type]) {
        delete this.since[type];
        states.push({ type, active: false, progress: 0 });
        continue;
      }
      this.since[type] ??= now;
      const held = now - this.since[type]!;
      states.push({ type, active: true, progress: Math.min(1, held / FLAG_HOLD_MS[type]) });
      if (held >= FLAG_HOLD_MS[type] && now - (this.last[type] ?? 0) > this.cooldownMs) {
        this.last[type] = now;
        flags.push({ type, detail: { ...detail[type], duree_s: Math.round(held / 100) / 10 }, at: now });
      }
    }
    return { states, flags };
  }
}

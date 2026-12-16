"use client";

/**
 * File d'attente des photos-preuves de la surveillance IA.
 * Pendant le test, elles restent sur l'appareil (le serveur ne reçoit que le dépôt) ;
 * elles partent juste après le dépôt de la copie (releaseEvidence).
 * Une capture qui ne part pas (coupure, connexion faible) est conservée — en mémoire ET dans IndexedDB, pour survivre
 * à un rechargement de la page — puis renvoyée automatiquement : toutes les 30 s, au retour du réseau et à la reprise du test.
 * Limites : 30 captures en attente, 8 essais chacune. Une réponse 4xx (copie déjà déposée, refus) abandonne la capture.
 */
interface Item {
  id: string;
  attemptId: string;
  type: string;
  detail?: string;
  blob: Blob;
  tries: number;
}

const DB = "academia-evidence";
const STORE = "queue";
const MAX_ITEMS = 30;
const MAX_TRIES = 8;

const mem = new Map<string, Item>();
let timer: ReturnType<typeof setInterval> | null = null;
let flushing = false;
let listening = false;
/** Tentatives en cours : leurs photos attendent le dépôt de la copie. */
const held = new Set<string>();

export function holdEvidence(attemptId: string) {
  held.add(attemptId);
}

/** Copie déposée : on envoie les photos gardées sur l'appareil. */
export async function releaseEvidence(attemptId: string) {
  held.delete(attemptId);
  await loadSaved(attemptId);
  if (mem.size) {
    ensureLoop();
    void flushEvidence();
  }
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function persist(item: Item | null, removeId?: string) {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, "readwrite");
    if (item) tx.objectStore(STORE).put(item);
    if (removeId) tx.objectStore(STORE).delete(removeId);
  } catch {
    /* ignore */
  }
}

async function loadSaved(attemptId: string) {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      req.onsuccess = () => {
        for (const it of req.result as Item[]) if (it.attemptId === attemptId && !mem.has(it.id)) mem.set(it.id, it);
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function send(it: Item): Promise<"ok" | "drop" | "retry"> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30_000);
  try {
    const fd = new FormData();
    fd.append("type", it.type);
    if (it.detail) fd.append("detail", it.detail);
    fd.append("file", it.blob, "capture.jpg");
    const res = await fetch(`/api/attempts/${it.attemptId}/events`, { method: "POST", body: fd, credentials: "same-origin", signal: ctrl.signal });
    if (res.ok) return "ok";
    return res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429 ? "drop" : "retry";
  } catch {
    return "retry";
  } finally {
    clearTimeout(t);
  }
}

export async function flushEvidence() {
  if (flushing || !mem.size) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  flushing = true;
  try {
    for (const it of [...mem.values()]) {
      if (held.has(it.attemptId)) continue;
      const r = await send(it);
      if (r === "retry") {
        it.tries++;
        if (it.tries >= MAX_TRIES) {
          mem.delete(it.id);
          void persist(null, it.id);
        }
        break; // réseau mauvais : on réessaiera plus tard, sans bombarder le serveur
      }
      mem.delete(it.id);
      void persist(null, it.id);
    }
  } finally {
    flushing = false;
    if (![...mem.values()].some((it) => !held.has(it.attemptId)) && timer) {
      clearInterval(timer);
      timer = null;
    }
  }
}

function ensureLoop() {
  if (!listening && typeof window !== "undefined") {
    listening = true;
    window.addEventListener("online", () => void flushEvidence());
  }
  if (!timer) timer = setInterval(() => void flushEvidence(), 30_000);
}

/** Envoie une capture ; en cas d'échec elle reste en file et repart toute seule. */
export function queueEvidence(attemptId: string, type: string, blob: Blob, detail?: unknown) {
  if (mem.size >= MAX_ITEMS) {
    const oldest = mem.keys().next().value as string | undefined;
    if (oldest) {
      mem.delete(oldest);
      void persist(null, oldest);
    }
  }
  const it: Item = { id: `${attemptId}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`, attemptId, type, detail: detail ? JSON.stringify(detail) : undefined, blob, tries: 0 };
  mem.set(it.id, it);
  void persist(it);
  if (held.has(attemptId)) return; // envoyée après le dépôt
  ensureLoop();
  void flushEvidence();
}

/** À l'ouverture du test : reprend les captures restées sur l'appareil. */
export async function resumeEvidence(attemptId: string) {
  await loadSaved(attemptId);
  if (mem.size) {
    ensureLoop();
    void flushEvidence();
  }
}

"use client";

import { invalidateAll } from "./query-cache";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

type Opts = {
  method?: string;
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
  /** Après une modification réussie, les données en cache sont invalidées (défaut : true). */
  invalidate?: boolean;
  /** Progression de l'envoi des fichiers volumineux (0 → 100). */
  onUploadProgress?: (pct: number) => void;
  /** Délai maximal en ms avant d'abandonner la requête (défaut : 25 s, 120 s avec fichiers). Évite qu'une connexion faible bloque l'app. */
  timeout?: number;
};

/** Combine le signal de l'appelant avec un délai maximal. */
function withTimeout(signal: AbortSignal | undefined, ms: number) {
  const ctrl = new AbortController();
  let timedOut = false;
  const t = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, ms);
  const onAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  return {
    signal: ctrl.signal,
    timedOut: () => timedOut,
    done: () => {
      clearTimeout(t);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

/**
 * Au-delà de ce seuil, un fichier part directement du navigateur vers Supabase Storage :
 * le serveur (Vercel) ne reçoit que sa référence et le déplace dans Supabase.
 * Économise le temps d'exécution facturé (un envoi lent occupe sinon la fonction)
 * et contourne la limite de 4,5 Mo de Vercel. En dessous (petites images), envoi classique.
 */
export const DIRECT_UPLOAD_THRESHOLD = 512 * 1024;

/** Envoie un fichier directement au stockage et renvoie sa référence. */
export async function stageFile(file: File, onProgress?: (pct: number) => void) {
  const sign = await api<{ path: string; url: string }>("/api/uploads/sign", {
    body: { name: file.name, size: file.size, type: file.type },
    invalidate: false,
  });
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", sign.url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ApiError(xhr.status, "Échec de l'envoi du fichier vers le stockage")));
    xhr.onerror = () => reject(new ApiError(503, networkMessage()));
    xhr.send(file);
  });
  return { path: sign.path, name: file.name, type: file.type, size: file.size };
}

/** Remplace les fichiers volumineux d'un formulaire par leur référence dans le stockage. */
export async function prepareForm(form: FormData, onProgress?: (pct: number) => void) {
  const big = [...form.entries()].filter(([, v]) => typeof v !== "string" && (v as File).size > DIRECT_UPLOAD_THRESHOLD);
  if (!big.length) return form;
  const out = new FormData();
  for (const [k, v] of form.entries()) {
    if (typeof v !== "string" && (v as File).size > DIRECT_UPLOAD_THRESHOLD) {
      const ref = await stageFile(v as File, onProgress);
      out.append(`${k}__staged`, JSON.stringify(ref));
    } else out.append(k, v);
  }
  return out;
}

/** Appel API côté client avec gestion d'erreurs uniforme et délai maximal (une connexion faible ne bloque jamais l'app). */
export async function api<T = unknown>(url: string, opts: Opts = {}): Promise<T> {
  const method = opts.method ?? (opts.body !== undefined || opts.form ? "POST" : "GET");
  const init: RequestInit = { method, credentials: "same-origin", cache: "no-store" };
  if (opts.form) init.body = await prepareForm(opts.form, opts.onUploadProgress);
  else if (opts.body !== undefined) {
    init.body = JSON.stringify(opts.body);
    init.headers = { "Content-Type": "application/json" };
  }
  const guard = withTimeout(opts.signal, opts.timeout ?? (opts.form ? 120_000 : 25_000));
  init.signal = guard.signal;
  try {
    let res: Response;
    try {
      res = await fetch(url, init);
    } catch {
      // Abandon voulu par l'appelant : on le laisse remonter tel quel
      if (opts.signal?.aborted && !guard.timedOut()) throw new DOMException("Aborted", "AbortError");
      // Requête qui n'a pas pu partir ou aboutir (ou délai dépassé) : statut 503/408 = « réseau », réessayable
      throw new ApiError(guard.timedOut() ? 408 : 503, networkMessage());
    }
    if (res.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth")) {
      window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
      throw new ApiError(401, "Session expirée");
    }
    const type = res.headers.get("content-type") || "";
    try {
      if (!res.ok) {
        const j = type.includes("json") ? await res.json().catch(() => ({})) : {};
        // Serveur injoignable, passerelle expirée… : même message simple
        if (!j.error && [0, 408, 502, 503, 504].includes(res.status)) throw new ApiError(res.status, networkMessage());
        throw new ApiError(res.status, j.error || `Erreur ${res.status}`, j.details);
      }
      if (method !== "GET" && opts.invalidate !== false) invalidateAll();
      if (type.includes("json")) return (await res.json()) as T;
      return (await res.blob()) as unknown as T;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      // Coupure ou délai pendant la lecture de la réponse
      if (opts.signal?.aborted && !guard.timedOut()) throw e;
      throw new ApiError(guard.timedOut() ? 408 : 503, networkMessage());
    }
  } finally {
    guard.done();
  }
}

/** Message affiché quand la connexion pose problème. */
export function networkMessage() {
  return typeof navigator !== "undefined" && navigator.onLine === false
    ? "Pas de connexion internet. Vérifiez votre connexion puis réessayez."
    : "Connexion lente ou instable. Réessayez dans un instant.";
}

export async function download(url: string, fallbackName: string) {
  const res = await fetch(url, { credentials: "same-origin", cache: "no-store" }).catch(() => {
    throw new ApiError(503, networkMessage());
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new ApiError(res.status, j.error || "Téléchargement impossible");
  }
  const cd = res.headers.get("content-disposition") || "";
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  const name = m ? decodeURIComponent(m[1]) : fallbackName;
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

/** Signale le début d'une navigation programmée (affiche la barre de progression). */
export function navStart() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("nav:start"));
}

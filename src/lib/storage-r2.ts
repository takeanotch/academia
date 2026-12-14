import "server-only";

/**
 * Stockage des fichiers sur Cloudflare R2 (API compatible S3).
 * Mêmes fonctions qu'avant (Supabase Storage) : le reste du code ne change pas.
 * Aucune dépendance : signature AWS SigV4 faite avec WebCrypto (fonctionne sous Node et sur Workers).
 *
 * Variables :
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY   (Cloudflare → R2 → Manage API tokens)
 *   R2_BUCKET_PRIVATE (défaut academia-files)               documents, copies, captures caméra
 *   R2_BUCKET_PUBLIC  (défaut academia-avatars)             photos de profil
 *   R2_PUBLIC_URL     ex. https://pub-xxxx.r2.dev           adresse publique du bucket des photos
 */
export const BUCKET_PUBLIC = "avatars"; // noms logiques utilisés dans le code
export const BUCKET_PRIVATE = "files";

const bucketName = (b: string) =>
  b === BUCKET_PUBLIC ? process.env.R2_BUCKET_PUBLIC || "academia-avatars" : process.env.R2_BUCKET_PRIVATE || "academia-files";

export function storageEnabled() {
  return Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
}

function conf() {
  if (!storageEnabled()) throw new Error("Stockage indisponible : R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY manquants");
  return {
    host: `${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    akid: process.env.R2_ACCESS_KEY_ID!,
    secret: process.env.R2_SECRET_ACCESS_KEY!,
  };
}

/* ───────────── Signature SigV4 (S3) ───────────── */
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const rfc3986 = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const encKey = (key: string) => key.split("/").map(rfc3986).join("/");

async function hmac(key: Uint8Array, data: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}
async function sha256hex(s: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}
function stamp(d = new Date()) {
  const full = d.toISOString().replace(/[:-]|\.\d{3}/g, ""); // 20261213T120000Z
  return { full, day: full.slice(0, 8) };
}
async function signature(secret: string, day: string, toSign: string) {
  let k = await hmac(enc.encode("AWS4" + secret), day);
  k = await hmac(k, "auto");
  k = await hmac(k, "s3");
  k = await hmac(k, "aws4_request");
  return hex(await hmac(k, toSign));
}

/** URL pré-signée (lecture ou envoi direct depuis le navigateur). */
async function presign(method: "GET" | "PUT", bucket: string, key: string, seconds: number, extra: Record<string, string> = {}) {
  const { host, akid, secret } = conf();
  const { full, day } = stamp();
  const scope = `${day}/auto/s3/aws4_request`;
  const path = `/${bucketName(bucket)}/${encKey(key)}`;
  const q: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${akid}/${scope}`,
    "X-Amz-Date": full,
    "X-Amz-Expires": String(Math.max(1, Math.min(604800, Math.round(seconds)))),
    "X-Amz-SignedHeaders": "host",
    ...extra,
  };
  const query = Object.keys(q)
    .sort()
    .map((k) => `${rfc3986(k)}=${rfc3986(q[k])}`)
    .join("&");
  const canonical = [method, path, query, `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const sig = await signature(secret, day, ["AWS4-HMAC-SHA256", full, scope, await sha256hex(canonical)].join("\n"));
  return `https://${host}${path}?${query}&X-Amz-Signature=${sig}`;
}

/** Requête signée côté serveur (envoi, lecture, suppression, copie). */
async function s3(method: string, bucket: string, key: string, opts: { body?: BodyInit; headers?: Record<string, string> } = {}) {
  const { host, akid, secret } = conf();
  const { full, day } = stamp();
  const scope = `${day}/auto/s3/aws4_request`;
  const path = `/${bucketName(bucket)}/${encKey(key)}`;
  const h: Record<string, string> = { host, "x-amz-content-sha256": "UNSIGNED-PAYLOAD", "x-amz-date": full };
  for (const [k, v] of Object.entries(opts.headers || {})) h[k.toLowerCase()] = v;
  const names = Object.keys(h).sort();
  const signed = names.join(";");
  const canonical = [method, path, "", names.map((n) => `${n}:${h[n].trim()}\n`).join(""), signed, "UNSIGNED-PAYLOAD"].join("\n");
  const sig = await signature(secret, day, ["AWS4-HMAC-SHA256", full, scope, await sha256hex(canonical)].join("\n"));
  const { host: _omit, ...send } = h; // l'en-tête Host est fixé par fetch
  return fetch(`https://${host}${path}`, {
    method,
    body: opts.body,
    headers: { ...send, authorization: `AWS4-HMAC-SHA256 Credential=${akid}/${scope}, SignedHeaders=${signed}, Signature=${sig}` },
  });
}

/* ───────────── API utilisée par l'app (inchangée) ───────────── */

/** Les buckets se créent une fois avec wrangler (voir README) : rien à faire au démarrage. */
export async function ensureBuckets() {}

export function safeFileName(name: string) {
  const base = name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "-");
  return base.slice(-120) || "fichier";
}

export async function uploadFile(bucket: string, path: string, file: Blob | ArrayBuffer | Buffer, contentType?: string) {
  // Fichier déjà déposé par le navigateur : copie interne dans R2 (aucun octet ne passe par le serveur)
  if (file instanceof StagedFile) {
    const res = await s3("PUT", bucket, path, {
      headers: { "x-amz-copy-source": `/${bucketName(BUCKET_PRIVATE)}/${encKey(file.stagedPath)}` },
    });
    if (!res.ok) throw new Error(`Échec de l'enregistrement du fichier (${res.status})`);
    s3("DELETE", BUCKET_PRIVATE, file.stagedPath).catch(() => {});
    return path;
  }
  const type = contentType || (file instanceof Blob ? file.type : "") || "application/octet-stream";
  const res = await s3("PUT", bucket, path, { body: file as BodyInit, headers: { "content-type": type } });
  if (!res.ok) throw new Error(`Échec de l'envoi du fichier (${res.status})`);
  return path;
}

export async function removeFiles(bucket: string, paths: string[]) {
  if (!paths.length || !storageEnabled()) return;
  await Promise.all(paths.map((p) => s3("DELETE", bucket, p).catch(() => null)));
}

export async function signedUrl(path: string, seconds = 120, download?: string) {
  if (!path) throw new Error("Fichier introuvable");
  const extra: Record<string, string> = download ? { "response-content-disposition": `attachment; filename*=UTF-8''${rfc3986(download)}` } : {};
  return presign("GET", BUCKET_PRIVATE, path, seconds, extra);
}

export function publicUrl(path?: string | null) {
  if (!path) return null;
  const base = (process.env.R2_PUBLIC_URL || "").replace(/\/$/, "");
  return base ? `${base}/${encKey(path)}` : null;
}

/* ───────────── Envoi direct navigateur → R2 ─────────────
 * 1. le navigateur demande une URL d'envoi signée (/api/uploads/sign) ;
 * 2. il envoie le fichier directement à R2, dans « incoming/<id utilisateur>/… » ;
 * 3. il appelle la route métier en indiquant le chemin (champ « <nom>__staged ») ;
 * 4. la route lit le fichier via readForm(), qui le récupère puis le supprime de la zone d'attente.
 */
export const STAGING_PREFIX = "incoming";
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export async function createStagedUpload(userId: string, name: string) {
  const path = `${STAGING_PREFIX}/${userId}/${crypto.randomUUID()}/${safeFileName(name)}`;
  return { path, url: await presign("PUT", BUCKET_PRIVATE, path, 15 * 60) };
}

/**
 * Fichier déjà déposé dans R2 par le navigateur (zone d'attente).
 * Se comporte comme un File ; son contenu n'est téléchargé que si une route le lit (ex. import Excel).
 */
export class StagedFile extends File {
  readonly stagedPath: string;
  constructor(stagedPath: string, name: string, type: string, realSize: number) {
    super([], name, { type: type || "application/octet-stream" });
    this.stagedPath = stagedPath;
    Object.defineProperty(this, "size", { value: realSize, enumerable: true });
  }
  override async arrayBuffer() {
    const res = await s3("GET", BUCKET_PRIVATE, this.stagedPath);
    if (!res.ok) throw new Error("Fichier envoyé introuvable, réessayez");
    const buf = await res.arrayBuffer();
    s3("DELETE", BUCKET_PRIVATE, this.stagedPath).catch(() => {});
    return buf;
  }
}

/** Référence vers un fichier déposé par CET utilisateur (contrôle du chemin). */
export function takeStagedFile(userId: string, staged: { path: string; name: string; type?: string; size?: number }) {
  if (!staged.path.startsWith(`${STAGING_PREFIX}/${userId}/`) || staged.path.includes("..")) throw new Error("Fichier non autorisé");
  return new StagedFile(staged.path, staged.name || "fichier", staged.type || "", Math.max(0, Number(staged.size) || 0));
}

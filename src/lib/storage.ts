import "server-only";
import * as r2 from "./storage-r2";
import * as supa from "./storage-supabase";

/**
 * Stockage des fichiers : Supabase Storage par défaut.
 * Cloudflare R2 n'est utilisé QUE si R2_ACCOUNT_ID, R2_ACCESS_KEY_ID et R2_SECRET_ACCESS_KEY sont définis.
 * Pour rester sur Supabase : laissez ces trois variables vides (ou supprimez-les).
 */
export const BUCKET_PUBLIC = "avatars";
export const BUCKET_PRIVATE = "files";
export const STAGING_PREFIX = "incoming";
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const useR2 = () => r2.storageEnabled();
const impl = () => (useR2() ? r2 : supa);

export const storageProvider = () => (useR2() ? "r2" : "supabase");
export const storageEnabled = () => r2.storageEnabled() || supa.storageEnabled();
export const safeFileName = supa.safeFileName;

export const ensureBuckets = () => impl().ensureBuckets();
export const uploadFile = (bucket: string, path: string, file: Blob | ArrayBuffer | Buffer, contentType?: string) =>
  impl().uploadFile(bucket, path, file, contentType);
export const removeFiles = (bucket: string, paths: string[]) => impl().removeFiles(bucket, paths);
export const signedUrl = (path: string, seconds = 120, download?: string) => impl().signedUrl(path, seconds, download);
export const publicUrl = (path?: string | null) => impl().publicUrl(path);
export const createStagedUpload = (userId: string, name: string) => impl().createStagedUpload(userId, name);
export const takeStagedFile = (userId: string, staged: { path: string; name: string; type?: string; size?: number }) =>
  impl().takeStagedFile(userId, staged);

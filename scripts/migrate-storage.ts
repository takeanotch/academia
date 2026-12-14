/**
 * Copie une fois tous les fichiers de Supabase Storage vers Cloudflare R2 (mêmes chemins :
 * la base n'a rien à changer). À lancer depuis le PC, avec dans .env les variables Supabase ET R2 :
 *   npm run migrate:storage
 */
import { createClient } from "@supabase/supabase-js";
import { BUCKET_PRIVATE, BUCKET_PUBLIC, uploadFile } from "../src/lib/storage";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont nécessaires (source)");
const sb = createClient(url, key, { auth: { persistSession: false } });

async function listAll(bucket: string, prefix = ""): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`${bucket}/${prefix} : ${error.message}`);
    for (const it of data ?? []) {
      const path = prefix ? `${prefix}/${it.name}` : it.name;
      if (it.id === null) out.push(...(await listAll(bucket, path))); // dossier
      else out.push(path);
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

async function copyBucket(bucket: string) {
  const paths = (await listAll(bucket)).filter((p) => !p.startsWith("incoming/"));
  console.log(`${bucket} : ${paths.length} fichier(s)`);
  let ok = 0;
  let ko = 0;
  for (let i = 0; i < paths.length; i += 8) {
    await Promise.all(
      paths.slice(i, i + 8).map(async (p) => {
        try {
          const { data, error } = await sb.storage.from(bucket).download(p);
          if (error || !data) throw new Error(error?.message || "vide");
          await uploadFile(bucket, p, await data.arrayBuffer(), data.type || undefined);
          ok++;
        } catch (e) {
          ko++;
          console.log(`  ✗ ${p} : ${(e as Error).message}`);
        }
      })
    );
    process.stdout.write(`\r  ${ok + ko}/${paths.length}`);
  }
  console.log(`\n  ${ok} copié(s), ${ko} échec(s)`);
}

await copyBucket(BUCKET_PUBLIC);
await copyBucket(BUCKET_PRIVATE);
console.log("Terminé. Vérifiez quelques fichiers dans l'app, puis vous pourrez supprimer les variables Supabase.");

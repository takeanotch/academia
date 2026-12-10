/**
 * Prépare la surveillance IA (MediaPipe, gratuit, licence Apache 2.0) :
 *  1. copie les fichiers WebAssembly de @mediapipe/tasks-vision dans public/mediapipe/wasm
 *     (même version que le paquet installé, donc toujours compatibles) ;
 *  2. télécharge les deux modèles dans public/mediapipe s'ils n'y sont pas déjà.
 *
 * Usage : node scripts/setup-mediapipe.mjs
 * (ou automatiquement après chaque npm install via "postinstall" dans package.json)
 * Ne fait jamais échouer l'installation : si un téléchargement rate, l'appli chargera
 * le modèle directement depuis les serveurs de Google.
 */
import { access, cp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "public", "mediapipe");

const MODELS = [
  {
    file: "face_landmarker.task",
    url: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  },
  {
    file: "efficientdet_lite0.tflite",
    url: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite",
  },
];

const exists = (p) => access(p).then(() => true, () => false);

async function main() {
  await mkdir(out, { recursive: true });

  const wasmSrc = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
  if (await exists(wasmSrc)) {
    await cp(wasmSrc, path.join(out, "wasm"), { recursive: true });
    console.log("✓ WebAssembly MediaPipe copié dans public/mediapipe/wasm");
  } else {
    console.warn("⚠ @mediapipe/tasks-vision introuvable : lancez d'abord  npm i @mediapipe/tasks-vision");
  }

  for (const m of MODELS) {
    const dest = path.join(out, m.file);
    if (await exists(dest)) {
      console.log(`✓ ${m.file} déjà présent`);
      continue;
    }
    try {
      const r = await fetch(m.url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      await writeFile(dest, Buffer.from(await r.arrayBuffer()));
      console.log(`✓ ${m.file} téléchargé`);
    } catch (e) {
      console.warn(`⚠ ${m.file} non téléchargé (${e.message}). Téléchargez-le à la main : ${m.url}`);
    }
  }
}

main().catch((e) => console.warn("⚠ setup-mediapipe :", e.message));

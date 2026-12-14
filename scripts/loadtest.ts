/**
 * Test de charge en ligne de commande (même moteur que la page « Charge du serveur »).
 *   npm run loadtest -- --students 600            (crée un faux test, tout est supprimé à la fin)
 *   npm run loadtest -- --exam <ID> --students 600  (utilise un test existant)
 *   npm run loadtest:cleanup                      (supprime les faux comptes restants)
 * Options : --url --ramp 30 --duration 120 --sync 30 --submit-spread 10 --keep
 *   --prelogin --login-ramp 120   étudiants déjà connectés : connexions étalées AVANT l'examen (non comptées dans l'examen)
 *   --jitter 800                  latence réseau de chaque étudiant : 0 à 800 ms en plus avant chaque requête
 */
import { sql } from "../src/lib/db";
import { cleanupLoadTest, getLoadState, runLoadTest } from "../server/loadtest";

const args = process.argv.slice(2);
const opt = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d;
};

async function main() {
  if (args.includes("--cleanup")) {
    console.log(`${await cleanupLoadTest()} faux compte(s) supprimé(s).`);
    return;
  }
  const url = opt("url", "http://localhost:3000");
  try {
    const h = await fetch(url + "/api/health", { signal: AbortSignal.timeout(5000) });
    if (!h.ok) throw new Error();
  } catch {
    throw new Error(`Le serveur ne répond pas sur ${url}. Lancez-le d'abord (npm run dev:server ou npm start).`);
  }
  const t = setInterval(() => {
    const s = getLoadState();
    process.stdout.write(`\r  ${s.status} · démarrés ${s.started}/${s.total} · déposés ${s.done} · échecs ${s.failed}   `);
  }, 1000);
  await runLoadTest({
    students: Number(opt("students", "600")),
    ramp: Number(opt("ramp", "30")),
    duration: Number(opt("duration", "120")),
    sync: Number(opt("sync", "30")),
    spread: Number(opt("submit-spread", "10")),
    baseUrl: url,
    exam: opt("exam", "") || undefined,
    keep: args.includes("--keep"),
    prelogin: args.includes("--prelogin"),
    loginRamp: Number(opt("login-ramp", "120")),
    jitter: Number(opt("jitter", "0")),
  });
  clearInterval(t);
  const s = getLoadState();
  console.log(`\n\n${s.message} ${s.done} copies déposées, ${s.failed} échec(s).\n`);
  for (const e of s.errors) console.log("  ✗", e);
  console.log("Route".padEnd(34), "n".padStart(6), "p50".padStart(7), "p95".padStart(7), "p99".padStart(7), "max".padStart(7), " codes");
  for (const r of s.stats) console.log(r.name.padEnd(34), String(r.n).padStart(6), `${r.p50}ms`.padStart(7), `${r.p95}ms`.padStart(7), `${r.p99}ms`.padStart(7), `${r.max}ms`.padStart(7), " " + Object.entries(r.codes).map(([c, n]) => `${c}×${n}`).join(" "));
}

main()
  .catch((e) => {
    console.error("\n" + (e as Error).message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await (sql as unknown as { end: (o?: unknown) => Promise<void> }).end({ timeout: 3 });
    } catch {}
    process.exit(process.exitCode ?? 0);
  });

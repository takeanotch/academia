import { z } from "zod";
import { route, body, bad } from "@/lib/api";
import { currentScope } from "@/lib/runtime-scope";
import { cleanupLoadTest, countRealStudents, getLoadState, isBusy, runLoadTest, stopLoadTest } from "../../../loadtest";

/** État du test de charge + nombre d'étudiants réels (pour proposer « autant que mes étudiants »). */
export const GET = route(async () => ({ state: getLoadState(), real_students: await countRealStudents() }), ["admin"]);

const schema = z.object({
  students: z.number().int().min(1).max(3000),
  ramp: z.number().min(0).max(600).default(30),
  duration: z.number().min(5).max(1800).default(120),
  sync: z.number().min(5).max(300).default(30),
  spread: z.number().min(0).max(120).default(10),
});

/** Lance un test de charge (faux test + faux étudiants, supprimés à la fin). */
export const POST = route(async (req) => {
  if (currentScope()) throw bad("Sur Cloudflare Workers, lancez le test depuis votre PC : npm run loadtest -- --url https://votre-site --students 600");
  if (isBusy()) throw bad("Un test de charge est déjà en cours.");
  const d = await body(req, schema);
  void runLoadTest(d);
  return { ok: true };
}, ["admin"]);

/** Arrête le test en cours (et nettoie les faux comptes). */
export const DELETE = route(async () => {
  if (isBusy()) stopLoadTest();
  else await cleanupLoadTest();
  return { ok: true };
}, ["admin"]);

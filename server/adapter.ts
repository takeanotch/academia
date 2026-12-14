import type { Context, Hono } from "hono";
import { als, parseCookies, type RequestContext } from "./shims/context";
import { currentScope } from "../src/lib/runtime-scope";

type NextHandler = (req: Request & { nextUrl: URL }, ctx: { params: Promise<Record<string, string>> }) => Promise<Response> | Response;
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

async function run(c: Context, handler: NextHandler): Promise<Response> {
  const raw = c.req.raw;
  const req = raw as Request & { nextUrl: URL };
  if (!("nextUrl" in req)) Object.defineProperty(req, "nextUrl", { value: new URL(raw.url), enumerable: false });
  const rc: RequestContext = { req: raw, setCookies: [], jar: parseCookies(raw.headers.get("cookie")), memo: new Map(), after: [] };
  const res = await als.run(rc, async () => handler(req, { params: Promise.resolve(c.req.param() as Record<string, string>) }));
  // Cookies posés pendant la requête
  let out = res;
  if (rc.setCookies.length) {
    try {
      for (const s of rc.setCookies) out.headers.append("set-cookie", s);
    } catch {
      out = new Response(res.body, { status: res.status, statusText: res.statusText, headers: new Headers(res.headers) });
      for (const s of rc.setCookies) out.headers.append("set-cookie", s);
    }
  }
  // Tâches « après la réponse » (notifications push…)
  if (rc.after.length) {
    const runAfter = () => Promise.all(rc.after.map((f) => Promise.resolve().then(f).catch((e) => console.warn("[after]", e?.message || e))));
    const sc = currentScope();
    if (sc) sc.pending.push(runAfter()); // Workers : terminé via ctx.waitUntil
    else setTimeout(runAfter, 0);
  }
  return out;
}

/** Branche les exports GET/POST/PATCH/… d'un ancien fichier route.ts sur l'application Hono. */
export function mount(app: Hono, path: string, mod: Record<string, unknown>) {
  for (const m of METHODS) {
    const h = mod[m];
    if (typeof h === "function") app.on(m, path, (c) => run(c, h as NextHandler));
  }
}

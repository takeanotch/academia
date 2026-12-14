import { sql, ensureSchema, hashPasswordDb } from "../src/lib/db";

/**
 * Test de charge intégré : crée un faux test + de faux étudiants (loadtest_0001…), les fait passer le test
 * par l'API HTTP réelle du serveur (connexion, démarrage, copies de secours, dépôt), puis supprime tout.
 * Utilisé par la page admin « Charge du serveur » et par `npm run loadtest`.
 */
export interface LoadOpts {
  students: number;
  ramp: number; // s : étalement des arrivées
  duration: number; // s : durée avant le dépôt
  sync: number; // s : intervalle des copies de secours
  spread: number; // s : étalement des dépôts
  baseUrl?: string;
  exam?: string; // test existant (sinon un test de démo est créé)
  keep?: boolean;
  /** Connexions faites AVANT l'examen (étalées sur loginRamp s), comme des étudiants déjà connectés. */
  prelogin?: boolean;
  loginRamp?: number;
  /** Latence réseau simulée de chaque étudiant : délai aléatoire 0–N ms avant chaque requête. */
  jitter?: number;
}
interface Stat {
  lat: number[];
  codes: Record<string, number>;
}
export interface LoadState {
  status: "idle" | "preparing" | "running" | "cleaning" | "finished" | "error";
  opts: LoadOpts | null;
  started_at: number | null;
  ended_at: number | null;
  message: string;
  total: number;
  started: number; // étudiants ayant démarré
  done: number;
  failed: number;
  errors: string[];
  stats: { name: string; n: number; p50: number; p95: number; p99: number; max: number; codes: Record<string, number> }[];
}

const PREFIX = "loadtest_";
const PASSWORD = "LoadTest#2026";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pct = (a: number[], p: number) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

let state: LoadState = blank();
let stats = new Map<string, Stat>();
let stopFlag = false;
let demo: { course?: string; exam?: string } = {};

function blank(): LoadState {
  return { status: "idle", opts: null, started_at: null, ended_at: null, message: "", total: 0, started: 0, done: 0, failed: 0, errors: [], stats: [] };
}
function refreshStats() {
  state.stats = [...stats].map(([name, s]) => ({
    name,
    n: s.lat.length,
    p50: Math.round(pct(s.lat, 50)),
    p95: Math.round(pct(s.lat, 95)),
    p99: Math.round(pct(s.lat, 99)),
    max: Math.round(Math.max(0, ...s.lat)),
    codes: s.codes,
  }));
}
export function getLoadState(): LoadState {
  refreshStats();
  return state;
}
export const isBusy = () => ["preparing", "running", "cleaning"].includes(state.status);

async function call(base: string, name: string, method: string, path: string, cookie: string | null, json?: unknown, timeoutMs = 60_000) {
  const t0 = performance.now();
  let s = stats.get(name);
  if (!s) stats.set(name, (s = { lat: [], codes: {} }));
  const mark = (code: string) => {
    s!.lat.push(performance.now() - t0);
    s!.codes[code] = (s!.codes[code] ?? 0) + 1;
  };
  try {
    const res = await fetch(base + path, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(json !== undefined ? { "content-type": "application/json" } : {}) },
      body: json !== undefined ? JSON.stringify(json) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    mark(String(res.status));
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}
    return { status: res.status, data, res };
  } catch (e) {
    mark((e as Error).name === "TimeoutError" ? "timeout" : "réseau");
    return { status: 0, data: null, res: null as Response | null };
  }
}

/** Supprime les faux comptes, le faux test et le faux cours. */
export async function cleanupLoadTest() {
  const u = await sql`delete from users where username like ${PREFIX + "%"} returning id`;
  await sql`delete from exams where title like '[TEST DE CHARGE]%'`;
  await sql`delete from courses where lower(code) = 'loadtest'`.catch(() => {});
  return u.length;
}

export async function countRealStudents() {
  const [r] = await sql`select count(*)::int as n from users where role = 'student' and username not like ${PREFIX + "%"}`;
  return r.n as number;
}

async function prepare(o: LoadOpts) {
  let examId = o.exam;
  let courseId: string;
  if (examId) {
    const [e] = await sql`select id, course_id from exams where id = ${examId}`;
    if (!e) throw new Error("Test introuvable.");
    courseId = e.course_id;
  } else {
    // Restes d'un test interrompu (serveur redémarré…) : on les supprime, et on réutilise le cours s'il reste
    await sql`delete from users where username like ${PREFIX + "%"}`;
    await sql`delete from exams where title like '[TEST DE CHARGE]%'`;
    // Insertion ou réutilisation en une seule requête : jamais de doublon, même si un ancien cours est resté
    const [c] = await sql`
      insert into courses (code, name, description)
      values ('LOADTEST', '[TEST DE CHARGE] Cours de démonstration', 'Créé automatiquement, supprimé à la fin du test de charge')
      on conflict ((lower(code))) do update set name = excluded.name
      returning id`;
    courseId = c.id;
    const mins = Math.ceil((o.ramp + o.duration + o.spread + (o.prelogin ? (o.loginRamp ?? 120) : 0)) / 60) + 10;
    const [e] = await sql`
      insert into exams (course_id, title, status, duration_minutes, max_attempts, show_results)
      values (${courseId}, '[TEST DE CHARGE] Test de démonstration', 'published', ${mins}, 1, 'never') returning id`;
    examId = e.id as string;
    for (let q = 0; q < 10; q++) {
      const opts = ["a", "b", "c", "d"].map((id) => ({ id, label: `Choix ${id.toUpperCase()}` }));
      if (q < 8) await sql`insert into exam_questions (exam_id, position, type, prompt, options, correct, points) values (${examId}, ${q}, 'single', ${`Question ${q + 1} : choisissez la bonne réponse`}, ${sql.json(opts)}, ${sql.json(["a"])}, 2)`;
      else await sql`insert into exam_questions (exam_id, position, type, prompt, points) values (${examId}, ${q}, 'long_text', ${`Question ${q + 1} : rédigez une courte réponse`}, 4)`;
    }
    demo = { course: courseId, exam: examId };
  }

  await sql`delete from users where username like ${PREFIX + "%"}`;
  const hash = await hashPasswordDb(PASSWORD);
  const names = Array.from({ length: o.students }, (_, k) => `${PREFIX}${String(k + 1).padStart(4, "0")}`);
  for (let k = 0; k < names.length; k += 200) {
    const part = names.slice(k, k + 200).map((u) => ({ username: u, email: `${u}@loadtest.invalid`, password_hash: hash }));
    await sql`
      insert into users (username, email, password_hash, first_name, last_name, role, must_change_password)
      select username, email, password_hash, 'Test', 'Charge', 'student', false
      from jsonb_to_recordset(${sql.json(part)}) as t(username text, email text, password_hash text)`;
  }
  await sql`insert into enrollments (course_id, student_id) select ${courseId}, id from users where username like ${PREFIX + "%"} on conflict do nothing`;
  return { examId: examId!, names };
}

/** Latence propre à chaque étudiant (réseau mobile, connexion faible). */
const net = () => sleep(Math.random() * (state.opts?.jitter ?? 0));

async function student(base: string, examId: string, name: string, loginAt: number, startAt: number, submitAt: number) {
  try {
    await sleep(Math.max(0, loginAt - Date.now()));
    if (stopFlag) return;
    const login = await call(base, "POST /api/auth/login (avant l'examen)", "POST", "/api/auth/login", null, { identifier: name, password: PASSWORD });
    const cookie = (login.res?.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
    if (login.status !== 200 || !cookie) throw new Error(`connexion ${login.status}`);
    await sleep(Math.max(0, startAt - Date.now()));
    if (stopFlag) return;
    await net();
    const start = await call(base, "POST /api/exams/:id/start", "POST", `/api/exams/${examId}/start`, cookie, {});
    const attemptId = start.data?.attempt_id as string | undefined;
    if (!attemptId) throw new Error(`démarrage ${start.status} ${start.data?.error ?? ""}`);
    state.started++;
    await net();
    const load = await call(base, "GET /api/attempts/:id", "GET", `/api/attempts/${attemptId}`, cookie);
    const qs: any[] = load.data?.questions ?? load.data?.data?.questions ?? [];
    const answers = qs.map((q) => ({ question_id: q.id as string, answer: Array.isArray(q.options) && q.options.length ? [q.options[0].id as string] : "Réponse du test de charge" }));
    let next = Date.now() + state.opts!.sync * 1000 * (0.5 + Math.random());
    while (next < submitAt && !stopFlag) {
      await sleep(next - Date.now());
      if (stopFlag) return;
      await net();
      await call(base, "POST /api/attempts/:id/sync", "POST", `/api/attempts/${attemptId}/sync`, cookie, { answers, events: [{ type: "focus_lost", at: Date.now() }] });
      next += state.opts!.sync * 1000;
    }
    await sleep(Math.max(0, submitAt - Date.now()));
    if (stopFlag) return;
    await net();
    const sub = await call(base, "POST /api/attempts/:id/submit", "POST", `/api/attempts/${attemptId}/submit`, cookie, { reason: "timeout", answers, events: [] }, 90_000);
    if (sub.status !== 200) throw new Error(`dépôt ${sub.status}`);
    state.done++;
  } catch (e) {
    state.failed++;
    if (state.errors.length < 8) state.errors.push(`${name} : ${(e as Error).message}`);
  }
}

/** Trouve l'adresse sous laquelle le serveur répond à lui-même (IPv4, IPv6 ou « localhost » selon la machine). */
async function findBase(preferred?: string) {
  const port = process.env.PORT || 3000;
  const list = [preferred, `http://localhost:${port}`, `http://127.0.0.1:${port}`, `http://[::1]:${port}`].filter(Boolean) as string[];
  for (const b of list) {
    try {
      const r = await fetch(b.replace(/\/$/, "") + "/api/health", { signal: AbortSignal.timeout(3000) });
      if (r.ok) return b.replace(/\/$/, "");
    } catch {}
  }
  throw new Error(`Le serveur n'arrive pas à se joindre lui-même (essayé : ${list.join(", ")}). Vérifiez PORT dans .env.`);
}

/** Lance le test en arrière-plan ; l'état se lit avec getLoadState(). Renvoie quand tout est terminé. */
export async function runLoadTest(o: LoadOpts, onDone?: () => void) {
  if (isBusy()) throw new Error("Un test de charge est déjà en cours.");
  stats = new Map();
  stopFlag = false;
  demo = {};
  state = { ...blank(), status: "preparing", opts: o, started_at: Date.now(), total: o.students, message: "Création du faux test et des faux étudiants…" };
  try {
    await ensureSchema();
    const base = await findBase(o.baseUrl);
    const { examId, names } = await prepare(o);
    state.status = "running";
    state.message = "Les étudiants passent le test…";
    const t0 = Date.now();
    // Avec --prelogin : tout le monde se connecte d'abord (étalé), puis l'examen commence pour tous
    const examT0 = o.prelogin ? t0 + (o.loginRamp ?? 120) * 1000 + 5000 : t0;
    if (o.prelogin) state.message = `Connexion des étudiants (sur ${o.loginRamp ?? 120} s), puis début de l'examen…`;
    await Promise.all(
      names.map((n) => {
        const startAt = examT0 + Math.random() * o.ramp * 1000;
        const loginAt = o.prelogin ? t0 + Math.random() * (o.loginRamp ?? 120) * 1000 : startAt;
        const submitAt = examT0 + (o.ramp + o.duration) * 1000 + Math.random() * o.spread * 1000;
        return student(base, examId, n, loginAt, startAt, submitAt);
      })
    );
    state.message = stopFlag ? "Arrêté." : "Terminé.";
  } catch (e) {
    state.status = "error";
    state.message = (e as Error).message;
  } finally {
    if (!o.keep) {
      state.status = state.status === "error" ? "error" : "cleaning";
      try {
        const n = await cleanupLoadTest();
        if (state.status === "cleaning") state.message += ` ${n} faux comptes supprimés.`;
      } catch (e) {
        state.message += ` Nettoyage impossible : ${(e as Error).message}`;
      }
    }
    if (state.status !== "error") state.status = "finished";
    state.ended_at = Date.now();
    refreshStats();
    onDone?.();
  }
}

export function stopLoadTest() {
  stopFlag = true;
  if (isBusy()) state.message = "Arrêt en cours…";
}

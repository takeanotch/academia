/** Remplace `next/server` : NextResponse / NextRequest / after, au-dessus des API Web standard. */
import { currentContext } from "./context";

export type NextRequest = Request & { nextUrl: URL };

export class NextResponse extends Response {
  static json(data: unknown, init?: ResponseInit) {
    const h = new Headers(init?.headers);
    if (!h.has("content-type")) h.set("content-type", "application/json");
    return new NextResponse(JSON.stringify(data), { ...init, headers: h });
  }
  static redirect(url: string | URL, status: number | ResponseInit = 307) {
    const init = typeof status === "number" ? { status } : status;
    const h = new Headers(init.headers);
    h.set("location", String(url));
    return new NextResponse(null, { status: 307, ...init, headers: h });
  }
  static next() {
    return new NextResponse(null);
  }
}

/** Exécute `fn` après l'envoi de la réponse (ou tout de suite hors requête). */
export function after(fn: () => unknown) {
  const c = currentContext();
  if (!c) throw new Error("hors requête");
  c.after.push(fn);
}

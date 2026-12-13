import { AsyncLocalStorage } from "node:async_hooks";

/** Contexte d'une requête HTTP : sert aux anciens helpers `cookies()` / `headers()` / cache par requête. */
export interface RequestContext {
  req: Request;
  setCookies: string[];
  jar: Map<string, string>;
  memo: Map<unknown, unknown>;
  after: Array<() => unknown>;
}

export const als = new AsyncLocalStorage<RequestContext>();

export const currentContext = () => als.getStore();

export function parseCookies(header: string | null): Map<string, string> {
  const m = new Map<string, string>();
  for (const part of (header || "").split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (!k) continue;
    try {
      m.set(k, decodeURIComponent(part.slice(i + 1).trim()));
    } catch {
      m.set(k, part.slice(i + 1).trim());
    }
  }
  return m;
}

export interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none" | boolean;
  path?: string;
  expires?: Date;
  maxAge?: number;
  domain?: string;
}

export function serializeCookie(name: string, value: string, o: CookieOptions = {}) {
  let s = `${name}=${encodeURIComponent(value)}`;
  s += `; Path=${o.path ?? "/"}`;
  if (o.domain) s += `; Domain=${o.domain}`;
  if (o.maxAge !== undefined) s += `; Max-Age=${Math.floor(o.maxAge)}`;
  if (o.expires) s += `; Expires=${o.expires.toUTCString()}`;
  if (o.httpOnly) s += "; HttpOnly";
  if (o.secure) s += "; Secure";
  if (o.sameSite) s += `; SameSite=${o.sameSite === true ? "Lax" : o.sameSite[0].toUpperCase() + o.sameSite.slice(1)}`;
  return s;
}

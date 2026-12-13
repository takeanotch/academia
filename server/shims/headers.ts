/** Remplace `next/headers` : lit/écrit les cookies de la requête en cours (AsyncLocalStorage). */
import { currentContext, serializeCookie, type CookieOptions } from "./context";

function ctx() {
  const c = currentContext();
  if (!c) throw new Error("cookies()/headers() appelés hors d'une requête HTTP");
  return c;
}

export async function cookies() {
  const c = ctx();
  return {
    get: (name: string) => (c.jar.has(name) ? { name, value: c.jar.get(name)! } : undefined),
    has: (name: string) => c.jar.has(name),
    getAll: () => [...c.jar].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string, opts?: CookieOptions) => {
      c.jar.set(name, value);
      c.setCookies.push(serializeCookie(name, value, opts));
    },
    delete: (name: string) => {
      c.jar.delete(name);
      c.setCookies.push(serializeCookie(name, "", { path: "/", maxAge: 0, expires: new Date(0), httpOnly: true }));
    },
  };
}

export async function headers() {
  return ctx().req.headers;
}

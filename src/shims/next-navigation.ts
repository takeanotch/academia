import { useMemo } from "react";
import { useLocation, useNavigate, useParams as useRouterParams, useSearchParams as useRouterSearchParams } from "react-router-dom";

/** Remplace `next/navigation` au-dessus de React Router. */
export function useRouter() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      push: (href: string, _opts?: unknown) => navigate(href),
      replace: (href: string, _opts?: unknown) => navigate(href, { replace: true }),
      back: () => navigate(-1),
      forward: () => navigate(1),
      refresh: () => {},
      prefetch: (_href: string) => {},
    }),
    [navigate]
  );
}

export function usePathname() {
  return useLocation().pathname;
}

export function useSearchParams(): URLSearchParams {
  return useRouterSearchParams()[0];
}

export function useParams<T extends Record<string, string> = Record<string, string>>() {
  return useRouterParams() as unknown as T;
}

/** À utiliser dans un rendu : change de page (équivalent de redirect() de Next). */
export function redirect(url: string): never {
  window.location.replace(url);
  throw new Error("redirect");
}

export function notFound(): never {
  throw new Error("NEXT_NOT_FOUND");
}

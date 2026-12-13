"use client";

import { useCallback, useEffect, useState } from "react";
import type { Role } from "./auth/jwt";
import type { FeatureKey } from "./features-shared";

export interface SessionUser {
  id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string | null;
  username: string;
  role: Role;
  avatar_url: string | null;
  must_change_password: boolean;
}
const CACHE_KEY = "acad:session";
export interface SessionInfo {
  user: SessionUser | null;
  school: { name: string; year: string };
  disabled: FeatureKey[];
}

/** Session courante (remplace les layouts serveur de Next.js). */
export function useSession() {
  const [state, setState] = useState<{ loading: boolean; error: string | null; data: SessionInfo | null }>({ loading: true, error: null, data: null });

  const load = useCallback(async () => {
    const cached = (): SessionInfo | null => {
      try {
        return JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      } catch {
        return null;
      }
    };
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 12_000);
      const res = await fetch("/api/session", { credentials: "same-origin", cache: "no-store", signal: ctrl.signal }).finally(() => clearTimeout(t));
      if (!res.ok) throw new Error(res.status === 503 ? "Connexion lente ou instable. Réessayez dans un instant." : "Serveur indisponible");
      const data = (await res.json()) as SessionInfo;
      try {
        if (data.user) localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        else localStorage.removeItem(CACHE_KEY); // déconnecté : on oublie
      } catch {
        /* ignore */
      }
      setState({ loading: false, error: null, data });
    } catch (e) {
      // Sans réseau : on réutilise la dernière session connue (les appels API restent protégés par le serveur)
      const c = cached();
      if (c?.user) setState({ loading: false, error: null, data: c });
      else setState((s) => ({ ...s, loading: false, error: (e as Error).message || "Connexion impossible" }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    loading: state.loading,
    error: state.error,
    user: state.data?.user ?? null,
    school: state.data?.school ?? { name: "Academia", year: "" },
    disabled: state.data?.disabled ?? [],
    reload: load,
  };
}

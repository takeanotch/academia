"use client";

import { Navigate } from "react-router-dom";
import { useSession } from "@/lib/session";
import { homeFor } from "@/lib/auth/jwt";
import { PageLoader } from "@/components/ui/feedback";

/** Accueil : redirige vers l'espace de l'utilisateur, ou vers la connexion. */
export default function Home() {
  const { loading, user } = useSession();
  if (loading) return <PageLoader />;
  return <Navigate to={user ? homeFor(user.role) : "/login"} replace />;
}

"use client";

import { useRouteError } from "react-router-dom";
import { ErrorScreen } from "@/components/error-screen";

/** Erreur de rendu d'une page (remplace error.tsx / global-error.tsx de Next.js). */
export default function RouteError() {
  const error = useRouteError() as Error | undefined;
  if (error) console.error(error);
  return <ErrorScreen reset={() => window.location.reload()} />;
}

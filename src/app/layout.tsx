"use client";

import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BusyOverlay } from "@/components/busy-overlay";
import { ToastProvider } from "@/components/ui/toast";
import { ConfirmProvider } from "@/components/ui/overlay";

/** Racine de l'application : notifications, confirmations, retour en haut de page à chaque navigation. */
export default function RootLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Outlet />
      </ConfirmProvider>
      <BusyOverlay />
    </ToastProvider>
  );
}

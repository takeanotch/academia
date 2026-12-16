"use client";

import { useEffect } from "react";
import { registerOffline } from "@/lib/offline";

/** Installe le service worker (pages du test rechargeables sans réseau, modèles IA gardés en cache). */
export function OfflineRegister() {
  useEffect(() => registerOffline(), []);
  return null;
}

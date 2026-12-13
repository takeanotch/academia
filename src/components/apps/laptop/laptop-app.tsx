"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import "@fontsource/russo-one/400.css";
import "./laptop.css";
import LaptopGame from "./laptop-game";
import HardwareViewer from "./hardware-viewer";
import PeripheralsViewer from "./peripherals-viewer";
import CoursViewer from "./cours-viewer";

/** Les quatre écrans de l'application : le jeu et ses trois visualiseurs 3D. */
export type LaptopView = "game" | "hardware" | "periph" | "cours";

/**
 * « Assemble ton laptop » : jeu 3D de montage / démontage d'un laptop ou d'un PC,
 * avec visualiseur de composants, de périphériques et fiches de cours + quiz.
 * Les moteurs (three.js 0.128) et les interfaces sont ceux du projet d'origine ; ils vivent dans ./engine.
 */
export function LaptopApp(_props: { username: string; appKey: string }) {
  const [view, setView] = useState<LaptopView>("game");
  const [fs, setFs] = useState(false);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setFs(document.fullscreenElement === host.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void host.current?.requestFullscreen?.().catch(() => {});
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <button type="button" onClick={toggleFs} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:bg-hover hover:text-fg">
          {fs ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {fs ? "Quitter le plein écran" : "Plein écran"}
        </button>
      </div>
      <div
        ref={host}
        className="lg-host relative overflow-hidden rounded-2xl border border-line bg-[#0c0d10]"
        style={{ height: fs ? "100vh" : "clamp(540px, calc(100dvh - 210px), 920px)" }}
      >
        {view === "game" && <LaptopGame go={setView} />}
        {view === "hardware" && <HardwareViewer go={setView} />}
        {view === "periph" && <PeripheralsViewer go={setView} />}
        {view === "cours" && <CoursViewer go={setView} />}
      </div>
    </div>
  );
}

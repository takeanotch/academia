'use client';

import { useEffect, useRef } from 'react';
import type { LaptopView } from './laptop-app';

export default function PeripheralsViewer({ go }: { go: (v: LaptopView) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    import('./engine/peripherals-viewer').then((m) => {
      if (!dead && stageRef.current) stop = m.startPeripherals(stageRef.current);
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  return (
    <main className="hv select-none">
      <div id="stage" ref={stageRef} />
      <nav className="absolute left-3 top-[max(12px,env(safe-area-inset-top))] z-10 flex gap-2">
        <button type="button" onClick={() => go('game')} className="flex h-11 items-center gap-2 rounded-full border border-white/10 bg-[rgba(20,22,26,.72)] px-4 text-sm font-semibold backdrop-blur-md">
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth={2.2} strokeLinecap="round"><path d="M15 6l-6 6 6 6" /></svg>
          Jeu
        </button>
        <button type="button" onClick={() => go('hardware')} className="flex h-11 items-center rounded-full border border-white/10 bg-[rgba(20,22,26,.72)] px-4 text-sm font-semibold backdrop-blur-md">Composants</button>
      </nav>
      <div className="grp" role="group" aria-label="Catégorie"><button data-g="p" aria-pressed="true">Périphériques</button><button data-g="o" aria-pressed="false">Autres</button></div>
      <div className="bar">
        <div className="seg" role="group" aria-label="Périphérique">
          <button data-k="kb" aria-pressed="true">Clavier</button>
          <button data-k="mouse" aria-pressed="false">Souris filaire</button>
          <button data-k="mouseW" aria-pressed="false">Souris sans fil</button>
          <button data-k="usb" aria-pressed="false">Clé USB</button>
          <button data-k="printer" aria-pressed="false">Imprimante</button>
          <button data-k="scanner" aria-pressed="false">Scanner</button>
          <button data-k="monitor" aria-pressed="false">Écran</button>
          <button data-k="webcam" aria-pressed="false">Webcam</button>
          <button data-k="headset" aria-pressed="false">Casque</button>
          <button data-k="speakers" aria-pressed="false">Enceintes</button>
          <button data-k="hdd" aria-pressed="false">Disque externe</button>
          <button data-k="hub" aria-pressed="false">Hub USB</button>
          <button data-k="pad" aria-pressed="false">Manette</button>
          <button data-k="mic" aria-pressed="false">Micro</button><button data-k="router" aria-pressed="false">Routeur Wi‑Fi</button><button data-k="ups" aria-pressed="false">Onduleur</button><button data-k="proj" aria-pressed="false">Vidéoprojecteur</button><button data-k="tablet" aria-pressed="false">Tablette graphique</button><button data-k="reader" aria-pressed="false">Lecteur de cartes</button><button data-k="p3d" aria-pressed="false">Imprimante 3D</button><button data-k="bar" aria-pressed="false">Lecteur code-barres</button><button data-k="finger" aria-pressed="false">Lecteur d’empreinte</button><button data-k="essd" aria-pressed="false">SSD externe</button><button data-g="o" data-k="hdmiC" aria-pressed="false">HDMI</button><button data-g="o" data-k="vgaC" aria-pressed="false">VGA</button><button data-g="o" data-k="dpC" aria-pressed="false">DisplayPort</button><button data-g="o" data-k="sataC" aria-pressed="false">SATA</button><button data-g="o" data-k="spC" aria-pressed="false">Alim SATA</button><button data-g="o" data-k="ideC" aria-pressed="false">PATA (IDE)</button><button data-g="o" data-k="usbC2" aria-pressed="false">USB</button><button data-g="o" data-k="ethC" aria-pressed="false">Réseau RJ45</button><button data-g="o" data-k="pwrC" aria-pressed="false">Câble secteur</button>
        </div>
        <span className="sep" />
        <button className="ic" id="bHs" aria-pressed="false" aria-label="Ouvrir" title="Ouvrir"><svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></svg></button>
        <button className="ic" id="bRot" aria-pressed="true" aria-label="Rotation auto" title="Rotation auto"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2" /><path d="M20 4v5h-5" /></svg></button>
      </div>
    </main>
  );
}

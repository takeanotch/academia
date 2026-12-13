'use client';

import { useEffect, useRef } from 'react';
import type { LaptopView } from './laptop-app';

export default function CoursViewer({ go }: { go: (v: LaptopView) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    import('./engine/cours-viewer').then((m) => {
      if (!dead && stageRef.current) stop = m.startCours(stageRef.current);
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
      </nav>
      <button className="easy" id="bEasy" aria-pressed="false"><span className="tg" />Explication simple</button>
      <div className="mode" role="group" aria-label="Mode"><button data-m="f" aria-pressed="true">Fiches</button><button data-m="q" aria-pressed="false">Quiz</button></div>
      <div className="sub" id="sub" hidden />
      <div className="sheet" id="sheet" hidden />
      <div className="quiz" id="quiz" hidden />
      <div className="bar">
       <div className="seg" role="group" aria-label="Component">
        <button data-k="mb" aria-pressed="true">Carte mère</button><button data-k="cpu" aria-pressed="false">CPU</button><button data-k="cool" aria-pressed="false">Ventirad</button><button data-k="ram" aria-pressed="false">RAM</button><button data-k="gpu" aria-pressed="false">GPU</button><button data-k="ssd" aria-pressed="false">SSD M.2</button><button data-k="sata" aria-pressed="false">SSD SATA</button><button data-k="hdd" aria-pressed="false">HDD</button><button data-k="psu" aria-pressed="false">Alimentation</button><button data-k="fan" aria-pressed="false">Ventilateur</button><button data-k="nic" aria-pressed="false">Réseau</button><button data-k="wifi" aria-pressed="false">Wi‑Fi</button><button data-k="snd" aria-pressed="false">Carte son</button><button data-k="bat" aria-pressed="false">Batterie</button><button data-k="cmos" aria-pressed="false">Pile CMOS</button><button data-k="dvd" aria-pressed="false">DVD</button><button data-k="cab" aria-pressed="false">Câbles</button><button data-k="lcd" aria-pressed="false">Dalle (laptop)</button><button data-k="tp" aria-pressed="false">Touchpad</button><button data-k="cam" aria-pressed="false">Webcam (laptop)</button>
       </div>
       <span className="sep" />
       <button className="ic" id="bInfo" aria-label="Fiche de la pièce" title="Fiche"><span>!</span></button>
       <button className="ic" id="bHs" aria-pressed="false" aria-label="Heatsink or cover" title="Heatsink / cover"><svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg></button>
       <button className="ic" id="bRot" aria-pressed="true" aria-label="Auto-rotate" title="Auto-rotate"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/></svg></button>
      </div>
    </main>
  );
}

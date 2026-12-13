'use client';

import Badge from './badge';
import { useEffect, useRef } from 'react';
import type { LaptopView } from './laptop-app';

export default function LaptopGame({ go }: { go: (v: LaptopView) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    import('./engine/laptop-game').then((m) => {
      if (!dead && stageRef.current) stop = m.startGame(stageRef.current, { wallpaper: '/apps/laptop/wallpaper.jpg' });
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  return (
    <main className="lg-game absolute inset-0 select-none overflow-hidden bg-[#0c0d10] text-white">
      <div id="stage" ref={stageRef} className="absolute inset-0 touch-none" />
      <div id="prog" className="prog" />

      <div className="pointer-events-none absolute inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-10 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button id="menu" className="pill menu" aria-label="Changer de machine">
            <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
          </button>
          <div role="group" aria-label="Mode" className="pill mode">
            <button id="mA" aria-pressed="true">Monter</button>
            <button id="mD" aria-pressed="false">Démonter</button>
          </div>
        </div>
        <div className="pill stats pointer-events-auto">
          <span>
            <svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg>
            <b id="tm">00:00</b>
          </span>
          <span className="mk">
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
            <b id="mk">0</b>
          </span>
        </div>
      </div>

      <div id="toast" className="toast" />
      <div id="tray" className="tray" />
      <button id="power" className="power" aria-label="Allumer le laptop">
        <svg viewBox="0 0 24 24"><path d="M12 3v8" /><path d="M6.3 6.8a8 8 0 1 0 11.4 0" /></svg>
      </button>
      <div id="over" className="over" />

      <div id="intro" className="intro">
        <div className="in">
          <Badge />
          <h1>TON LAPTOP</h1>
          <p>Monte un laptop ou un PC (moderne ou classique) pièce par pièce, branche tout, puis allume-le.</p>
          <div className="mach" role="group" aria-label="Machine">
            <button id="kL" aria-pressed="true">Laptop</button>
            <button id="kD" aria-pressed="false">PC moderne</button>
            <button id="kC" aria-pressed="false">PC classique</button>
          </div>
          <p className="hint">Choisis la machine, puis <b>Monter</b> ou <b>Démonter</b> en haut pour commencer.</p>
        </div>
        <div className="navs" role="group" aria-label="Autres écrans">
          <button type="button" onClick={() => go('hardware')}>Composants 3D</button>
          <button type="button" onClick={() => go('periph')}>Périphériques 3D</button>
          <button type="button" onClick={() => go('cours')}>Cours &amp; quiz</button>
        </div>
      </div>
    </main>
  );
}

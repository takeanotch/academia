"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Détection de parole pendant un test, 100 % sur l'appareil : AUCUN son n'est enregistré ni envoyé.
 * On mesure seulement le niveau sonore dans la bande de la voix (300–3400 Hz), au-dessus du bruit
 * de fond de la pièce (appris en continu). Quand l'étudiant parle trop (cumul de parole sur une fenêtre
 * glissante, signe qu'il pose des questions ou dicte), `onFlag` est appelé.
 */

/** Paroles cumulées sur la fenêtre pour signaler (ms). */
export const VOICE_SPEECH_MS = 5000;
/** Fenêtre glissante (ms). */
export const VOICE_WINDOW_MS = 15000;
/** Même alerte au plus toutes les 30 s. */
const COOLDOWN_MS = 30_000;
/** Marge au-dessus du bruit de fond pour considérer qu'il y a une voix (dB). */
const MARGIN_DB = 12;
/** En dessous, c'est le silence quel que soit le bruit de fond (dB, échelle de l'analyseur). */
const ABS_MIN_DB = -62;

export type VoiceFlag = { detail: { parole_s: number; fenetre_s: number; niveau_db: number } };

export function useVoiceDetector(stream: MediaStream | null, enabled: boolean, onFlag: (f: VoiceFlag) => void) {
  const flagRef = useRef(onFlag);
  flagRef.current = onFlag;
  /** Niveau courant 0..1 (pour un petit indicateur), mis à jour ~4 fois/s */
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (!enabled || !stream || !stream.getAudioTracks().length) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    void ctx.resume().catch(() => {});
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    an.smoothingTimeConstant = 0.3;
    src.connect(an); // pas de sortie vers les haut-parleurs
    const bins = new Float32Array(an.frequencyBinCount);
    const hz = ctx.sampleRate / an.fftSize;
    const lo = Math.max(1, Math.floor(300 / hz));
    const hi = Math.min(bins.length - 1, Math.ceil(3400 / hz));

    let floor = -75; // bruit de fond estimé (dB)
    const speech: number[] = []; // horodatages des tranches de parole (100 ms chacune)
    let last = 0;
    let uiAt = 0;

    const t = setInterval(() => {
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      an.getFloatFrequencyData(bins);
      // Énergie moyenne de la bande de la voix, en dB
      let p = 0;
      for (let i = lo; i <= hi; i++) p += Math.pow(10, bins[i] / 10);
      const db = 10 * Math.log10(p / (hi - lo + 1) + 1e-12);
      const now = Date.now();
      const voiced = db > ABS_MIN_DB && db > floor + MARGIN_DB;
      // Bruit de fond : descend vite quand c'est plus calme, monte très lentement (ventilateur, pluie…)
      if (!voiced) floor = db < floor ? floor * 0.7 + db * 0.3 : floor * 0.995 + db * 0.005;
      if (voiced) speech.push(now);
      while (speech.length && now - speech[0] > VOICE_WINDOW_MS) speech.shift();
      const talkMs = speech.length * 100;
      if (now - uiAt > 250) {
        uiAt = now;
        setLevel(Math.max(0, Math.min(1, (db - floor) / 30)));
      }
      if (talkMs >= VOICE_SPEECH_MS && now - last > COOLDOWN_MS && document.visibilityState === "visible") {
        last = now;
        speech.length = 0;
        flagRef.current({ detail: { parole_s: talkMs / 1000, fenetre_s: VOICE_WINDOW_MS / 1000, niveau_db: Math.round(db) } });
      }
    }, 100);

    return () => {
      clearInterval(t);
      src.disconnect();
      void ctx.close().catch(() => {});
    };
  }, [stream, enabled]);

  return level;
}

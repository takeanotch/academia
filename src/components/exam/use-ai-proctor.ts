"use client";

import { useEffect, useRef } from "react";
import { analyzeFrame, loadProctorModels, ProctorRules, type Flag } from "./ai-proctor";

/**
 * Surveillance IA pendant un test : analyse le flux caméra déjà ouvert (~3 images/s pour les visages,
 * objets toutes les ~2 s) et appelle `onFlag` quand une situation suspecte persiste.
 * Tout reste sur l'appareil ; l'onglet caché met l'analyse en pause.
 */
export function useAiProctor(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  onFlag: (flag: Flag) => void,
  onUnavailable?: (error: string) => void
) {
  const flagRef = useRef(onFlag);
  flagRef.current = onFlag;
  const failRef = useRef(onUnavailable);
  failRef.current = onUnavailable;

  useEffect(() => {
    if (!enabled) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const rules = new ProctorRules();

    loadProctorModels()
      .then((models) => {
        let tick = 0;
        const loop = () => {
          if (stop) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && v.videoWidth && document.visibilityState === "visible") {
            try {
              const frame = analyzeFrame(models, v, tick++ % 6 === 0);
              rules.update(frame).flags.forEach((f) => flagRef.current(f));
            } catch {
              /* image illisible : on passe à la suivante */
            }
          }
          timer = setTimeout(loop, 330);
        };
        loop();
      })
      .catch((e) => !stop && failRef.current?.((e as Error)?.message || "Modèles IA indisponibles"));

    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [enabled, videoRef]);
}

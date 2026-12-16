"use client";

import { useEffect, useRef, useState } from "react";
import { analyzeFrame, loadProctorModels, ProctorRules, type Flag } from "./ai-proctor";

export type AiStatus = "off" | "loading" | "active" | "unavailable";

/**
 * Surveillance IA pendant un test : analyse le flux de la caméra (visages ~4 fois/s, objets ~1 fois/s,
 * ralenti automatiquement sur un appareil lent) et appelle `onFlag` quand une situation suspecte dure.
 * Tout reste sur l'appareil ; l'onglet caché met l'analyse en pause (la sortie d'onglet est déjà une infraction).
 *
 * La vidéo doit vraiment tourner : si le navigateur la met en pause (mobile, économie d'énergie),
 * elle est relancée, sinon l'IA analyserait une image figée où le visage est toujours là.
 */
export function useAiProctor(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  onFlag: (flag: Flag) => void,
  onUnavailable?: (error: string) => void,
  isTyping?: () => boolean
): AiStatus {
  const flagRef = useRef(onFlag);
  flagRef.current = onFlag;
  const failRef = useRef(onUnavailable);
  failRef.current = onUnavailable;
  const typingRef = useRef(isTyping);
  typingRef.current = isTyping;
  const [status, setStatus] = useState<AiStatus>("off");

  useEffect(() => {
    if (!enabled) {
      setStatus("off");
      return;
    }
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Calibrage automatique sur les premières secondes (le téléphone ou la webcam n'est pas toujours en face)
    const rules = new ProctorRules(undefined, 30_000, true);
    setStatus("loading");

    loadProctorModels()
      .then((models) => {
        if (stop) return;
        setStatus("active");
        let lastObj = 0;
        let lastTime = -1;
        let frozenSince = 0;
        let cost = 0; // durée moyenne d'une analyse (ms)
        const loop = () => {
          if (stop) return;
          const v = videoRef.current;
          let wait = 250;
          if (v && v.srcObject && document.visibilityState === "visible") {
            if (v.paused) void v.play().catch(() => {});
            // Image figée (vidéo bloquée par le navigateur) : on attend qu'elle reparte
            if (v.currentTime === lastTime) frozenSince ||= Date.now();
            else frozenSince = 0;
            lastTime = v.currentTime;
            const frozen = frozenSince > 0 && Date.now() - frozenSince > 1500;
            if (v.readyState >= 2 && v.videoWidth && !frozen) {
              const now = performance.now();
              const withObjects = now - lastObj > Math.max(900, cost * 6);
              if (withObjects) lastObj = now;
              try {
                const frame = analyzeFrame(models, v, withObjects);
                cost = cost ? cost * 0.8 + frame.ms * 0.2 : frame.ms;
                rules.update(frame, Date.now(), typingRef.current?.() ?? false).flags.forEach((f) => flagRef.current(f));
              } catch {
                /* image illisible : on passe à la suivante */
              }
              // Appareil lent : on espace les analyses pour garder le test fluide
              wait = Math.min(800, Math.max(250, cost * 3));
            }
          }
          timer = setTimeout(loop, wait);
        };
        loop();
      })
      .catch((e) => {
        if (stop) return;
        setStatus("unavailable");
        failRef.current?.((e as Error)?.message || "Modèles IA indisponibles");
      });

    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [enabled, videoRef]);

  return status;
}

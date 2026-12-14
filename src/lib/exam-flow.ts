/** Déroulement d'un test : affichage, retour en arrière, minuteur (partagé serveur / navigateur). */
export type ExamFlow = {
  one_question_per_page?: boolean;
  lock_navigation?: boolean;
  timer_mode?: "exam" | "question";
  question_seconds?: number;
  question_times?: Record<string, number>;
};

export const DEFAULT_QUESTION_SECONDS = 60;

/** Le minuteur par question n'existe qu'en mode « question par question ». */
export const perQuestionTimer = (s: ExamFlow) => s.timer_mode === "question";
export const onePerPage = (s: ExamFlow) => Boolean(s.one_question_per_page || s.lock_navigation || perQuestionTimer(s));
/** Avec un minuteur par question, on ne revient jamais en arrière (sinon le temps se rejoue). */
export const noGoingBack = (s: ExamFlow) => Boolean(s.lock_navigation || perQuestionTimer(s));

export const questionSeconds = (s: ExamFlow, id: string) => {
  const own = s.question_times?.[id];
  return own && own > 0 ? own : s.question_seconds && s.question_seconds > 0 ? s.question_seconds : DEFAULT_QUESTION_SECONDS;
};

export const totalSeconds = (s: ExamFlow, ids: string[]) => ids.reduce((t, id) => t + questionSeconds(s, id), 0);

/** 75 → « 1 min 15 s », 45 → « 45 s », 120 → « 2 min » */
export function fmtSeconds(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h && `${h} h`, m && `${m} min`, s && `${s} s`].filter(Boolean).join(" ") || "0 s";
}

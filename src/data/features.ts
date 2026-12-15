/** O que abre o Paywall. Cada valor vai ao Zaraz, para medir qual trava atrai mais cliques. */
export type PaywallFeature =
  | "week_2"
  | "diet"
  | "sleep"
  | "consistency"
  | "kit"
  | "vibe"
  | "settings"
  | "profile"
  | "topbar_unlock";

/** Quantas sessões de cada trilha vêm abertas: só a 00, a Abertura. */
export const OPEN_SESSION_COUNT = 1;

/** A sessão de hipertrofia do plano de retorno é a trava de constância. */
const RETURN_PLAN_SESSION = 7;

export function getSessionFeature(pillar: string, sessionNumber: number): PaywallFeature {
  if (pillar === "dieta") return "diet";
  if (pillar === "sono") return "sleep";
  return sessionNumber === RETURN_PLAN_SESSION ? "consistency" : "week_2";
}

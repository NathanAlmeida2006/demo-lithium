/**
 * A ação principal da Hoje na demo. Só o treino é liberado, então é sempre sobre ele: continuar, rever ou começar.
 * No app pago a regra também olha o sono, a retomada e a trilha.
 */
import { getLocalDate } from "./calendar.js";
import { filterByType } from "./indicators.js";

/**
 * @param {import("./records.js").UserData} userData - Documento do leitor.
 * @param {Date} [now=new Date()] - Hora de referência.
 * @returns {{target: string[], label: string, pillar: string, title: string, isDraft?: boolean}} Botão principal da Hoje.
 */
export function getTodayAction(userData, now = new Date()) {
  const today = getLocalDate(now);
  const todayWorkouts = filterByType(userData.records, "treino").filter(
    (record) => record.date === today,
  );
  // O rascunho vence o treino já fechado do mesmo dia: o que está em curso vem primeiro.
  const workout =
    todayWorkouts.find((record) => "state" in record && record.state === "draft") ??
    todayWorkouts[0];
  if (!workout)
    return {
      pillar: "hipertrofia",
      label: "Começar o Treino A",
      title: "Treino A",
      target: ["anotar", "treino"],
    };
  const isDraft = "state" in workout && workout.state === "draft";
  return {
    pillar: "hipertrofia",
    title: "Treino " + workout.workout,
    isDraft,
    label: isDraft ? "Retomar treino" : "Ver o treino de hoje",
    target: ["anotar", "treino", workout.id],
  };
}

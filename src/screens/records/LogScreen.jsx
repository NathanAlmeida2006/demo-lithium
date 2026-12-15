import { getLocalDate } from "../../domain/calendar.js";
import { LockedPanel } from "../../demo/LockedPanel.tsx";
import { isEditTarget } from "../../domain/records.js";
import { MissingRecord } from "./Closing.jsx";
import { WeightLog } from "./WeightLog.jsx";

/**
 * Anotar na demo: o peso abre; a noite e as refeições são do app completo.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {string} props.type - Tipo do registro a anotar: `sono`, `dieta` ou `peso`.
 * @param {string} [props.recordId] - Id do registro a editar.
 * @param {string} [props.day] - Dia a anotar, quando não há registro a editar; o padrão é hoje.
 * @returns {import("react").JSX.Element} O registro de peso, ou a tela travada.
 */
export function LogScreen({ userData, type, recordId, day = getLocalDate() }) {
  if (type === "peso")
    return isEditTarget(userData.records, "peso", recordId) ? (
      <WeightLog userData={userData} recordId={recordId} day={day} />
    ) : (
      <MissingRecord />
    );
  const isSleep = type === "sono";
  return (
    <LockedPanel
      kicker={isSleep ? "registro · sono" : "registro · dieta"}
      titleLines={isSleep ? ["Sua", "noite."] : ["Sua", "dieta."]}
      text="Esse registro faz parte do app completo."
      feature={isSleep ? "sleep" : "diet"}
      backHref="#/registros"
      backLabel="Voltar ao Registro"
    />
  );
}

import { decideRule12 } from "../../domain/rule12.js";
import { LockedButton } from "../../demo/LockedButton.tsx";

/**
 * A sugestão de um exercício cuja técnica já foi confirmada em um registro anterior.
 * @param {object} props
 * @param {import("../../domain/workout.js").SheetExercise} props.exercise - Exercício da ficha, com a faixa de repetições.
 * @param {import("../../domain/records.js").LoggedSet[]} props.doneSets - Séries já anotadas, de onde sai a sugestão.
 * @returns {import("react").JSX.Element} A sugestão da Regra do 12.
 */
export function Rule12({ exercise, doneSets }) {
  const decision = decideRule12(
    doneSets.map((set) => set.reps),
    exercise.range.max,
  );
  return (
    <div className="log-rule12">
      <div role="status">
        <p>
          {decision === "raise"
            ? "Regra do 12: na próxima sessão, sobe no menor salto que a sua academia permitir."
            : "Regra do 12: repete o peso na próxima sessão, até completar o topo da faixa em todas as séries."}
        </p>
        <p className="copy-secondary">É sugestão. Quem decide, na hora, é você.</p>
        <LockedButton feature="kit">Reler a Regra do 12</LockedButton>
      </div>
    </div>
  );
}

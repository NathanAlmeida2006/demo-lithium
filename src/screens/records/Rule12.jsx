import { decideRule12 } from "../../domain/rule12.js";
import { LockedButton } from "../../demo/LockedButton.tsx";

/**
 * A sugestão nasce da caixa, nunca sozinha: técnica é o que o aparelho não mede.
 * @param {object} props
 * @param {import("../../domain/workout.js").SheetExercise} props.exercise - Exercício da ficha, com a faixa de repetições.
 * @param {import("../../domain/records.js").LoggedSet[]} props.doneSets - Séries já anotadas, de onde sai a sugestão.
 * @param {boolean} props.isMarked - Se o leitor marcou que as séries saíram com técnica.
 * @param {(isMarked: boolean) => void} props.onTechnique - Chamado ao marcar ou desmarcar a técnica.
 * @returns {import("react").JSX.Element} A caixa de técnica e, quando marcada, a sugestão da Regra do 12.
 */
export function Rule12({ exercise, doneSets, isMarked, onTechnique }) {
  const decision = decideRule12(
    doneSets.map((set) => set.reps),
    exercise.range.max,
  );
  return (
    <div className="log-rule12">
      <label className="option">
        <input
          type="checkbox"
          checked={isMarked}
          onChange={(event) => onTechnique(event.target.checked)}
        />
        <span>Todas as séries saíram com técnica?</span>
      </label>
      {isMarked && (
        <div role="status">
          <p>
            {decision === "raise"
              ? "Regra do 12: na próxima sessão, sobe no menor salto que a sua academia permitir."
              : "Regra do 12: repete o peso na próxima sessão, até completar o topo da faixa em todas as séries."}
          </p>
          <p className="copy-secondary">É sugestão. Quem decide, na hora, é você.</p>
          <LockedButton feature="kit">Reler a Regra do 12</LockedButton>
        </div>
      )}
    </div>
  );
}

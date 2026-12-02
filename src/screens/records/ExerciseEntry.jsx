import { useState } from "react";
import { getSetUnit, hasRule12 } from "../../domain/workout.js";
import { MAX_WORKOUT_SETS } from "../../domain/records.js";
import { NumberStepper } from "../../components/ui/NumberStepper.jsx";
import { padTwoDigits, formatNumber, pluralize } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { MovementMedia } from "../../components/features/MovementMedia.jsx";
import { RestTimer } from "./RestTimer.jsx";
import { Rule12 } from "./Rule12.jsx";
import { WorkoutExecution } from "./WorkoutExecution.jsx";

/** O ajuste da carga é granularidade da tela, não o menor salto do protocolo, que a academia define. */
const LOAD_STEP = 1;

/**
 * As ações de um exercício, como `actionsOf` do hook da ficha as monta.
 * @typedef {ReturnType<ReturnType<typeof import("./useWorkoutSheet.js").useWorkoutSheet>["actionsOf"]>} ExerciseActions
 */

/**
 * Um exercício da ficha: o cabeçalho que abre, as séries anotadas e, aberto, os ajustes e o botão de confirmar.
 * @param {object} props
 * @param {import("../../domain/workout.js").SheetExercise} props.exercise - Exercício da ficha, com as chaves do plano (`planned`, `range`, `substitutes`...).
 * @param {number} props.order - Posição do exercício na ficha, a partir de 1.
 * @param {import("../../domain/workout.js").Movement} props.movement - Movimento que ocupa o lugar agora: o titular ou o substituto.
 * @param {import("../../domain/records.js").LoggedSet[]} props.doneSets - Séries já anotadas neste exercício.
 * @param {import("../../domain/records.js").LoggedExercise|null|undefined} props.logged - Exercício gravado no registro, com a marca de técnica.
 * @param {{reps: number|null, load?: number|null}} props.proposal - Valores que o próximo toque grava; `null` enquanto o campo digitado não é número.
 * @param {boolean} props.isOpen - Se o exercício está aberto na tela.
 * @param {number|null} props.restStartedAt - Instante (ms) em que o descanso começou, se houver.
 * @param {boolean} props.isSubstituting - Se a troca de aparelho está aberta.
 * @param {ExerciseActions} props.actions - Ações do exercício: `open`, `adjust`, `input`, `confirm`, `undo`, `setTechnique`, `substitute` e `toggleSubstitution`.
 * @returns {import("react").JSX.Element} Um item da lista de anotação.
 */
export function ExerciseEntry({
  exercise,
  order,
  movement,
  doneSets,
  logged,
  proposal,
  isOpen,
  restStartedAt,
  isSubstituting,
  actions,
}) {
  const [isExecutionOpen, setIsExecutionOpen] = useState(false);
  const { open, adjust, input, confirm, undo, setTechnique, substitute, toggleSubstitution } =
    actions;
  const remaining = exercise.planned - doneSets.length;
  const atSetLimit = doneSets.length >= MAX_WORKOUT_SETS;
  const sets = Array.from(
    { length: Math.max(exercise.planned, doneSets.length) },
    (_, index) => doneSets[index],
  );
  const state = remaining <= 0 ? "feito" : isOpen ? "agora" : "espera";
  const unit = getSetUnit(exercise);
  const isMinutes = unit === "min";
  const options = [exercise, ...exercise.substitutes];
  const guide = movement.guide || exercise.guide;
  const rangeText = exercise.range.min + " a " + exercise.range.max + " " + unit;

  return (
    <li className="log-exercise" data-estado={state} data-aberto={isOpen}>
      <button className="log-heading" onClick={open} aria-expanded={isOpen}>
        <MovementMedia guide={guide} exerciseId={movement.exerciseId} />
        <span className="log-heading-copy">
          <span className="log-order">{padTwoDigits(order)}</span>
          <strong>{movement.name}</strong>
          <span className="copy-secondary">
            {pluralize(exercise.planned, "série", "séries")} · {rangeText}
          </span>
          <span className="sr-only">
            {pluralize(doneSets.length, "série anotada", "séries anotadas")}
          </span>
        </span>
        <span className="exercise-state">
          {remaining <= 0 ? "Feito" : isOpen ? "Em foco" : "Abrir"}
          {remaining <= 0 ? (
            <Icon name="check" size={18} />
          ) : (
            <span aria-hidden="true">{isOpen ? "−" : "+"}</span>
          )}
        </span>
      </button>

      <div className="log-exercise-overview" aria-hidden="true">
        <div>
          <div className="log-exercise-bars">
            {sets.map((set, index) => (
              <span key={index} data-feita={Boolean(set)} />
            ))}
          </div>
        </div>
      </div>
      <div className="log-exercise-panel" inert={!isOpen} aria-hidden={!isOpen}>
        <div>
          <div className="exercise-grid">
            <div className="exercise-record">
              <div className="log-body">
                <div className="log-settings">
                  <NumberStepper
                    label={isMinutes ? "Minutos" : unit === "s" ? "Segundos" : "Repetições"}
                    hint={"meta " + exercise.range.min + " a " + exercise.range.max}
                    value={proposal.reps}
                    step={1}
                    min={1}
                    onAdjust={(delta) => adjust("reps", delta, 1)}
                    onType={(text) => input("reps", text)}
                  />
                  <NumberStepper
                    label="Carga (kg)"
                    value={/** @type {number|null} */ (proposal.load)}
                    step={LOAD_STEP}
                    min={0}
                    emptyText="sem carga"
                    onAdjust={(delta) => adjust("load", delta, 0)}
                    onType={(text) => input("load", text)}
                  />
                </div>
                <button
                  className="button primary log-confirm"
                  data-seta="nenhuma"
                  onClick={(event) => confirm(event.currentTarget)}
                  disabled={atSetLimit}
                >
                  <Icon name="check" />
                  {atSetLimit
                    ? "Limite de " + MAX_WORKOUT_SETS + " séries atingido"
                    : remaining > 0
                      ? "Série " + (doneSets.length + 1) + " de " + exercise.planned + " feita"
                      : "Anotar mais uma série"}
                </button>
                {restStartedAt && exercise.rest && (
                  <div className="log-series-reveal">
                    <div>
                      <RestTimer since={restStartedAt} rest={exercise.rest} />
                    </div>
                  </div>
                )}
                {doneSets.length > 0 && (
                  <div className="log-series-reveal">
                    <div>
                      <button className="button-copy" onClick={undo}>
                        Desfazer a última série
                      </button>
                    </div>
                  </div>
                )}
                <div className="log-support">
                  <button
                    type="button"
                    className="button secondary"
                    data-seta="nenhuma"
                    aria-haspopup="dialog"
                    onClick={() => setIsExecutionOpen(true)}
                  >
                    Como executar
                  </button>
                  {exercise.substitutes.length > 0 && (
                    <button
                      type="button"
                      className="button secondary"
                      data-seta="nenhuma"
                      onClick={toggleSubstitution}
                      aria-expanded={isSubstituting}
                    >
                      Aparelho ocupado?
                    </button>
                  )}
                </div>
                {isOpen && isExecutionOpen && (
                  <WorkoutExecution
                    key={movement.exerciseId}
                    movement={movement}
                    guide={guide}
                    onClose={() => setIsExecutionOpen(false)}
                  />
                )}
                {isSubstituting && (
                  <ul className="log-substitutes" aria-label={"Substituir " + movement.name}>
                    {options.map((option) => (
                      <li key={option.exerciseId}>
                        <button
                          className="button secondary"
                          data-seta="nenhuma"
                          aria-pressed={option.exerciseId === movement.exerciseId}
                          onClick={() => substitute(option)}
                        >
                          {option.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <ol className="log-sets" aria-label={"Séries de " + movement.name}>
                {sets.map((set, index) => (
                  <li key={index} data-feita={Boolean(set)} data-vez={index === doneSets.length}>
                    <span className="set-label">Série {index + 1}</span>
                    {set ? (
                      <span>
                        {set.reps} {unit}
                        {set.load != null && <> · {formatNumber(set.load, 2)} kg</>}
                        <Icon name="check" size={14} />
                      </span>
                    ) : (
                      <span className="set-pending">Por anotar</span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* A Regra do 12 fica no exercício terminado, mesmo depois que o próximo entra sozinho: a
          pergunta é sobre as séries que acabaram de sair, e some junto com elas se forem desfeitas. */}
      {remaining <= 0 && hasRule12(exercise) && (
        <Rule12
          exercise={exercise}
          doneSets={doneSets}
          isMarked={logged?.technique === true}
          onTechnique={setTechnique}
        />
      )}
    </li>
  );
}

import { getLocalDate } from "../../domain/calendar.js";
import { pluralize } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Rule12Practice } from "./Rule12Practice.jsx";
import { ExerciseEntry } from "./ExerciseEntry.jsx";
import { ContentState } from "../../components/ui/ModuleText.jsx";
import { LogHeader } from "../../components/ui/LogHeader.jsx";
import { DotField } from "../../components/ui/DotField.jsx";
import { useWorkoutSheet } from "./useWorkoutSheet.js";
import { RemoveRecord } from "./Closing.jsx";
import { Footer } from "../../components/ui/Footer.jsx";
import { LockedButton } from "../../demo/LockedButton.tsx";

/** @typedef {import("../../domain/records.js").UserData} UserData */
/** @typedef {import("../../domain/records.js").WorkoutRecord} WorkoutRecord */
/** @typedef {import("../../domain/records.js").UserRecord & {revision: number}} StoredRecord */
/** @typedef {import("../../domain/workout.js").WorkoutPlan} WorkoutPlan */
/** @typedef {import("../../domain/workout.js").WorkoutLetter} WorkoutLetter */

/** Só o Treino A e a Fase 1 são liberados; o resto aparece com cadeado. */
const LOCKED_SHEETS = ["B", "C", "D"];
const LOCKED_PHASES = ["2 · Construir", "3 · Consolidar"];
/**
 * A regra da fase em frases curtas, uma por linha: texto corrido de seis linhas não se lê no celular.
 * @param {string} text
 */
const upperFirst = (text) => text[0].toUpperCase() + text.slice(1);
/** @param {string} text */
const sentences = (text) => text.split(/(?<=\.)\s+/).filter(Boolean);

/**
 * Anotar o treino: a ficha da vez abre pronta e cada série é um toque. Tela de
 * rota, e não diálogo, porque um treino dura mais de uma hora: o voltar do
 * aparelho funciona, e o rascunho sobrevive a fechar o app no meio.
 *
 * Nada aqui decide pelo leitor. A carga que aparece é a da última vez, a
 * sugestão da Regra do 12 só nasce depois que ele confirma a técnica, e o
 * registro salvo é a fotografia do que ele confirmou, nunca o plano relido.
 * @param {object} props
 * @param {UserData} props.userData - Documento do leitor.
 * @param {string} [props.recordId] - Id do treino a abrir; sem ele, o rascunho do dia.
 * @param {string} [props.day] - Dia do treino quando não há id; o padrão é hoje.
 * @returns {import("react").JSX.Element} A tela de anotar o treino.
 */
export function WorkoutLogScreen({ userData, recordId, day = getLocalDate() }) {
  const {
    loadState,
    plan,
    sheet,
    record,
    letter,
    phase,
    error,
    rest,
    substituting,
    openIndex,
    logged,
    doneSetsOf,
    movementOf,
    proposal,
    choose,
    finish,
    actionsOf,
  } = useWorkoutSheet({ userData, recordId, day });

  if (!sheet)
    return (
      <section className="panel">
        <p className="overtitle">ANOTAR</p>
        <h1 tabIndex={-1}>Seu treino de hoje.</h1>
        <ContentState loadState={loadState} />
      </section>
    );

  const isFixed = Boolean(record?.exercises.length);
  const doneCount = sheet.exercises.reduce(
    (count, exercise) => count + doneSetsOf(exercise).length,
    0,
  );
  const plannedCount = sheet.exercises.reduce((count, exercise) => count + exercise.planned, 0);
  const isDone = record?.state === "finished";

  return (
    <>
      <section className="log record-internal workout-internal">
        <DotField variant="estelar" />
        {/* Depois da 1ª série a ficha e a fase ficam fixas: a escolha e a explicação recolhem, e a fase sobe para o sobretítulo. */}
        <LogHeader
          type={"ficha de treino" + (isFixed ? " · fase " + phase : "")}
          title={"Treino " + sheet.workout}
          isWorkout
          date={record?.date || day}
          progress={
            isDone
              ? "Ficha concluída"
              : doneCount
                ? doneCount + " de " + plannedCount + " séries"
                : plannedCount + " séries na ficha"
          }
          description={
            /** @type {string|undefined} */ (
              isFixed
                ? null
                : "Um exercício de cada vez. Ajuste os valores e marque cada série quando terminar."
            )
          }
        >
          {!isFixed && (
            // A ficha só existe com o plano carregado (`sheet = plan && ...`), e esta escolha só aparece com ela.
            <Choice
              plan={/** @type {WorkoutPlan} */ (plan)}
              letter={letter}
              phase={phase}
              onChoose={choose}
            />
          )}
        </LogHeader>

        <div className="note-envelope workout-content">
          <div className="workout-prep">
            <details className="workout-guidance">
              <summary>
                <span className="workout-guidance-heading">
                  Como treinar nesta fase
                  <small>
                    Fase {phase} · {sheet.phase.name}
                  </small>
                </span>
                <Icon name="descer" size={20} />
              </summary>
              <ul>
                {sentences(sheet.phase.rule).map((sentence) => {
                  const goal = /^Objetivo:\s*/.exec(sentence);
                  return (
                    <li key={sentence} data-objetivo={Boolean(goal)}>
                      {goal ? (
                        <>
                          <strong>Objetivo</strong>
                          {" " + upperFirst(sentence.slice(goal[0].length))}
                        </>
                      ) : (
                        sentence
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
            <div className="workout-progress">
              <p role="status">
                {isDone
                  ? "Ficha concluída"
                  : doneCount
                    ? pluralize(doneCount, "série anotada", "séries anotadas") +
                      " de " +
                      plannedCount
                    : sheet.exercises.length + " exercícios na sua ficha"}
              </p>
              <progress
                value={Math.min(doneCount, plannedCount)}
                max={plannedCount}
                aria-label="Séries anotadas"
              />
            </div>
          </div>
          <p className="workout-condition copy-secondary">Cargas de exemplo: ajuste à sua força</p>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <ol className="log-list">
            {sheet.exercises.map((exercise, index) => (
              <ExerciseEntry
                key={exercise.exerciseId}
                exercise={exercise}
                order={index + 1}
                movement={movementOf(exercise)}
                doneSets={doneSetsOf(exercise)}
                logged={logged(exercise)}
                proposal={proposal(exercise)}
                isOpen={index === openIndex}
                restStartedAt={
                  rest?.exerciseId === exercise.exerciseId
                    ? /** @type {{startedAt: number}} */ (rest).startedAt
                    : null
                }
                isSubstituting={substituting === exercise.exerciseId}
                actions={actionsOf(exercise, index)}
              />
            ))}
          </ol>

          {isDone ? (
            // `isDone` só é verdadeiro com o treino gravado (`record?.state`).
            <FinishedWorkout userData={userData} record={/** @type {WorkoutRecord} */ (record)} />
          ) : (
            doneCount > 0 && (
              <button className="button secondary log-close" onClick={finish}>
                Encerrar treino aqui
              </button>
            )
          )}
          {record && (
            <RemoveRecord
              record={/** @type {StoredRecord} */ (record)}
              requestLabel="Remover este treino"
              keepLabel="Manter treino"
            />
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}

/**
 * Na demo só o Treino A na Fase 1 abre; os outros treinos e fases aparecem com cadeado. Depois da primeira
 * série a ficha fica fixa, e esta escolha some da tela.
 * @param {object} props
 * @param {WorkoutPlan} props.plan - Plano do protocolo, com as fases.
 * @param {WorkoutLetter} props.letter - Letra da ficha em uso.
 * @param {number} props.phase - Fase em uso.
 * @param {(change: {workout?: WorkoutLetter, phase?: number}) => void} props.onChoose - Troca a ficha (`{ workout }`) ou a fase (`{ phase }`).
 * @returns {import("react").JSX.Element} Os dois grupos de escolha: a ficha e a fase.
 */
function Choice({ plan, letter, phase, onChoose }) {
  return (
    <div className="log-choice">
      <p className="workout-choice-label">Ficha de treino</p>
      <div className="tabs-data" role="group" aria-label="Qual treino">
        <button aria-pressed={letter === "A"} onClick={() => onChoose({ workout: "A" })}>
          Treino A
        </button>
        {LOCKED_SHEETS.map((id) => (
          <LockedButton key={id} feature="week_2" className="choice-locked">
            Treino {id}
          </LockedButton>
        ))}
      </div>
      <p className="workout-choice-label">Fase do programa</p>
      <div className="tabs-data" role="group" aria-label="Qual fase">
        {plan.phases.map((item) => (
          <button
            key={item.id}
            aria-pressed={item.id === phase}
            onClick={() => onChoose({ phase: item.id })}
          >
            {item.id} · {item.name}
          </button>
        ))}
        {LOCKED_PHASES.map((name) => (
          <LockedButton key={name} feature="week_2" className="choice-locked">
            {name}
          </LockedButton>
        ))}
      </div>
    </div>
  );
}

/**
 * O fim do treino: a confirmação de que está guardado, e a pergunta da Regra do 12 sobre ele.
 * @param {object} props
 * @param {UserData} props.userData - Documento do leitor.
 * @param {WorkoutRecord} props.record - Treino concluído.
 * @returns {import("react").JSX.Element} O aviso de treino anotado e a pergunta da Regra do 12.
 */
function FinishedWorkout({ userData, record }) {
  return (
    <>
      <section className="panel log-end">
        <p className="overtitle">TREINO ANOTADO</p>
        <h2>Está tudo guardado.</h2>
        <p className="copy-secondary">Você pode voltar aqui e corrigir qualquer série.</p>
        <a className="button primary" href="#/hoje">
          Voltar para hoje
          <Icon name="seta" />
        </a>
      </section>
      <Rule12Practice userData={userData} recordId={record.id} />
    </>
  );
}

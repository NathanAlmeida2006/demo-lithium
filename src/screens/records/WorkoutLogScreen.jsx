import { useState } from "react";
import { getLocalDate } from "../../domain/calendar.js";
import { pluralize } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Rule12Practice } from "./Rule12Practice.jsx";
import { ExerciseEntry } from "./ExerciseEntry.jsx";
import { WorkoutGuidance } from "./WorkoutGuidance.jsx";
import { ContentState } from "../../components/ui/ModuleText.jsx";
import { LogHeader } from "../../components/ui/LogHeader.jsx";
import { PILLAR_MODELS } from "../../content/catalog.js";
import { useWorkoutSheet } from "./useWorkoutSheet.js";
import { MissingRecord, RemoveRecord } from "./Closing.jsx";
import { isEditTarget } from "../../domain/records.js";

/** @typedef {import("../../domain/records.js").UserData} UserData */
/** @typedef {import("../../domain/records.js").WorkoutRecord} WorkoutRecord */
/** @typedef {import("../../data/infra/repository.ts").StoredRecord} StoredRecord */
/**
 * Anotar o treino: a ficha da vez abre pronta e cada série é um toque. Tela de
 * rota, e não diálogo, porque um treino dura mais de uma hora: o voltar do
 * aparelho funciona e o rascunho continua disponível durante a visita.
 *
 * A carga que aparece é a da última vez, e o registro guarda os valores confirmados na ficha.
 * @param {object} props
 * @param {UserData} props.userData - Documento do leitor.
 * @param {string} [props.recordId] - Id do treino a abrir; sem ele, o rascunho do dia.
 * @param {string} [props.day] - Dia do treino quando não há id; o padrão é hoje.
 * @returns {import("react").JSX.Element} A tela de anotar o treino.
 */
export function WorkoutLogScreen({ userData, recordId, day = getLocalDate() }) {
  // Decidido ao abrir: o treino desfeito nesta tela não troca a ficha pelo aviso antes de sair da rota.
  const [isTarget] = useState(() => isEditTarget(userData.records, "treino", recordId));
  if (!isTarget) return <MissingRecord />;
  return <WorkoutLog userData={userData} recordId={recordId} day={day} />;
}

/**
 * A ficha do treino, já com o alvo conferido.
 * @param {object} props
 * @param {UserData} props.userData - Documento do leitor.
 * @param {string} [props.recordId] - Id do treino a abrir.
 * @param {string} props.day - Dia do treino quando não há id.
 * @returns {import("react").JSX.Element} A tela de anotar o treino.
 */
function WorkoutLog({ userData, recordId, day }) {
  const {
    loadState,
    sheet,
    record,
    error,
    rest,
    substituting,
    openIndex,
    logged,
    doneSetsOf,
    movementOf,
    proposal,
    finish,
    actionsOf,
  } = useWorkoutSheet({ userData, recordId, day });

  if (!sheet) return <WorkoutLoading loadState={loadState} record={record} day={day} />;

  const doneCount = sheet.exercises.reduce(
    (count, exercise) => count + doneSetsOf(exercise).length,
    0,
  );
  const plannedCount = sheet.exercises.reduce((count, exercise) => count + exercise.planned, 0);
  const isDone = record?.state === "finished";

  return (
    <section className="log-screen workout-internal">
      <LogHeader
        type="ficha de treino"
        titleLines={["Treino " + sheet.workout]}
        isWorkout
        date={record?.date || day}
        progress={
          isDone
            ? "Ficha concluída"
            : doneCount
              ? doneCount + " de " + plannedCount + " séries"
              : plannedCount + " séries na ficha"
        }
        model={PILLAR_MODELS.hipertrofia}
      />

      <div className="record-overview">
        <div className="workout-prep">
          <WorkoutGuidance phase={sheet.phase} />
          <div className="workout-progress">
            <p role="status">
              {isDone
                ? "Ficha concluída"
                : doneCount
                  ? pluralize(doneCount, "série anotada", "séries anotadas") + " de " + plannedCount
                  : sheet.exercises.length + " exercícios na sua ficha"}
            </p>
            <progress
              value={Math.min(doneCount, plannedCount)}
              max={plannedCount}
              aria-label="Séries anotadas"
            />
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <section aria-labelledby="workout-sheet-title">
          <header className="today-section-heading">
            <h2 id="workout-sheet-title">Exercícios</h2>
          </header>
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
        </section>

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
  );
}

/**
 * A ficha enquanto o plano do protocolo não chegou: a capa já abre, e o conteúdo espera.
 * @param {object} props
 * @param {ReturnType<typeof useWorkoutSheet>["loadState"]} props.loadState - Situação do conteúdo do protocolo.
 * @param {WorkoutRecord|undefined} props.record - Treino da rota, quando ela traz um.
 * @param {string} props.day - Dia do treino quando não há registro.
 * @returns {import("react").JSX.Element} A capa e o aviso de carregamento.
 */
function WorkoutLoading({ loadState, record, day }) {
  return (
    <section className="log-screen workout-internal">
      <LogHeader
        type="ficha de treino"
        titleLines={["Treino"]}
        isWorkout
        date={record?.date || day}
        model={PILLAR_MODELS.hipertrofia}
      />
      <div className="record-overview">
        <ContentState loadState={loadState} />
      </div>
    </section>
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
        <h2>Treino registrado nesta visita.</h2>
        <p className="copy-secondary workout-correction">
          Você pode corrigir as séries até recarregar a demo.
        </p>
        <a className="button primary" href="#/hoje">
          Voltar para hoje
          <Icon name="seta" />
        </a>
      </section>
      <Rule12Practice userData={userData} recordId={record.id} />
    </>
  );
}

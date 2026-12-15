import { parseDecimal } from "../../domain/numbers.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { REMOVE, updateRecord } from "../../data/infra/repository.ts";
import { useDraft } from "../../components/ui/useDraft.js";
import { useContent } from "../../components/ui/useContent.js";
import { getLoggedSets } from "../../domain/indicators.js";
import { getLocalTimeZone } from "../../domain/calendar.js";
import { findSeriesProblem, WORKOUT_SET_LIMIT_ERROR } from "../../domain/records.js";
import {
  DEMO_PHASE,
  DEMO_WORKOUT,
  PROTOCOL,
  getLoggedExercise,
  logSet,
  undoLastSet,
  finishWorkout,
  getCurrentExerciseIndex,
  getWorkoutSheet,
  getProposedSet,
  swapMovement,
  getSetUnit,
} from "../../domain/workout.js";
import { buildLink } from "../../components/ui/format.js";
import { trackFirstInteraction } from "../../lib/tracking.ts";
import { scrollToTarget } from "../../sensory/scroll.js";

/** @typedef {import("../../domain/workout.js").SheetExercise} SheetExercise */
/** @typedef {import("../../domain/workout.js").Movement} Movement */
/** @typedef {import("../../domain/workout.js").WorkoutPlan} WorkoutPlan */
/** @typedef {import("../../domain/records.js").WorkoutRecord} WorkoutRecord */
/** @typedef {import("../../domain/records.js").UserData} UserData */
/** @typedef {import("../../domain/records.js").LoggedSet} LoggedSet */
/** @typedef {import("../../domain/workout.js").WorkoutSheet} WorkoutSheet */
/** @typedef {import("../../data/infra/repository.ts").StoredRecord} StoredRecord */

/**
 * Estado e orquestração da ficha do treino. A tela só compõe o JSX a partir do que este hook devolve.
 * Chaves devolvidas: `loadState` (conteúdo do protocolo), `sheet` (ficha), `record` (treino gravado),
 * `error` (mensagem da ficha), `rest` (descanso em curso), `substituting` (exercício com a troca aberta),
 * `openIndex` (exercício aberto, -1 se nenhum), e as funções `logged`, `doneSetsOf`, `movementOf`, `proposal`, `finish` e `actionsOf`.
 * @param {object} params
 * @param {UserData} params.userData - Documento do leitor.
 * @param {string} [params.recordId] - Id do treino a abrir; sem ele, o rascunho do dia.
 * @param {string} params.day - Dia do treino (AAAA-MM-DD).
 */
export function useWorkoutSheet({ userData, recordId, day }) {
  const loadState = useContent(PROTOCOL);
  // `content` chega como `object|null` de useContent; o protocolo de treino traz `plan` (WorkoutPlan).
  const plan = /** @type {{plan?: WorkoutPlan}|null} */ (loadState.content)?.plan;
  const [values, setValues] = useState(/** @type {Record<string, LoggedSet|undefined>} */ ({}));
  const [swaps, setSwaps] = useState(/** @type {Record<string, Movement|undefined>} */ ({}));
  const [substituting, setSubstituting] = useState(/** @type {string|null} */ (null));
  const [expanded, setExpanded] = useState(/** @type {number|null} */ (null));
  const [rest, setRest] = useState(
    /** @type {{exerciseId: string, startedAt: number}|null} */ (null),
  );
  const [error, setError] = useState("");
  const [seriesError, setSeriesError] = useState(
    /** @type {{exerciseId: string, message: string}|null} */ (null),
  );
  const [newId] = useState(() => crypto.randomUUID());
  const [workedId, setWorkedId] = useState(/** @type {string|null} */ (null));

  // Ao abrir, o rascunho do dia. Depois do primeiro toque, o registro desta sessão de tela:
  // concluir o treino não pode fazer a ficha voltar ao começo na cara de quem acabou de anotar.
  const targetId = recordId || workedId;
  // useDraft (components/ui) devolve `object`; o que a tela grava aqui é sempre um treino.
  const { record, getDraft, forget } =
    /** @type {{record: WorkoutRecord|undefined, getDraft: () => WorkoutRecord, forget: () => void}} */ (
      useDraft(
        () =>
          targetId
            ? userData.records.find((entry) => entry.id === targetId)
            : userData.records.find(
                (entry) => entry.type === "treino" && entry.state === "draft" && entry.date === day,
              ),
        () => ({
          id: newId,
          type: "treino",
          date: day,
          note: "",
          state: "draft",
          timeZone: getLocalTimeZone(),
          workout: DEMO_WORKOUT,
          planRef: { protocol: PROTOCOL, phase: DEMO_PHASE },
          exercises: [],
        }),
      )
    );
  // A carga da última vez é a das outras realizações: o treino aberto não sugere a si mesmo.
  const history = useMemo(
    () => userData.records.filter((entry) => entry.id !== record?.id),
    [userData.records, record?.id],
  );
  const sheet = useMemo(() => getWorkoutSheet(plan, history), [plan, history]);
  // Um exercício aberto por vez: o que o leitor tocou, ou o da vez. -1 é todos fechados.
  const openIndex = sheet ? (expanded ?? getCurrentExerciseIndex(sheet, record)) : -1;

  // O desfazer em curso, pela renderização que o pediu: o segundo toque antes de a tela renovar não tira outra série
  // nem, se a primeira era a única, esbarra no registro que já saiu.
  const undoing = useRef(/** @type {WorkoutRecord|undefined|null} */ (null));
  // A confirmação em curso: o segundo toque antes de a gravação voltar não grava a mesma série outra vez.
  const confirming = useRef(false);
  useEffect(() => {
    const target = document.querySelector(".log-list")?.children[openIndex];
    if (target) return scrollToTarget(target);
  }, [openIndex]);

  /** @param {SheetExercise} exercise */
  const logged = (exercise) => getLoggedExercise(record, exercise);
  /** @param {SheetExercise} exercise */
  const doneSetsOf = (exercise) => getLoggedSets(logged(exercise) || {});

  /** @param {(entry: WorkoutRecord & {revision: number}) => typeof REMOVE|void} recipe */
  const writeRecord = (recipe) => {
    setError("");
    if (recordId && !record) {
      setError("Isto foi removido em outra aba.");
      return Promise.resolve(null);
    }
    const current = getDraft();
    setWorkedId(current.id);
    return updateRecord(
      current,
      /** @type {(record: StoredRecord) => typeof REMOVE|void} */ (recipe),
    ).catch((reason) => {
      if (reason.message !== WORKOUT_SET_LIMIT_ERROR) setError(reason.message);
    });
  };

  /**
   * O movimento que ocupa este lugar da ficha agora: o titular, ou o substituto escolhido. Entrada com `originId`
   * foi gravada por `logSet` com o id do movimento, então o `exerciseId` dela existe.
   * @param {SheetExercise} exercise
   * @returns {Movement}
   */
  function movementOf(exercise) {
    const entry = logged(exercise);
    if (entry?.originId)
      return {
        guide: exercise.guide,
        ...exercise.substitutes.find((option) => option.exerciseId === entry.exerciseId),
        exerciseId: /** @type {string} */ (entry.exerciseId),
        name: entry.name,
      };
    return swaps[exercise.exerciseId] || exercise;
  }

  /** O que o próximo toque vai gravar: o que o leitor ajustou, a última série feita, ou o que a ficha propõe. */
  /** @param {SheetExercise} exercise */
  const proposal = (exercise) =>
    values[exercise.exerciseId] ||
    getProposedSet(exercise, movementOf(exercise), doneSetsOf(exercise), history);

  // O ajuste parte do que o toque anterior deixou em `current`, e não do que esta renderização viu.
  /**
   * @param {SheetExercise} exercise
   * @param {"load"|"reps"} field
   * @param {number} delta
   * @param {number} minimum
   */
  const adjustValue = (exercise, field, delta, minimum) =>
    setValues((current) => {
      const currentValue = current[exercise.exerciseId] || proposal(exercise);
      const value = Math.round(((currentValue[field] ?? 0) + delta) * 100) / 100;
      return {
        ...current,
        [exercise.exerciseId]: { ...currentValue, [field]: Math.max(minimum, value) },
      };
    });
  /**
   * @param {SheetExercise} exercise
   * @param {"load"|"reps"} field
   * @param {string} text
   */
  const typeValue = (exercise, field, text) =>
    setValues((current) => {
      const number = parseDecimal(text, null);
      return {
        ...current,
        [exercise.exerciseId]: {
          ...(current[exercise.exerciseId] || proposal(exercise)),
          [field]: Number.isFinite(number) ? number : null,
        },
      };
    });

  /**
   * @param {SheetExercise} exercise
   */
  function confirmSet(exercise) {
    if (confirming.current) return;
    const movement = movementOf(exercise);
    const { load, reps } = proposal(exercise);
    // Conferida antes do carimbo: número fora da régua não conta descanso e não fecha o exercício.
    const problem = findSeriesProblem(
      { load, reps },
      getSetUnit(exercise),
      doneSetsOf(exercise).length,
    );
    if (problem) {
      if (problem !== WORKOUT_SET_LIMIT_ERROR) {
        setSeriesError({ exerciseId: exercise.exerciseId, message: problem });
      }
      return;
    }
    setSeriesError(null);
    const set = load == null ? { reps } : { load, reps };
    const closed = doneSetsOf(exercise).length + 1 === exercise.planned;
    confirming.current = true;
    writeRecord((entry) =>
      logSet(entry, {
        // A ficha existe aqui: o exercício confirmado veio dela pela tela.
        ficha: /** @type {WorkoutSheet} */ (sheet),
        exercicio: exercise,
        movement,
        serie: set,
      }),
    )
      .then((saved) => {
        if (!saved) return;
        trackFirstInteraction();
        setSubstituting(null);
        setRest({ exerciseId: exercise.exerciseId, startedAt: Date.now() });
        if (closed) setExpanded(null);
      })
      .finally(() => {
        confirming.current = false;
      });
  }

  /** @param {SheetExercise} exercise */
  function undoSet(exercise) {
    if (!logged(exercise) || undoing.current === record) return;
    undoing.current = record;
    setRest(null);
    setValues((current) => ({ ...current, [exercise.exerciseId]: undefined }));
    // Decide sobre o registro gravado, e não sobre o desta renderização: a série confirmada um instante antes
    // ainda pode estar na fila, e a revisão lida aqui daria um falso "mudou em outra aba".
    let removed = false;
    return writeRecord((entry) => {
      removed = undoLastSet(entry, exercise);
      if (removed) return REMOVE;
    }).then((saved) => {
      if (!saved) undoing.current = null;
      if (!saved || !removed) return;
      // Aberto pelo id, o treino que saiu não volta por esta rota: a tela reabre no dia dele, pronta para anotar de novo.
      if (recordId) {
        // `logged(exercise)` só acha série se o registro existe: `record` está definido aqui.
        window.location.replace(
          buildLink("anotar", "treino", /** @type {WorkoutRecord} */ (record).date),
        );
        return;
      }
      forget();
      setWorkedId(null);
    });
  }

  const finish = () => writeRecord(finishWorkout);

  /**
   * @param {SheetExercise} exercise
   * @param {Movement} movement
   */
  function substitute(exercise, movement) {
    setSeriesError(null);
    setSwaps((current) => ({
      ...current,
      [exercise.exerciseId]: movement.exerciseId === exercise.exerciseId ? undefined : movement,
    }));
    setValues((current) => ({ ...current, [exercise.exerciseId]: undefined }));
    setSubstituting(null);
    if (logged(exercise)) writeRecord((entry) => swapMovement(entry, exercise, movement));
  }

  /** As ações de um exercício da ficha, na forma que `ExerciseEntry` recebe. */
  /**
   * @param {SheetExercise} exercise
   * @param {number} index
   */
  const actionsOf = (exercise, index) => ({
    seriesError: seriesError?.exerciseId === exercise.exerciseId ? seriesError.message : "",
    open: () => {
      setSeriesError(null);
      setExpanded(index === openIndex ? -1 : index);
    },
    /**
     * @param {"load"|"reps"} field
     * @param {number} delta
     * @param {number} minimum
     */
    adjust: (field, delta, minimum) => {
      trackFirstInteraction();
      setSeriesError(null);
      adjustValue(exercise, field, delta, minimum);
    },
    /**
     * @param {"load"|"reps"} field
     * @param {string} text
     */
    input: (field, text) => {
      trackFirstInteraction();
      setSeriesError(null);
      typeValue(exercise, field, text);
    },
    confirm: () => confirmSet(exercise),
    undo: () => undoSet(exercise),
    /** @param {Movement} movement */
    substitute: (movement) => substitute(exercise, movement),
    toggleSubstitution: () =>
      setSubstituting(substituting === exercise.exerciseId ? null : exercise.exerciseId),
  });

  return {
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
  };
}

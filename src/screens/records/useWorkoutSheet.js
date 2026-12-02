import { parseDecimal } from "../../domain/numbers.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { REMOVE, updateRecord } from "../../data/infra/repository.ts";
import { useDraft } from "../../components/ui/useDraft.js";
import { useContent } from "../../components/ui/useContent.js";
import { getLoggedSets } from "../../domain/indicators.js";
import { getLocalTimeZone } from "../../domain/calendar.js";
import { findSeriesProblem } from "../../domain/records.js";
import {
  PROTOCOL,
  getLoggedExercise,
  logSet,
  undoLastSet,
  finishWorkout,
  getCurrentExerciseIndex,
  getCurrentPhase,
  getWorkoutSheet,
  markTechnique,
  getProposedSet,
  getNextWorkout,
  swapMovement,
  getSetUnit,
  hasRule12,
} from "../../domain/workout.js";
import { buildLink } from "../../components/ui/format.js";
import { scrollToTarget } from "../../sensory/scroll.js";
import { trackFirstInteraction } from "../../lib/tracking.ts";

/** @typedef {import("../../domain/workout.js").SheetExercise} SheetExercise */
/** @typedef {import("../../domain/workout.js").Movement} Movement */
/** @typedef {import("../../domain/workout.js").WorkoutPlan} WorkoutPlan */
/** @typedef {import("../../domain/workout.js").WorkoutLetter} WorkoutLetter */
/** @typedef {import("../../domain/records.js").WorkoutRecord} WorkoutRecord */
/** @typedef {import("../../domain/records.js").UserRecord} UserRecord */
/** @typedef {import("../../domain/records.js").UserData} UserData */
/** @typedef {import("../../domain/records.js").LoggedSet} LoggedSet */
/** @typedef {import("../../domain/workout.js").WorkoutSheet} WorkoutSheet */
/** @typedef {import("../../domain/records.js").UserRecord & {revision: number}} StoredRecord */

/**
 * Estado e orquestração da ficha do treino. A tela só compõe o JSX a partir do que este hook devolve.
 * Chaves devolvidas: `loadState` (conteúdo do protocolo), `plan`, `sheet` (ficha da vez), `record` (treino gravado),
 * `letter`, `phase`, `error` (mensagem da ficha), `rest` (descanso em curso), `substituting` (exercício com a troca aberta),
 * `openIndex` (exercício aberto, -1 se nenhum), e as funções `logged`, `doneSetsOf`, `movementOf`, `proposal`, `choose`, `finish` e `actionsOf`.
 * @param {object} params
 * @param {UserData} params.userData - Documento do leitor.
 * @param {string} [params.recordId] - Id do treino a abrir; sem ele, o rascunho do dia.
 * @param {string} params.day - Dia do treino (AAAA-MM-DD).
 */
export function useWorkoutSheet({ userData, recordId, day }) {
  const loadState = useContent(PROTOCOL);
  // `content` chega como `object|null` de useContent; o protocolo de treino traz `plan` (WorkoutPlan).
  const plan = /** @type {{plan?: WorkoutPlan}|null} */ (loadState.content)?.plan;
  const [choice, setChoice] = useState(
    /** @type {{workout?: WorkoutLetter, phase?: number}|null} */ (null),
  );
  const [values, setValues] = useState(/** @type {Record<string, LoggedSet|undefined>} */ ({}));
  const [swaps, setSwaps] = useState(/** @type {Record<string, Movement|undefined>} */ ({}));
  const [substituting, setSubstituting] = useState(/** @type {string|null} */ (null));
  const [expanded, setExpanded] = useState(/** @type {number|null} */ (null));
  const [rest, setRest] = useState(
    /** @type {{exerciseId: string, startedAt: number}|null} */ (null),
  );
  const [error, setError] = useState("");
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
          workout: letter,
          planRef: { protocol: PROTOCOL, phase },
          exercises: [],
        }),
      )
    );
  // A carga da última vez é a das outras realizações: o treino aberto não sugere a si mesmo.
  const history = useMemo(
    () => userData.records.filter((entry) => entry.id !== record?.id),
    [userData.records, record?.id],
  );
  const letter = choice?.workout ?? record?.workout ?? getNextWorkout();
  // `today` é opcional em workout.js (padrão: hoje), mas a JSDoc o declara obrigatório: cast local até a correção no domínio.
  const phase =
    choice?.phase ??
    record?.planRef?.phase ??
    /** @type {(records: UserRecord[], plan: WorkoutPlan|undefined) => number} */ (getCurrentPhase)(
      userData.records,
      plan,
    );
  // Tecla e toque de ajuste não mudam a ficha: ela só se refaz quando o histórico, a letra ou a fase mudam.
  const sheet = useMemo(
    () => plan && getWorkoutSheet(plan, history, letter, phase),
    [plan, history, letter, phase],
  );
  // Um exercício aberto por vez: o que o leitor tocou, ou o da vez. -1 é todos fechados.
  const openIndex = sheet ? (expanded ?? getCurrentExerciseIndex(sheet, record)) : -1;

  // O exercício aberto vem à tela sozinho, ao abrir o treino e a cada troca. Quem acabou de fechar um exercício de
  // repetições para antes na pergunta da Regra do 12 dele (`rule12Index` guarda qual), com o seguinte logo
  // abaixo. No quadro seguinte: a troca de rota leva a tela ao topo depois dos efeitos daqui (`App`).
  const rule12Index = useRef(-1);
  // O desfazer em curso, pela renderização que o pediu: o segundo toque antes de a tela renovar não tira outra série
  // nem, se a primeira era a única, esbarra no registro que já saiu.
  const undoing = useRef(/** @type {WorkoutRecord|undefined|null} */ (null));
  // A confirmação em curso: o segundo toque antes de a gravação voltar não grava a mesma série outra vez.
  const confirming = useRef(false);
  const firstSetAnchor = useRef(
    /** @type {{button: HTMLButtonElement, top: number, scrollY: number}|null} */ (null),
  );
  const hasSets = Boolean(record?.exercises.length);
  useLayoutEffect(() => {
    if (!hasSets) return;
    const anchor = firstSetAnchor.current;
    firstSetAnchor.current = null;
    if (
      !anchor?.button.isConnected ||
      !anchor.button.closest('[data-aberto="true"]') ||
      Math.abs(window.scrollY - anchor.scrollY) > 2
    )
      return;

    // A primeira série recolhe os seletores acima da ficha. Compensa antes de pintar o quadro.
    const currentTop = anchor.button.getBoundingClientRect().top;
    const offset = currentTop - anchor.top;
    if (Math.abs(offset) > 1) window.scrollBy({ top: offset, behavior: "instant" });
  }, [hasSets]);
  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      const exercises = document.querySelectorAll(".log-list > .log-exercise");
      const target =
        exercises[rule12Index.current]?.querySelector(".log-rule12") || exercises[openIndex];
      rule12Index.current = -1;
      if (!target) return;

      // Mede o alvo quando os cartões terminam de mudar de altura.
      const transitions = Array.from(
        document.querySelectorAll(".log-exercise-panel, .log-exercise-overview"),
      )
        .flatMap((panel) => panel.getAnimations?.() ?? [])
        .filter(
          (animation) =>
            "transitionProperty" in animation &&
            animation.transitionProperty === "grid-template-rows",
        );
      if (!transitions.length) {
        scrollToTarget(target);
        return;
      }
      void Promise.allSettled(transitions.map((animation) => animation.finished)).then(() => {
        if (!cancelled && target.isConnected) scrollToTarget(target);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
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
    ).catch((reason) => setError(reason.message));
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
   * @param {HTMLButtonElement} button
   */
  function confirmSet(exercise, button) {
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
      setError(problem);
      return;
    }
    const set = load == null ? { reps } : { load, reps };
    const closed = doneSetsOf(exercise).length + 1 === exercise.planned;
    if (!hasSets && !closed) {
      firstSetAnchor.current = {
        button,
        top: button.getBoundingClientRect().top,
        scrollY: window.scrollY,
      };
    }
    confirming.current = true;
    writeRecord((entry) =>
      logSet(entry, {
        // A ficha existe aqui: o exercício confirmado veio dela pela tela.
        ficha: /** @type {WorkoutSheet} */ (sheet),
        exercicio: exercise,
        movement,
        serie: set,
        letra: letter,
        phase,
      }),
    )
      .then((saved) => {
        // Fechou o exercício: gravada a série, o da vez assume, e a rolagem passa antes pela Regra do 12, que só
        // existe depois da gravação. Com série ainda por fazer, o exercício que o leitor abriu (o aparelho da vez
        // estava ocupado, por exemplo) continua aberto.
        if (!saved) {
          firstSetAnchor.current = null;
          return;
        }
        trackFirstInteraction();
        setSubstituting(null);
        setRest({ exerciseId: exercise.exerciseId, startedAt: Date.now() });
        if (!closed) return;
        if (hasRule12(exercise))
          rule12Index.current = /** @type {WorkoutSheet} */ (sheet).exercises.indexOf(exercise);
        setExpanded(null);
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
    setSwaps((current) => ({
      ...current,
      [exercise.exerciseId]: movement.exerciseId === exercise.exerciseId ? undefined : movement,
    }));
    setValues((current) => ({ ...current, [exercise.exerciseId]: undefined }));
    setSubstituting(null);
    if (logged(exercise)) writeRecord((entry) => swapMovement(entry, exercise, movement));
  }

  /** @param {{workout?: WorkoutLetter, phase?: number}} change */
  function choose(change) {
    setChoice({ workout: letter, phase, ...change });
    setValues({});
    setSwaps({});
    setExpanded(null);
  }

  /** As ações de um exercício da ficha, na forma que `ExerciseEntry` recebe. */
  /**
   * @param {SheetExercise} exercise
   * @param {number} index
   */
  const actionsOf = (exercise, index) => ({
    open: () => setExpanded(index === openIndex ? -1 : index),
    /**
     * @param {"load"|"reps"} field
     * @param {number} delta
     * @param {number} minimum
     */
    adjust: (field, delta, minimum) => {
      trackFirstInteraction();
      adjustValue(exercise, field, delta, minimum);
    },
    /**
     * @param {"load"|"reps"} field
     * @param {string} text
     */
    input: (field, text) => {
      trackFirstInteraction();
      typeValue(exercise, field, text);
    },
    /** @param {HTMLButtonElement} button */
    confirm: (button) => confirmSet(exercise, button),
    undo: () => undoSet(exercise),
    /** @param {boolean} isMarked */
    setTechnique: (isMarked) => writeRecord((entry) => markTechnique(entry, exercise, isMarked)),
    /** @param {Movement} movement */
    substitute: (movement) => substitute(exercise, movement),
    toggleSubstitution: () =>
      setSubstituting(substituting === exercise.exerciseId ? null : exercise.exerciseId),
  });

  return {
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
  };
}

import { getExerciseKey, getLoggedSets } from "./indicators.js";

/**
 * @typedef {import("./records.js").UserData} UserData
 * @typedef {import("./records.js").UserRecord} UserRecord
 * @typedef {import("./records.js").LoggedExercise} LoggedExercise
 * @typedef {import("./workout.js").WorkoutPlan} WorkoutPlan
 * @typedef {import("./workout.js").PlanExercise} PlanExercise
 * @typedef {import("./workout.js").Movement} Movement
 */

/**
 * O que a Regra do 12 vê de um treino anotado: as séries do movimento, o topo da faixa e a decisão.
 * @typedef {object} Rule12Context
 * @property {string} recordId - Id do treino.
 * @property {string} name - Nome do movimento.
 * @property {number[]} reps - Repetições de cada série.
 * @property {number} top - Topo da faixa de repetições.
 * @property {number} load - Carga comum às séries.
 * @property {"raise"|"repeats"} decision - O que a regra manda fazer com o peso.
 */

/**
 * Todas as séries no topo da faixa sobem a carga; qualquer uma abaixo repete o peso.
 * @param {number[]} repetitions - Repetições de cada série.
 * @param {number} top - Topo da faixa de repetições.
 * @returns {"raise"|"repeats"} 'sobe' ou 'repete'.
 */
export const decideRule12 = (repetitions, top) =>
  repetitions.length && repetitions.every((n) => n >= top) ? "raise" : "repeats";

/**
 * Acertos seguidos da prática, com teto de três.
 * @param {{rule12Practice?: UserData["rule12Practice"]}} userData - Documento com as respostas da prática.
 * @returns {number} Acertos seguidos, de 0 a 3.
 */
export function countRule12Hits(userData) {
  let total = 0;
  for (const answer of userData.rule12Practice || [])
    total = answer.correct ? Math.min(3, total + 1) : 0;
  return total;
}

/**
 * Pelo id da ficha quando o registro o traz; pelo nome nos registros anteriores a ele.
 * @param {{exerciseId?: string, name: string}} annotated - Movimento anotado.
 * @param {{exerciseId?: string, name: string}} movement - Movimento da ficha.
 * @returns {boolean} true quando é o mesmo movimento.
 */
export const isSameMovement = (annotated, movement) =>
  annotated.exerciseId && movement.exerciseId
    ? annotated.exerciseId === movement.exerciseId
    : getExerciseKey(annotated.name) === getExerciseKey(movement.name);

/**
 * O titular e os substitutos oficiais dele: os movimentos que ocupam o mesmo lugar da ficha.
 * @param {PlanExercise} exercicio - Exercício da ficha do plano.
 * @returns {Movement[]} O titular e os substitutos prescritos.
 */
const getMovementOptions = (exercicio) => [
  exercicio,
  ...(exercicio.substitutes.status === "prescribed" ? exercicio.substitutes.options : []),
];

/**
 * Só exercícios reconhecidos na ficha, com outra ocorrência anterior e carga comparável.
 * @param {UserRecord|null|undefined} record - Registro de treino.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {WorkoutPlan|null|undefined} plan - Plano com as fichas.
 * @returns {Rule12Context|null} Contexto da regra, ou null quando não se aplica.
 */
export function getRule12Context(record, records, plan) {
  if (record?.type !== "treino" || !plan?.sheets) return null;
  const sheet = plan.sheets.find((sheet) => sheet.id === record.workout);
  for (const exercicio of sheet?.exercises || []) {
    if (exercicio.range.unit !== "reps") continue;
    for (const movement of getMovementOptions(exercicio)) {
      /**
       * @param {LoggedExercise} entry - Exercício anotado.
       * @returns {boolean} true quando é este movimento, anotado em repetições.
       */
      const isMatch = (entry) => isSameMovement(entry, movement) && entry.unit === "reps";
      const series = record.exercises.filter(isMatch).flatMap(getLoggedSets);
      const load = series[0]?.load;
      if (load == null || series.some((set) => set.load !== load)) continue;
      // `createdAt` ausente não compara: nenhum dos dois lados vem antes do outro.
      if (
        !records.some(
          (item) =>
            item.id !== record.id &&
            item.type === "treino" &&
            (item.date < record.date ||
              (item.date === record.date &&
                item.createdAt !== undefined &&
                record.createdAt !== undefined &&
                item.createdAt < record.createdAt)) &&
            item.exercises.some(isMatch),
        )
      )
        continue;
      const repetitions = series.map((set) => set.reps);
      if (repetitions.length < 2 || repetitions.length > 3) continue;
      const top = exercicio.range.max;
      return {
        recordId: record.id,
        name: movement.name,
        reps: repetitions,
        top,
        load,
        decision: decideRule12(repetitions, top),
      };
    }
  }
  return null;
}

/**
 * Uma primeira resposta por treino, em transação. Reabrir ou editar não cria acerto.
 * @param {UserData} userData - Documento a alterar, dentro da transação.
 * @param {string} recordId - Registro de treino respondido.
 * @param {boolean} isCorrect - Se a resposta foi correta.
 */
export function answerRule12(userData, recordId, isCorrect) {
  userData.rule12Practice ??= [];
  if (
    countRule12Hits(userData) >= 3 ||
    userData.rule12Practice.some((item) => item.recordId === recordId)
  )
    return;
  userData.rule12Practice.push({ recordId, correct: isCorrect });
}

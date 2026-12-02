/**
 * A ficha do treino da vez: qual letra vem agora, quantas séries a fase pede,
 * qual o alvo de cada exercício e com que carga ele abriu da última vez. Puro:
 * recebe o plano e os registros, devolve a ficha pronta para confirmar.
 *
 * O que o app decide sozinho é só sugestão de abertura. Letra e fase continuam
 * sendo escolha do leitor (RF-I10): aqui elas só chegam já escolhidas.
 */
import { getProgramWeeks, getLoggedSets, filterByType } from "./indicators.js";
import { isSameMovement } from "./rule12.js";
import { findSeriesProblem } from "./records.js";

/**
 * @typedef {import("./records.js").UserRecord} UserRecord
 * @typedef {import("./records.js").WorkoutRecord} WorkoutRecord
 * @typedef {import("./records.js").LoggedExercise} LoggedExercise
 * @typedef {import("./records.js").LoggedSet} LoggedSet
 */

/**
 * A letra de um treino da ficha.
 * @typedef {WorkoutRecord["workout"]} WorkoutLetter
 */

/**
 * Uma fase do programa e o que ela pede.
 * @typedef {object} PlanPhase
 * @property {number} id - Número da fase, de 1 a 3.
 * @property {string} name - Nome da fase.
 * @property {{begin: number, end: number}} weeks - Faixa de semanas do programa em que a fase vale.
 * @property {string} rule - Texto da regra da fase.
 * @property {{reps: string, seconds: string}} target - Onde da faixa cada tipo de exercício abre (`piso-da-faixa`, `topo-da-faixa` ou `faixa-completa`).
 */

/**
 * A faixa de repetições, segundos ou minutos de um exercício.
 * @typedef {{min: number, max: number, unit: "reps"|"seconds"|"minutes"}} PlanRange
 */

/**
 * Um movimento: o titular de um exercício da ficha ou um dos substitutos oficiais dele.
 * @typedef {{exerciseId: string, name: string, guide: string}} Movement
 */

/**
 * Um exercício como a ficha do plano o prescreve.
 * @typedef {object} PlanExercise
 * @property {number} order - Posição na ficha.
 * @property {string} exerciseId - Id do exercício.
 * @property {string} name - Nome do exercício.
 * @property {string} guide - Módulo do protocolo que ensina o movimento.
 * @property {Record<string, number>} setsPerPhase - Séries previstas, pelo número da fase.
 * @property {PlanRange} range - Faixa de repetições (ou segundos, ou minutos).
 * @property {{status: "prescribed", min: number, max: number, unit: string}|{status: "not-prescribed", reason: string}} rest - Descanso entre séries.
 * @property {{status: "prescribed", options: Movement[]}|{status: "not-prescribed", reason: string}} substitutes - Substitutos oficiais.
 * @property {{status: "no-swap"}|{status: "conditional", exerciseId: string, name: string, guide: string, requiresConfirmation: boolean, sessionWindow: number, completeSets: number, minApprovedSessions: number, criterion: string, emptyBarSessions: number, reassessAfterWeeks: number}} phase3Swap - Troca que o portão da fase 3 permite.
 */

/**
 * Uma ficha de treino (A, B, C ou o opcional D) do plano.
 * @typedef {object} PlanSheet
 * @property {WorkoutLetter} id - Letra da ficha.
 * @property {string} name - Nome da ficha.
 * @property {boolean} optional - true no treino que entra por escolha, nunca por rodízio.
 * @property {number} initialWeek - Semana do programa em que a ficha começa.
 * @property {number[]} phases - Fases em que a ficha vale.
 * @property {string} condition - Condição de uso da ficha.
 * @property {PlanExercise[]} exercises - Exercícios da ficha, na ordem.
 */

/**
 * O plano do treino, como `hipertrofia.json` o traz em `plano`: o que `workout.js` lê dele.
 * @typedef {object} WorkoutPlan
 * @property {number} schemaVersion - Versão do formato do plano.
 * @property {PlanPhase[]} phases - As três fases do programa.
 * @property {PlanSheet[]} sheets - As fichas de treino.
 */

/**
 * Um exercício da ficha pronta, com as séries que a fase pede, o alvo e a carga da última vez.
 * @typedef {object} SheetExercise
 * @property {string} exerciseId - Id do exercício.
 * @property {string} name - Nome do exercício.
 * @property {string} guide - Módulo do protocolo que ensina o movimento.
 * @property {"reps"|"s"} unit - Unidade em que as séries são anotadas.
 * @property {number} planned - Séries que a fase pede.
 * @property {number} target - Repetições (ou segundos) com que a primeira série abre.
 * @property {PlanRange} range - Faixa do exercício.
 * @property {{status: "prescribed", min: number, max: number, unit: string}|null} rest - Descanso prescrito; null quando o plano não o informa.
 * @property {Movement[]} substitutes - Substitutos oficiais; vazio quando o plano não os prescreve.
 * @property {number|null} load - Carga da última vez neste movimento; null sem histórico.
 */

/**
 * A ficha pronta para confirmar.
 * @typedef {object} WorkoutSheet
 * @property {WorkoutLetter} workout - Letra do treino.
 * @property {PlanPhase} phase - Fase escolhida.
 * @property {string} condition - Condição de uso, só no treino opcional; vazia nos outros.
 * @property {SheetExercise[]} exercises - Exercícios da ficha, na ordem.
 */

/** O protocolo das fichas: o conteúdo que a tela carrega e o `planRef` que o registro grava. */
export const PROTOCOL = "hipertrofia";

/**
 * @param {WorkoutRecord} first - Um treino.
 * @param {WorkoutRecord} second - Outro treino.
 * @returns {number} Negativo quando `first` vem depois no tempo, para ordenar do mais novo ao mais velho.
 */
const compareNewestFirst = (first, second) =>
  second.date.localeCompare(first.date) ||
  (second.createdAt || "").localeCompare(first.createdAt || "");
/**
 * @param {UserRecord[]} records - Registros do documento.
 * @returns {WorkoutRecord[]} Os treinos, do mais novo ao mais velho.
 */
const getWorkoutRecords = (records) => filterByType(records, "treino").sort(compareNewestFirst);

/**
 * Na demo, só o Treino A é liberado: ele é sempre o treino da vez.
 * @returns {WorkoutLetter} Sempre "A".
 */
export const getNextWorkout = () => /** @type {WorkoutLetter} */ ("A");

/**
 * Cargas de exemplo da demo, em kg: o plano não prescreve carga inicial, e a tela avisa que são exemplos.
 * @type {Record<string, number>}
 */
const EXAMPLE_LOADS = {
  "agachamento-goblet": 12,
  "supino-reto-com-halteres": 10,
  "remada-sentada-na-maquina": 25,
  "desenvolvimento-com-halteres": 6,
  "rosca-direta": 6,
};

/**
 * A fase da semana do programa, que começa no primeiro treino anotado: as faixas vêm do plano (semanas 1 a 2, 3 a
 * 8 e 9 a 12). Sem treino, a primeira. Continua sendo sugestão de abertura: o leitor troca antes da 1ª série, e o
 * portão da fase 3 (as duas trocas de exercício) segue por competência, como o protocolo manda, fora do app.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {WorkoutPlan|null|undefined} plan - Plano do protocolo, com as faixas de semanas por fase.
 * @param {string} today - Dia de referência, AAAA-MM-DD.
 * @returns {number} Fase da semana do programa.
 */
export function getCurrentPhase(records, plan, today) {
  const week = getProgramWeeks(records, today)?.number ?? 1;
  const phases = plan?.phases || [];
  return (
    (phases.find((item) => week >= item.weeks.begin && week <= item.weeks.end) || phases.at(-1))
      ?.id ?? 1
  );
}

/**
 * A carga da última vez neste movimento: a da primeira série anotada dele.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {{exerciseId?: string, name: string}} movement - Movimento a procurar.
 * @returns {number|null} Carga da última série anotada do movimento.
 */
const getLastLoad = (records, movement) => findLoadInRecords(getWorkoutRecords(records), movement);

/**
 * Recebe as realizações já ordenadas: a ficha ordena o histórico uma vez, e não uma por exercício.
 * @param {WorkoutRecord[]} sorted - Treinos do mais novo ao mais velho.
 * @param {{exerciseId?: string, name: string}} movement - Movimento a procurar.
 * @returns {number|null} Carga da primeira série com carga do movimento mais recente; null sem histórico.
 */
function findLoadInRecords(sorted, movement) {
  for (const record of sorted) {
    for (const entry of record.exercises) {
      if (!isSameMovement(entry, movement)) continue;
      const load = getLoggedSets(entry).find((set) => set.load != null)?.load;
      if (load != null) return load;
    }
  }
  return null;
}

/**
 * Enquanto se aprende, o alvo dos exercícios medidos em segundos é o piso da faixa.
 * @param {PlanRange} range - Faixa do exercício.
 * @param {PlanPhase} phase - Fase escolhida.
 * @returns {number} Repetições (ou segundos) com que a primeira série abre.
 */
const getPhaseTarget = (range, phase) =>
  phase.target[range.unit === "seconds" ? "seconds" : "reps"] === "piso-da-faixa"
    ? range.min
    : range.max;

/**
 * A unidade em que as séries do exercício são anotadas e conferidas: minutos quando a faixa é em minutos; senão, a do exercício da ficha.
 * @param {{unit: string, range: {unit: string}}} exercise - Exercício da ficha (`getWorkoutSheet`).
 * @returns {string} "min", "s" ou "reps".
 */
export const getSetUnit = (exercise) => (exercise.range.unit === "minutes" ? "min" : exercise.unit);

/**
 * A Regra do 12 só pergunta pelo exercício medido em repetições: segundos e minutos ficam de fora.
 * @param {{unit: string, range: {unit: string}}} exercise - Exercício da ficha (`getWorkoutSheet`).
 * @returns {boolean} true quando o exercício entra na Regra do 12.
 */
export const hasRule12 = (exercise) =>
  exercise.unit === "reps" && exercise.range.unit !== "minutes";

/**
 * A ficha pronta: um exercício por linha, com as séries que a fase pede, o alvo
 * e a carga da última vez. Carga sem histórico fica `null`, porque "sem
 * registro" não é zero: o primeiro toque grava o que o leitor confirmar.
 * @param {WorkoutPlan|null|undefined} plan - Plano do protocolo, com as fichas e as fases.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {WorkoutLetter} letter - Letra do treino.
 * @param {number} phaseId - Fase escolhida.
 * @returns {WorkoutSheet|null} Ficha pronta, com exercícios, séries previstas, alvo e carga da última vez; null sem ficha ou fase.
 */
export function getWorkoutSheet(plan, records, letter, phaseId) {
  const sheet = plan?.sheets?.find((item) => item.id === letter);
  const phase = plan?.phases?.find((item) => item.id === phaseId);
  if (!sheet || !phase) return null;
  const sorted = getWorkoutRecords(records);
  const exercises = sheet.exercises.map(
    /** @returns {SheetExercise} */ (entry) => ({
      exerciseId: entry.exerciseId,
      name: entry.name,
      guide: entry.guide,
      unit: entry.range.unit === "seconds" ? "s" : "reps",
      planned: entry.setsPerPhase[phase.id] ?? Math.max(...Object.values(entry.setsPerPhase)),
      target: getPhaseTarget(entry.range, phase),
      range: entry.range,
      rest: entry.rest.status === "prescribed" ? entry.rest : null,
      substitutes: entry.substitutes.status === "prescribed" ? entry.substitutes.options : [],
      load: findLoadInRecords(sorted, entry) ?? EXAMPLE_LOADS[entry.exerciseId] ?? null,
    }),
  );
  return {
    workout: letter,
    phase,
    condition: sheet.optional ? sheet.condition : "",
    exercises,
  };
}

/**
 * O que já foi anotado no lugar que este exercício ocupa na ficha, mesmo depois de uma substituição.
 * @param {WorkoutRecord|null|undefined} record - Registro de treino.
 * @param {{exerciseId: string, name: string}} exercise - Exercício da ficha.
 * @returns {LoggedExercise|undefined} Entrada anotada do exercício, mesmo depois de uma troca.
 */
export const getLoggedExercise = (record, exercise) =>
  record?.exercises?.find((entry) =>
    entry.originId ? entry.originId === exercise.exerciseId : isSameMovement(entry, exercise),
  );

/**
 * O exercício aberto agora é o primeiro que ainda não completou as séries da fase.
 * @param {WorkoutSheet} sheet - Ficha do treino.
 * @param {WorkoutRecord|null|undefined} record - Registro de treino.
 * @returns {number} Índice do primeiro exercício sem as séries previstas; -1 quando a ficha está completa.
 */
export const getCurrentExerciseIndex = (sheet, record) =>
  sheet.exercises.findIndex(
    (entry) => getLoggedSets(getLoggedExercise(record, entry) || {}).length < entry.planned,
  );

/**
 * A ficha inteira com as séries que a fase pede: é o que fecha o treino sem o leitor encerrar.
 * @param {WorkoutSheet} sheet - Ficha do treino.
 * @param {WorkoutRecord|null|undefined} record - Registro de treino.
 * @returns {boolean} true quando cada exercício tem as séries previstas.
 */
const isWorkoutComplete = (sheet, record) =>
  sheet.exercises.every(
    (entry) => getLoggedSets(getLoggedExercise(record, entry) || {}).length >= entry.planned,
  );

/**
 * O que a próxima série propõe antes do ajuste: a última feita, ou o alvo da fase com a carga da última vez no movimento que ocupa o lugar.
 * @param {SheetExercise} exercise - Exercício da ficha.
 * @param {Movement} movement - Movimento que ocupa o lugar do exercício.
 * @param {LoggedSet[]} doneSets - Séries já feitas no exercício.
 * @param {UserRecord[]} history - Registros do documento.
 * @returns {LoggedSet} Série proposta: a última feita, ou o alvo da fase.
 */
export function getProposedSet(exercise, movement, doneSets, history) {
  const last = doneSets.at(-1);
  if (last) return { load: last.load, reps: last.reps };
  const load = movement === exercise ? exercise.load : getLastLoad(history, movement);
  return { load, reps: exercise.target };
}

/**
 * Receitas executadas sobre o registro lido na transação, nunca sobre o snapshot da tela. O `estado` que gravam não é
 * detalhe de tela: só o treino fechado conta na semana.
 * @param {WorkoutRecord} record - Registro de treino; alterado no lugar.
 * @param {{ficha: WorkoutSheet, exercicio: SheetExercise, movement: Movement, serie: LoggedSet, letra: WorkoutLetter, phase: number}} options - Série e contexto: a ficha, o exercício, o movimento que ocupa o lugar dele, a série confirmada, a letra do treino e a fase.
 */
export function logSet(
  record,
  { ficha: sheet, exercicio: exercise, movement, serie: set, letra: letter, phase },
) {
  let exerciseEntry = getLoggedExercise(record, exercise);
  const series = getLoggedSets(exerciseEntry);
  const problem = findSeriesProblem(set, getSetUnit(exercise), series.length);
  if (problem) throw new Error(problem);

  record.workout = letter;
  record.planRef = { protocol: PROTOCOL, phase };
  if (!exerciseEntry) {
    exerciseEntry = {
      exerciseId: movement.exerciseId,
      name: movement.name,
      unit: exercise.unit,
      sets: [],
    };
    if (movement !== exercise) exerciseEntry.originId = exercise.exerciseId;
    record.exercises.push(exerciseEntry);
  }
  exerciseEntry.sets = [...series, set];
  delete exerciseEntry.technique;
  if (isWorkoutComplete(sheet, record)) record.state = "finished";
}

/**
 * Tira a última série e reabre o treino. Devolve `true` quando ele fica sem exercício: rascunho vazio não é registro, e quem chama o remove.
 * @param {WorkoutRecord} record - Registro de treino; alterado no lugar.
 * @param {SheetExercise} exercise - Exercício da ficha.
 * @returns {boolean} true quando o treino fica sem exercício e quem chama deve removê-lo.
 */
export function undoLastSet(record, exercise) {
  const current = getLoggedExercise(record, exercise);
  const sets = getLoggedSets(current).slice(0, -1);
  // A técnica foi confirmada sobre as séries que estavam ali. Tirando uma, a
  // confirmação não vale mais: a caixa volta vazia e a sugestão espera por ela.
  if (current && sets.length) {
    current.sets = sets;
    delete current.technique;
  } else record.exercises = record.exercises.filter((entry) => entry !== current);
  if (!record.exercises.length) return true;
  record.state = "draft";
  return false;
}

/**
 * A tela ainda mostra o exercício, mas o registro gravado pode já não o ter (outra aba, ou um desfazer na fila).
 * @param {WorkoutRecord} record - Registro de treino gravado.
 * @param {{exerciseId: string, name: string}} exercise - Exercício da ficha.
 * @returns {LoggedExercise} A entrada do exercício no registro.
 * @throws {Error} Quando as séries do exercício não estão mais no treino gravado.
 */
function getSavedEntry(record, exercise) {
  const exerciseEntry = getLoggedExercise(record, exercise);
  if (!exerciseEntry)
    throw new Error(
      "As séries deste exercício não estão mais neste treino. Feche e abra de novo para conferir.",
    );
  return exerciseEntry;
}

/**
 * Marca ou desmarca a técnica confirmada num exercício do treino gravado.
 * @param {WorkoutRecord} record - Registro de treino; alterado no lugar.
 * @param {{exerciseId: string, name: string}} exercise - Exercício da ficha.
 * @param {boolean} isMarked - Técnica confirmada.
 * @throws {Error} Quando as séries do exercício não estão mais no treino gravado.
 */
export const markTechnique = (record, exercise, isMarked) => {
  getSavedEntry(record, exercise).technique = isMarked;
};

/**
 * O aparelho trocado depois de anotar: a entrada guarda de que lugar da ficha veio (`origemId`), e volta ao titular sem ele.
 * @param {WorkoutRecord} record - Registro de treino; alterado no lugar.
 * @param {{exerciseId: string, name: string}} exercise - Exercício da ficha.
 * @param {Movement} movement - Movimento que entra no lugar.
 * @throws {Error} Quando as séries do exercício não estão mais no treino gravado.
 */
export function swapMovement(record, exercise, movement) {
  const exerciseEntry = getSavedEntry(record, exercise);
  exerciseEntry.exerciseId = movement.exerciseId;
  exerciseEntry.name = movement.name;
  if (movement.exerciseId === exercise.exerciseId) delete exerciseEntry.originId;
  else exerciseEntry.originId = exercise.exerciseId;
}

/**
 * Encerrar antes da ficha completa também fecha: o treino conta como foi feito.
 * @param {WorkoutRecord} record - Registro de treino; alterado no lugar.
 */
export const finishWorkout = (record) => {
  record.state = "finished";
};

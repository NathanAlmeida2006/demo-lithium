/**
 * O que é um registro válido. Puro: a mesma validação guarda o formulário e a importação (`backup.js`), então uma cópia
 * editada à mão não entra com o que a tela recusaria.
 */
import { getLocalDate, isValidDate as isValidDay } from "./calendar.js";
import { BODY_MEASURES, getTimeInBed, isItemizedDiet } from "./indicators.js";

/**
 * Uma série anotada. Sem carga é peso do corpo; em exercício medido em segundos, `repeticoes` guarda os segundos.
 * @typedef {object} LoggedSet
 * @property {number|null} [load] - Carga em kg; `null` ou ausente é peso do corpo.
 * @property {number} reps - Repetições (ou segundos, ou minutos, conforme a unidade do exercício).
 */

/**
 * O exercício anotado num treino. No formato de agora `series` é a lista de séries, uma por toque; nos registros por
 * grupo, anteriores a ele, `series` é a contagem de séries iguais e `carga` e `repeticoes` valem para todas.
 * @typedef {object} LoggedExercise
 * @property {string} name - Nome do exercício, como o leitor o vê.
 * @property {"reps"|"s"} unit - Unidade em que as séries foram anotadas.
 * @property {string} [exerciseId] - Id do exercício na ficha, quando o registro o traz.
 * @property {string} [originId] - Id do exercício titular da ficha, quando este é um substituto.
 * @property {boolean} [technique] - Técnica confirmada nas séries anotadas.
 * @property {LoggedSet[]|number} sets - Séries anotadas (formato novo) ou a contagem de séries do grupo (formato antigo).
 * @property {number|null} [load] - Carga do grupo; só no formato por grupo.
 * @property {number} [reps] - Repetições do grupo; só no formato por grupo.
 */

/**
 * Campos comuns a todo registro.
 * @typedef {object} RecordBase
 * @property {string} id - Id do registro, único no documento.
 * @property {string} date - Dia a que o registro pertence, AAAA-MM-DD.
 * @property {string} [note] - Observação do leitor.
 * @property {number} [revision] - Revisão do registro; quem grava a incrementa, e a cópia exige 1 ou mais.
 * @property {string} [createdAt] - Instante da primeira gravação, em ISO.
 * @property {string} [updatedAt] - Instante da última gravação, em ISO.
 * @property {string} [timeZone] - Fuso do aparelho quando o registro foi anotado.
 */

/**
 * O treino anotado, aberto (`rascunho`) ou fechado (`concluido`; registro antigo não tem estado e conta como fechado).
 * @typedef {RecordBase & {type: "treino", workout: "A"|"B"|"C"|"D", exercises: LoggedExercise[], state?: "draft"|"finished", planRef?: {protocol: string, phase: number}}} WorkoutRecord
 */

/**
 * Um alimento do dia. O alimento da tabela leva `alimentoId`; o alimento próprio, anotado à mão, não.
 * @typedef {object} DietItem
 * @property {string} [foodId] - Id do alimento na tabela; ausente no alimento próprio.
 * @property {string} name - Nome do alimento.
 * @property {string} serving - Descrição da porção ("1 palma", "100 g").
 * @property {number} [grams] - Gramas da porção; ausente no alimento medido só em porções.
 * @property {number} kcal - Calorias de uma porção.
 * @property {number} protein - Gramas de proteína de uma porção.
 * @property {number} carbs - Gramas de carboidrato de uma porção.
 * @property {number} fat - Gramas de gordura de uma porção.
 * @property {number} quantity - Porções do alimento na refeição.
 * @property {string} meal - Id da refeição (`MEALS`).
 */

/**
 * O dia anotado alimento a alimento; `metaBlocos` é a meta do dia fotografada quando ele foi anotado.
 * @typedef {RecordBase & {type: "dieta", items: DietItem[], blockTarget?: number}} ItemizedDietRecord
 */

/**
 * O dia anotado em traços (formato anterior): segue válido na cópia, mas nada mais o escreve.
 * @typedef {RecordBase & {type: "dieta", blocks: number, items?: undefined, meal?: string, blockTarget?: number}} StrokeDietRecord
 */

/**
 * @typedef {ItemizedDietRecord|StrokeDietRecord} DietRecord
 */

/**
 * A noite, anotada na manhã em que se levantou. `deitou` e `levantou` são o relógio local (AAAA-MM-DDTHH:MM) e
 * `deitouEm` e `levantouEm` são os mesmos instantes em ISO.
 * @typedef {RecordBase & {type: "sono", wentToBed: string, gotUp: string, wentToBedAt?: string, gotUpAt?: string, feeling: number}} SleepRecord
 */

/**
 * As medidas do corpo em cm, todas opcionais; as chaves são as de `BODY_MEASURES`.
 * @typedef {{cintura?: number, quadril?: number, peito?: number, braco?: number, coxa?: number}} BodyMeasures
 */

/**
 * @typedef {RecordBase & {type: "peso", kg: number, medidas?: BodyMeasures}} WeightRecord
 */

/**
 * Um registro do documento, discriminado por `tipo`.
 * @typedef {WorkoutRecord|DietRecord|SleepRecord|WeightRecord} UserRecord
 */

/**
 * @typedef {UserRecord["type"]} RecordType
 */

/**
 * A meta do dia em kcal e gramas; a de proteína é a de blocos.
 * @typedef {{kcal?: number, carbs?: number, fat?: number}} DietGoal
 */

/**
 * O que o leitor escolheu no protocolo: cada campo é opcional, porque escolha ainda não feita não é escolha errada.
 * @typedef {object} Choices
 * @property {number} [blockTarget] - Meta de blocos da dieta.
 * @property {DietGoal} [dietGoal] - Meta do dia em kcal e gramas.
 * @property {string} [anchor] - Horário de levantar, HH:MM.
 * @property {string} [lastCall] - Horário da Última chamada, HH:MM.
 */

/**
 * As metas por semana, da versão anterior: seguem válidas na cópia, mas nada mais as escreve. A chave é a segunda-feira.
 * @typedef {Record<string, {workouts: number, nights: number, blocks?: number}>} Goals
 */

/**
 * Uma entrada do legado: o valor solto, ou o valor com o instante em que foi gravado.
 * @typedef {boolean|number|string|{v: boolean|number|string, at?: number}} LegacyValue
 */

/**
 * Uma resposta da prática da Regra do 12.
 * @typedef {{recordId: string, correct: boolean}} Rule12Answer
 */

/**
 * O que o leitor fez na sessão: módulos lidos, o último que abriu, a conclusão e os itens a retomar.
 * @typedef {object} SessionProgress
 * @property {string[]} modules - Ids dos módulos lidos.
 * @property {string[]} [originalModules] - Lista de `modulos` antes de uma conversão do catálogo.
 * @property {string} [lastModule] - Id do último módulo lido.
 * @property {string} [completedAt] - Instante da conclusão, em ISO; ausente enquanto a sessão está aberta.
 * @property {string[]} [wrongItems] - Ids dos itens que o leitor errou.
 * @property {string[]} [restartedItems] - Ids dos itens que o leitor já retomou.
 */

/**
 * O documento do leitor inteiro, como o aparelho o grava e a conta o guarda.
 * @typedef {object} UserData
 * @property {number} schemaVersion - Versão do formato (`DATA_VERSION`).
 * @property {number} revision - Revisão do documento; sobe a cada gravação.
 * @property {string} [updatedAt] - Instante da última gravação, em ISO.
 * @property {boolean} migrated - Marca de que o documento já passou pela migração.
 * @property {UserRecord[]} records - Registros de treino, dieta, sono e peso.
 * @property {Record<string, SessionProgress|null>} progress - Progresso por sessão, chave `pilar:sessão`.
 * @property {Record<string, string>} notes - Anotações do leitor, por chave.
 * @property {Record<string, "feita"|"nao-aplicavel"|"">} actions - Ações do protocolo, por chave.
 * @property {Record<string, number>} domain - Marcas das checagens (1 a 3), por chave.
 * @property {Choices} choices - Escolhas do leitor.
 * @property {Goals} goals - Metas por semana (versão anterior).
 * @property {Record<string, LegacyValue>} legacy - Entradas das chaves `lithium:*` da versão anterior.
 * @property {Rule12Answer[]} [rule12Practice] - Respostas da prática da Regra do 12.
 */

/**
 * O que chega de fora antes da validação: qualquer chave pode faltar e qualquer valor pode ser de qualquer tipo.
 * @typedef {Record<string, unknown>} Candidate
 */

/**
 * Versão do formato do documento gravado; só sobe quando o formato muda.
 */
const DATA_VERSION = 2;
/**
 * Documento vazio, no formato atual, para um aparelho novo. É a fonte das chaves do documento: as listas abaixo são
 * partes dela.
 * @returns {UserData} Documento com todas as chaves do formato.
 */
export const createEmptyState = () => ({
  schemaVersion: DATA_VERSION,
  revision: 0,
  progress: {},
  notes: {},
  actions: {},
  domain: {},
  goals: {},
  choices: {},
  records: [],
  legacy: {},
  migrated: false,
});

/**
 * Número finito dentro da faixa, com os limites incluídos.
 * @param {unknown} value - Valor a conferir.
 * @param {number} minValue - Limite inferior.
 * @param {number} maxValue - Limite superior.
 * @returns {boolean} true quando está dentro da faixa.
 */
const isBetween = (value, minValue, maxValue) =>
  typeof value === "number" && Number.isFinite(value) && value >= minValue && value <= maxValue;
/**
 * Número inteiro dentro da faixa, com os limites incluídos.
 * @param {unknown} value - Valor a conferir.
 * @param {number} minValue - Limite inferior.
 * @param {number} maxValue - Limite superior.
 * @returns {boolean} true quando é inteiro e está dentro da faixa.
 */
const isIntegerBetween = (value, minValue, maxValue) =>
  Number.isInteger(value) && isBetween(value, minValue, maxValue);
/**
 * Texto (string) que cabe no tamanho máximo. Só `true` diz alguma coisa do tipo: `false` vale também para texto grande demais.
 * @param {unknown} text - Valor a conferir.
 * @param {number} [maxValue=5000] - Tamanho máximo, em letras.
 * @returns {text is string} true quando é texto e cabe.
 */
const isText = (text, maxValue = 5000) => typeof text === "string" && text.length <= maxValue;
/**
 * Texto que cabe no tamanho máximo e não é só espaço. Só `true` diz alguma coisa do tipo.
 * @param {unknown} text - Valor a conferir.
 * @param {number} [maxValue] - Tamanho máximo, em letras.
 * @returns {text is string} true quando é texto preenchido.
 */
const isFilled = (text, maxValue) => isText(text, maxValue) && text.trim() !== "";
/**
 * Objeto simples: não é nulo nem lista.
 * @param {unknown} value - Valor a conferir.
 * @returns {value is Candidate} true quando é objeto simples; os valores das chaves seguem desconhecidos.
 */
const isPlainObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);
/**
 * O valor está na lista? Como `includes`, mas aceita valor de tipo desconhecido e diz o tipo quando acha.
 * @template T
 * @param {unknown} value - Valor a procurar.
 * @param {readonly T[]} list - Valores aceitos.
 * @returns {value is T} true quando o valor é um dos da lista.
 */
const isOneOf = (value, list) => list.some((item) => item === value);
/**
 * O valor como objeto para ler campos: o que não é objeto simples vira objeto vazio, sem campo nenhum, e cai na
 * conferência de campo faltando em vez de lançar um erro de tipo.
 * @param {unknown} value - Valor de fora.
 * @returns {Candidate} O próprio objeto, ou um objeto vazio.
 */
const asObject = (value) => (isPlainObject(value) ? value : {});
/**
 * A lista, ou null quando o valor não é lista; os itens seguem desconhecidos até serem conferidos.
 * @param {unknown} value - Valor de fora.
 * @returns {unknown[]|null} A própria lista, ou null.
 */
const asList = (value) => (Array.isArray(value) ? value : null);
/**
 * Recusa o dado com a frase que o leitor vê na tela.
 * @param {string} message - Frase para o leitor.
 * @returns {never} Nunca volta.
 * @throws {Error} Sempre, com a frase como mensagem.
 */
export function refuse(message) {
  throw new Error(message);
}
/**
 * Defeito de dado, e não de preenchimento: nenhum formulário chega aqui sem um
 * bug no caminho. O motivo técnico fica em `cause`, para a bateria; na tela vai
 * uma frase que o leitor entende (§9.4 do mestre).
 * @param {string} reason - Motivo técnico, guardado em `cause` para a bateria.
 * @returns {never} Nunca volta.
 * @throws {Error} Sempre, com uma frase de recuperação para o leitor.
 */
function reportDefect(reason) {
  throw new Error("Não deu para salvar. Feche a tela, abra de novo e tente outra vez.", {
    cause: new Error(reason),
  });
}

/**
 * Data de calendário real, e até hoje quando é o formulário que pergunta. `2026-02-31` passa na expressão e cai aqui.
 * @param {unknown} date - Dia a conferir.
 * @param {boolean} isUntilToday - Exige que o dia já tenha chegado.
 * @returns {boolean} true quando o dia vale.
 */
const isValidRecordDate = (date, isUntilToday) =>
  isValidDay(date) && (!isUntilToday || date <= getLocalDate());

/**
 * As refeições do dia, na ordem em que acontecem.
 * @type {Array<[string, string]>}
 */
const MEALS = [
  ["cafe", "Café da manhã"],
  ["almoco", "Almoço"],
  ["snack", "Lanche"],
  ["jantar", "Jantar"],
  ["ceia", "Ceia"],
];

/**
 * As réguas do corpo e da ficha. Fora delas o número é erro de digitação, e não
 * medida: ninguém pesa 8 kg, e carga negativa não existe. Moram aqui, e não na
 * tela, para o campo e a validação nunca discordarem.
 */
export const MIN_WEIGHT = 20;
const MAX_WEIGHT = 400;
const MAX_LOAD = 1000;
export const MAX_WORKOUT_SETS = 12;
export const WORKOUT_SET_LIMIT_ERROR = "Limite de " + MAX_WORKOUT_SETS + " séries atingido";
/** Limite usado para abrir e importar treinos anotados antes do novo teto. */
const MAX_STORED_WORKOUT_SETS = 20;
const MIN_MEASURE = 10;
const MAX_MEASURE = 300;
const EXERCISES_PER_WORKOUT = 40;
const FOODS_PER_DAY = 200;
const SERVINGS_PER_ITEM = 50;
/** Teto dos segundos numa série, e do que o registro guardado aceita como repetição. */
const MAX_STORED_REPS = 3600;
/** Teto das repetições que a tela aceita numa série nova: 120 no lugar de 12 é dedo escorregado. */
const MAX_REPS_PER_SET = 100;
const LOAD_MESSAGE =
  "A carga vai de 0 a " +
  MAX_LOAD.toLocaleString("pt-BR") +
  " kg. Confere o número e a gente segue.";

/**
 * A série nova que a ficha vai gravar, conferida antes do toque virar carimbo:
 * `""` quando está tudo certo, ou a frase para o leitor. Mais rígida que a
 * validação do registro guardado (repetição inteira, até 100), porque só olha o
 * que acabou de ser digitado: série antiga não trava a ficha.
 * @param {{load?: number|null, reps?: number|null}} set - Série digitada; `null` é campo vazio.
 * @param {string} unit - Unidade do exercício: "reps", "s" ou "min".
 * @param {number} [doneCount=0] - Séries já anotadas no exercício.
 * @returns {string} "" quando está certo, ou a frase para o leitor.
 */
export function findSeriesProblem({ load, reps }, unit, doneCount = 0) {
  const isSeconds = unit === "s";
  if (doneCount >= MAX_WORKOUT_SETS) return WORKOUT_SET_LIMIT_ERROR;
  const isMinutes = unit === "min";
  if (reps == null)
    return isSeconds
      ? "Faltou quantos segundos. Coloca aí e a gente segue."
      : isMinutes
        ? "Faltou quantos minutos. Coloca aí e a gente segue."
        : "Faltou quantas repetições saíram. Coloca aí e a gente segue.";
  const ceiling = isSeconds ? MAX_STORED_REPS : MAX_REPS_PER_SET;
  if (!Number.isInteger(reps) || !isBetween(reps, 1, ceiling)) {
    return (
      (isSeconds ? "Os segundos vão" : isMinutes ? "Os minutos vão" : "As repetições vão") +
      " de 1 a " +
      ceiling.toLocaleString("pt-BR") +
      ", em número inteiro. Confere e a gente segue."
    );
  }
  if (load != null && !isBetween(load, 0, MAX_LOAD)) return LOAD_MESSAGE;
  return "";
}

/**
 * Os tipos de registro, na ordem em que aparecem: cada um se anota por rota própria (`#/anotar/<tipo>`).
 * @type {RecordType[]}
 */
export const RECORD_TYPES = ["treino", "sono", "dieta", "peso"];

/** As letras das fichas de treino. */
const WORKOUT_LETTERS = ["A", "B", "C", "D"];

/**
 * A conferência de cada tipo de registro. Recebem o registro de fora, de campo a campo desconhecido, e recusam o que
 * não bate; só `validateRecord` as chama, depois de conferir o que é comum a todos.
 * @type {{[type: string]: (record: Candidate, isUntilToday: boolean) => void}}
 */
const RULES_BY_TYPE = {
  treino(record) {
    const exercises = asList(record.exercises);
    if (!isOneOf(record.workout, WORKOUT_LETTERS) || !exercises || !exercises.length)
      refuse("Faltou escolher o treino ou um exercício.");
    if (exercises.length > EXERCISES_PER_WORKOUT)
      refuse("Um treino vai até " + EXERCISES_PER_WORKOUT + " exercícios.");
    if (record.state != null && !isOneOf(record.state, ["draft", "finished"]))
      reportDefect("Estado do treino desconhecido.");
    // A ficha de origem fica na fotografia; o que vale são os valores anotados, nunca o plano relido depois.
    const planRef = asObject(record.planRef);
    if (
      record.planRef != null &&
      !(
        isPlainObject(record.planRef) &&
        isFilled(planRef.protocol, 40) &&
        isIntegerBetween(planRef.phase, 1, 3)
      )
    )
      reportDefect("Ficha de origem inválida.");
    for (const entry of exercises) {
      const exercise = asObject(entry);
      const isIdentified =
        isFilled(exercise.name, 100) &&
        isOneOf(exercise.unit, ["reps", "s"]) &&
        [exercise.exerciseId, exercise.originId].every((id) => id == null || isFilled(id, 100)) &&
        (exercise.technique == null || typeof exercise.technique === "boolean");
      // Série a série no formato de agora; grupo de séries iguais nos registros anteriores a ele.
      const perSet = asList(exercise.sets);
      const series = perSet ?? [{ load: exercise.load, reps: exercise.reps }];
      if (
        !isIdentified ||
        !isIntegerBetween(perSet ? series.length : exercise.sets, 1, MAX_STORED_WORKOUT_SETS) ||
        series.some((set) => !isBetween(asObject(set).reps, 1, MAX_STORED_REPS))
      ) {
        refuse("Faltou a carga ou as repetições de alguma série. Na prancha, são os segundos.");
      }
      // Na série a série, sem carga é peso do corpo; o grupo de séries antigo sempre trazia a carga.
      if (
        series.some(
          (set) =>
            (asObject(set).load != null || !perSet) && !isBetween(asObject(set).load, 0, MAX_LOAD),
        )
      )
        refuse(LOAD_MESSAGE);
    }
  },
  dieta(record) {
    const items = asList(record.items);
    if (items) {
      // O dia alimento a alimento: cada item guarda a porção já calculada, para a tabela mudar sem reescrever o passado.
      if (!items.length) refuse("Escolha pelo menos um alimento.");
      if (items.length > FOODS_PER_DAY)
        refuse(
          "Um dia vai até " +
            FOODS_PER_DAY +
            " alimentos. Some porções no que já está lá em vez de repetir.",
        );
      for (const entry of items) {
        const item = asObject(entry);
        const isValid =
          isFilled(item.name, 80) &&
          isText(item.serving, 80) &&
          (item.foodId == null || isFilled(item.foodId, 100)) &&
          MEALS.some(([id]) => id === item.meal) &&
          isBetween(item.kcal, 0, 5000) &&
          isBetween(item.protein, 0, 500) &&
          isBetween(item.carbs, 0, 500) &&
          isBetween(item.fat, 0, 500) &&
          (item.grams == null || isBetween(item.grams, 1, 5000));
        if (!isValid)
          refuse(
            "Um alimento ficou sem nome ou com número fora da faixa. A porção vai até 5.000 kcal e 500 g por macro.",
          );
        if (!isBetween(item.quantity, 0.001, SERVINGS_PER_ITEM))
          refuse("Um alimento vai até " + SERVINGS_PER_ITEM + " porções na mesma refeição.");
      }
      // O formato anterior, de traços: segue válido na cópia, mas nada mais o escreve.
    } else if (!isBetween(record.blocks, 0.5, 100) || !isText(record.meal ?? "", 100))
      refuse("Faltou quantos blocos. Marca aí e a gente segue.");
    // A meta do dia, fotografada quando o dia foi anotado: mudar a meta depois não reclassifica o passado.
    if (record.blockTarget != null && !isIntegerBetween(record.blockTarget, 1, 100))
      reportDefect("Meta de blocos inválida.");
  },
  sono(record, isUntilToday) {
    const {
      wentToBed: bedtime,
      gotUp: wakeTime,
      wentToBedAt: bedInstant,
      gotUpAt: wakeInstant,
    } = record;
    // `deitouEm` e `levantouEm` já passaram por `validateRecord`: são texto ou não existem.
    const hours =
      isText(bedtime, 40) && isText(wakeTime, 40)
        ? getTimeInBed({
            wentToBed: bedtime,
            gotUp: wakeTime,
            wentToBedAt: isText(bedInstant) ? bedInstant : undefined,
            gotUpAt: isText(wakeInstant) ? wakeInstant : undefined,
          })
        : null;
    const isValid =
      hours != null &&
      isText(wakeTime) &&
      getLocalDate(new Date(wakeTime)) === record.date &&
      isIntegerBetween(record.feeling, 1, 5);
    if (!isValid)
      refuse(
        "Faltou um horário ou a nota de 1 a 5. A noite termina na manhã anotada, e não passa de 24 horas.",
      );
    if (!isUntilToday) return;
    if (Date.parse(wakeTime) > Date.now())
      refuse("Esse horário de levantar ainda não chegou. Coloca um que já passou e a gente segue.");
    // Deitar e levantar no mesmo relógio dá 24 h exatas: é o mesmo horário digitado duas vezes, e não uma noite.
    if (hours >= 24)
      refuse(
        "Deitou e levantou no mesmo horário? Confere os dois: a noite vai do deitar ao levantar.",
      );
  },
  peso(record) {
    if (!isBetween(record.kg, MIN_WEIGHT, MAX_WEIGHT))
      refuse(
        "Esse peso não bate. Coloca um valor entre " + MIN_WEIGHT + " e " + MAX_WEIGHT + " kg.",
      );
    // As medidas vêm junto do peso, todas opcionais: medida desconhecida é defeito, número fora da fita é digitação.
    if (record.medidas == null) return;
    if (
      !isPlainObject(record.medidas) ||
      !Object.keys(record.medidas).every((key) => BODY_MEASURES.some(([field]) => field === key))
    )
      reportDefect("Medidas do corpo inválidas.");
    if (
      !Object.values(record.medidas).every((centimeters) =>
        isBetween(centimeters, MIN_MEASURE, MAX_MEASURE),
      )
    )
      refuse(
        "Uma medida ficou fora da fita: vai de " +
          MIN_MEASURE +
          " a " +
          MAX_MEASURE +
          " cm. Confere o número e a gente segue.",
      );
  },
};

/**
 * `ateHoje` é a régua do formulário: não se anota o que ainda não aconteceu. O
 * que já está gravado, ou veio numa cópia, não passa por ela: anotado depois da
 * meia-noite num fuso, e aberto num fuso mais a oeste, o registro é "de amanhã",
 * e o documento inteiro deixaria de abrir por causa dele.
 * @param {unknown} record - Registro a conferir, de campos que ainda não são de confiança.
 * @param {{ateHoje?: boolean}} [options] - Opções da validação; `ateHoje` (padrão true) é a régua do formulário.
 * @returns {asserts record is Candidate} Quando volta, o registro é um objeto com `id` e `data` conferidos.
 * @throws {Error} Primeira razão que barra o registro.
 */
export function validateRecord(record, { ateHoje: isUntilToday = true } = {}) {
  const candidate = asObject(record);
  if (
    !isText(candidate.id, 100) ||
    !candidate.id ||
    !isValidRecordDate(candidate.date, isUntilToday)
  )
    refuse("Essa data ainda não chegou. Coloca a de hoje ou uma anterior.");
  if (!isText(candidate.note || ""))
    refuse("A observação passou do tamanho. Encurta um pouco e a gente segue.");
  for (const field of ["createdAt", "updatedAt", "timeZone", "wentToBedAt", "gotUpAt"]) {
    if (candidate[field] != null && !isText(candidate[field], 100))
      reportDefect("Metadado inválido: " + field);
  }
  if (candidate.meal != null && !isText(candidate.meal, 100)) reportDefect("Refeição inválida.");
  // `hasOwn`, e não `in`: "constructor" numa cópia importada acharia a função do protótipo.
  const type = candidate.type;
  if (typeof type !== "string" || !Object.hasOwn(RULES_BY_TYPE, type))
    reportDefect("Tipo de registro desconhecido.");
  RULES_BY_TYPE[type](candidate, isUntilToday);
}

/**
 * Quantos registros de cada tipo cabem num dia. Barra o toque repetido e a aba
 * esquecida aberta, não a rotina: dois treinos no dia e o peso de manhã e à
 * noite passam. A noite é uma por manhã, e o dia da dieta é um registro só,
 * alimento a alimento.
 * @type {Record<RecordType, [number, string]>}
 */
const RECORDS_PER_DAY = {
  treino: [3, "Este dia já tem 3 treinos, o máximo. Para corrigir um, abra pelo histórico."],
  peso: [3, "Este dia já tem 3 pesos, o máximo. Para corrigir um, abra pelo histórico."],
  sono: [1, "Essa manhã já tem noite anotada. Abra a que está lá para corrigir."],
  dieta: [
    1,
    "As refeições deste dia estão abertas em outra aba. Feche esta tela e abra de novo para continuar.",
  ],
};
/**
 * O teto do documento. A cópia acima dele não entra, então o aparelho também não passa dele.
 */
const RECORD_LIMIT = 20000;

/**
 * O registro novo, ou que mudou de dia, cabe no dia dele? Só a escrita passa
 * por aqui: o que já está gravado, ou veio numa cópia, continua valendo.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {UserRecord} candidate - Registro novo, ou que mudou de dia.
 * @throws {Error} Quando o dia ou o histórico do aparelho está cheio.
 */
export function validateRecordSlot(records, candidate) {
  const others = records.filter((record) => record.id !== candidate.id);
  if (others.length >= RECORD_LIMIT)
    refuse(
      "O histórico deste aparelho chegou a " +
        RECORD_LIMIT.toLocaleString("pt-BR") +
        " registros. Remova alguns antigos para anotar novos.",
    );
  const [limit, message] = RECORDS_PER_DAY[candidate.type];
  // O dia de traços da 0.2.0 não ocupa o lugar do dia alimento a alimento.
  const sameDay = others.filter(
    (record) =>
      record.type === candidate.type &&
      record.date === candidate.date &&
      isItemizedDiet(record) === isItemizedDiet(candidate),
  );
  if (sameDay.length >= limit) refuse(message);
}

/**
 * Confere se o registro apontado pela rota existe e tem o tipo esperado.
 * @param {UserRecord[]} records
 * @param {RecordType} type
 * @param {string} [recordId]
 */
export const isEditTarget = (records, type, recordId) =>
  recordId === undefined ||
  records.some((record) => record.id === recordId && record.type === type);

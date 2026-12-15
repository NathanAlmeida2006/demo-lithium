/**
 * Datas locais e os números que o painel mostra. Puro: recebe registros,
 * devolve números. A ausência de registro é `null`, nunca zero: "sem registro"
 * e "comeu zero blocos" são coisas diferentes.
 */

import { getLocalDate, getWeekStart, getNoon } from "./calendar.js";

/**
 * @typedef {import("./records.js").UserRecord} UserRecord
 * @typedef {import("./records.js").RecordType} RecordType
 * @typedef {import("./records.js").WorkoutRecord} WorkoutRecord
 * @typedef {import("./records.js").DietRecord} DietRecord
 * @typedef {import("./records.js").ItemizedDietRecord} ItemizedDietRecord
 * @typedef {import("./records.js").SleepRecord} SleepRecord
 * @typedef {import("./records.js").WeightRecord} WeightRecord
 * @typedef {import("./records.js").LoggedExercise} LoggedExercise
 * @typedef {import("./records.js").LoggedSet} LoggedSet
 */

/**
 * Semana de treino: as sessões fechadas e a cor que elas dão.
 * @typedef {{done: number, color: "green"|"yellow"|null}} WorkoutWeek
 */

/**
 * Semana de dieta: os dias com os blocos batidos e a cor que eles dão.
 * @typedef {{days: number, color: "green"|null}} DietWeek
 */

/**
 * Uma das doze semanas do programa.
 * @typedef {object} ProgramWeek
 * @property {number} number - Número da semana, de 1 a 12.
 * @property {string} begin - Segunda-feira da semana, AAAA-MM-DD.
 * @property {boolean} current - true na semana que contém o dia de referência.
 * @property {WorkoutWeek} workout - Treino da semana.
 * @property {DietWeek} dieta - Dieta da semana.
 */

/**
 * As semanas do programa, a partir do primeiro treino fechado.
 * @typedef {{begin: string, weeks: ProgramWeek[], number: number, total: number}} ProgramWeeks
 */

/**
 * Noites e tempo na cama de uma janela, para o painel.
 * @typedef {{nights: number, timeInBed: number|null, feeling: number|null}} SleepWindow
 */

/**
 * Dias de dieta de uma janela, para o painel.
 * @typedef {{days: number, blocks: number|null, onTarget: number}} DietWindow
 */

/**
 * @typedef {{dieta: DietWindow, sono: SleepWindow}} PerformanceWindow
 */

/**
 * A janela dos últimos 7 dias e a dos 7 de antes.
 * @typedef {{current: PerformanceWindow, previous: PerformanceWindow}} Performance
 */

/**
 * A noite pela regularidade da Âncora.
 * @typedef {object} AnchorRegularity
 * @property {number} nights - Noites anotadas na semana.
 * @property {number} useful - Dias úteis da semana que já chegaram.
 * @property {number|null} atAnchor - Dias úteis em que levantou na janela da Âncora; null sem Âncora.
 * @property {number} timeWindow - Tolerância, em minutos.
 * @property {number|null} timeInBed - Média de horas na cama; null sem noite.
 */

/**
 * O veredito da Regra da Balança sobre a última semana.
 * @typedef {{change: number, verdict: "snack"|"cut"|"keep"}} WeightRuleResult
 */

/**
 * Uma linha da tabela de metas da Dieta, por peso de referência.
 * @typedef {object} GoalRow
 * @property {number} referenceWeightKg - Peso de referência da linha, em kg.
 * @property {{min: number, max: number}} blocks - Faixa de blocos de proteína.
 */

/**
 * O melhor de um exercício, com o recorde que ele bateu.
 * @typedef {object} PersonalRecord
 * @property {string} name - Nome do exercício.
 * @property {number|null} load - Carga da melhor série; null é peso do corpo.
 * @property {number} reps - Repetições (ou segundos) da melhor série.
 * @property {string} unit - Unidade do exercício.
 * @property {string} date - Dia da melhor série.
 * @property {{load: number|null, reps: number, date: string}} [before] - O recorde batido; ausente na primeira vez.
 * @property {boolean} isNew - true quando bateu o recorde de outro dia nos últimos 7 dias.
 */

/**
 * @typedef {{begin: string, average: number|null}} WeightPoint
 */

/**
 * A primeira e a última anotação de uma medida do corpo.
 * @typedef {object} MeasureSummary
 * @property {string} field - Chave da medida (`BODY_MEASURES`).
 * @property {string} name - Nome da medida.
 * @property {{value: number, date: string}} first - Primeira anotação.
 * @property {{value: number, date: string}} last - Última anotação.
 * @property {number} times - Quantas vezes foi anotada.
 */

/**
 * Os registros de um tipo, com o tipo estreitado. A conferência é o próprio `filter`.
 * @template {RecordType} T
 * @param {UserRecord[]} records - Registros do documento.
 * @param {T} type - Tipo de registro.
 * @returns {Array<Extract<UserRecord, {type: T}>>} Só os registros do tipo.
 */
export const filterByType = (records, type) =>
  /** @type {Array<Extract<UserRecord, {type: T}>>} */ (
    records.filter((record) => record.type === type)
  );

/**
 * O dia de dieta anotado alimento a alimento, e não em traços.
 * @param {UserRecord} record - Registro do documento.
 * @returns {record is ItemizedDietRecord} true quando é dieta e traz a lista de itens.
 */
export const isItemizedDiet = (record) => record.type === "dieta" && Array.isArray(record.items);

/**
 * Horas entre deitar e levantar. Não mede tempo dormido, e recusa noite de mais de 24 h.
 * @param {{wentToBed: string, gotUp: string, wentToBedAt?: string, gotUpAt?: string}} night - Noite com os horários de deitar e levantar.
 * @returns {number|null} Horas na cama, ou null quando o intervalo não cabe em 24 h.
 */
export function getTimeInBed(night) {
  const minutes =
    (Date.parse(night.gotUpAt || night.gotUp) - Date.parse(night.wentToBedAt || night.wentToBed)) /
    60000;
  return Number.isFinite(minutes) && minutes > 0 && minutes <= 24 * 60 ? minutes / 60 : null;
}

/**
 * O rascunho é o treino ainda aberto: só a sessão concluída conta para a semana. Registro antigo não tem estado e conta.
 * @param {UserRecord} record - Registro; só o treino tem estado, e os outros tipos contam como fechados.
 * @returns {boolean} true quando o registro não é um treino em rascunho.
 */
export const isSessionClosed = (record) => !("state" in record) || record.state !== "draft";

/**
 * Os tipos feitos no dia, um por tipo, sem o treino aberto: as marcas da semana e o "Anotado hoje" do Registro.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} day - Data local, AAAA-MM-DD.
 * @returns {Set<RecordType>} Tipos com registro fechado no dia.
 */
export const getTypesDoneOnDay = (records, day) =>
  new Set(
    records
      .filter((record) => record.date === day && isSessionClosed(record))
      .map((record) => record.type),
  );

/**
 * Os tipos com qualquer anotação no dia, rascunho incluído. Só a Hoje usa, e a diferença é de propósito até o dono decidir.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} day - Data local, AAAA-MM-DD.
 * @returns {Set<RecordType>} Tipos com qualquer anotação no dia, rascunho incluído.
 */
export const getTypesLoggedOnDay = (records, day) =>
  new Set(records.filter((record) => record.date === day).map((record) => record.type));

/**
 * O peso mais recente; na mesma data, o último a chegar, que é o que o campo reabre.
 * @param {UserRecord[]} records - Registros do documento.
 * @returns {WeightRecord|null} Registro de peso mais recente, ou null.
 */
export const getLastWeight = (records) =>
  filterByType(records, "peso").reduce((/** @type {WeightRecord|null} */ last, record) => {
    if (!last) return record;
    const isNewer =
      record.date > last.date ||
      (record.date === last.date && (record.createdAt || "") >= (last.createdAt || ""));
    return isNewer ? record : last;
  }, null);

/**
 * O nome como o leitor escreveu, sem espaço sobrando.
 * @param {string} name - Nome digitado.
 * @returns {string} O nome sem espaço nas pontas nem repetido no meio.
 */
const formatName = (name) => name.trim().replace(/\s+/g, " ");

/**
 * Nome de exercício sem caixa, acento nem espaço sobrando: "Supino " e "supino" são o mesmo exercício.
 * @param {string} [name=""] - Nome do exercício como foi escrito.
 * @returns {string} Chave sem caixa, acento nem espaço sobrando.
 */
export const getExerciseKey = (name = "") =>
  formatName(name)
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * As séries de um exercício anotado. No formato de agora, uma entrada por
 * toque; nos registros por grupo, o mesmo par repetido quantas vezes o grupo
 * disser. Quem lê não precisa saber de qual dos dois veio.
 * @param {LoggedExercise|{sets?: undefined, load?: undefined, reps?: undefined}} [exercise={}] - Exercício anotado, no formato novo ou no de grupo; vazio é exercício sem série.
 * @returns {LoggedSet[]} Séries anotadas, uma por entrada.
 */
export const getLoggedSets = (exercise = {}) =>
  Array.isArray(exercise.sets)
    ? exercise.sets
    : // O formato por grupo guarda `repeticoes` sempre: `validateRecord` o exige de todo exercício sem lista de séries.
      Array.from({ length: exercise.sets || 0 }, () => ({
        load: exercise.load,
        reps: /** @type {number} */ (exercise.reps),
      }));

/**
 * A semana como o protocolo a conta, sem meta construída pelo leitor: 3 sessões
 * de treino fecham a semana verde, 2 fazem a amarela (que soma, não zera), e 5
 * dos 7 dias com os blocos batidos também é semana verde. O sono não entra: o
 * critério da semana amarela dele ainda está em aberto no protocolo (PP-04), e
 * o app não automatiza regra que o protocolo não fechou.
 */
export const GREEN_WEEK_WORKOUTS = 3;
const YELLOW_WEEK_WORKOUTS = 2;
const GREEN_DIET_DAYS = 5;

/**
 * Verde, amarela ou `null`: menos de 2 sessões ainda não é cor nenhuma, é semana em andamento.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {WorkoutWeek} Treinos fechados na semana (feitos) e a cor (verde, amarela ou null).
 */
export function getWorkoutWeek(records, today = getLocalDate()) {
  const start = getWeekStart(today);
  const doneCount = records.filter(
    (record) =>
      record.type === "treino" &&
      record.date >= start &&
      record.date <= today &&
      isSessionClosed(record),
  ).length;
  const color =
    doneCount >= GREEN_WEEK_WORKOUTS
      ? "green"
      : doneCount >= YELLOW_WEEK_WORKOUTS
        ? "yellow"
        : null;
  return { done: doneCount, color };
}

/**
 * 1 bloco é 25 a 30 g de proteína (sessão 3 da dieta). O piso da faixa é o que
 * cabe em todas as linhas da tabela de metas: 4 blocos são 100 g, 6 são 150 g.
 */
export const PROTEIN_PER_BLOCK = 25;

/**
 * O dia anotado alimento a alimento conta blocos pela proteína; o dia antigo, pelos traços.
 * @param {DietRecord} record - Registro de dieta, no formato novo ou no de traços.
 * @returns {number} Blocos de proteína do registro.
 */
export const getBlocksOfRecord = (record) =>
  isItemizedDiet(record)
    ? record.items.reduce((sum, i) => sum + i.protein * i.quantity, 0) / PROTEIN_PER_BLOCK
    : record.blocks;

/**
 * Calorias e macros dos registros de dieta recebidos, com os blocos que a proteína dá.
 * @param {DietRecord[]} records - Registros de dieta.
 * @returns {{kcal: number, protein: number, carbs: number, fat: number, blocks: number}} Calorias, macros e blocos somados.
 */
export function getDietTotals(records) {
  const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, blocks: 0 };
  for (const record of records) {
    totals.blocks += getBlocksOfRecord(record);
    for (const i of record.items || [])
      for (const field of /** @type {const} */ (["kcal", "protein", "carbs", "fat"]))
        totals[field] += i[field] * i.quantity;
  }
  return totals;
}

/**
 * Os dias da semana em que os blocos bateram a meta. A meta de cada dia é a
 * fotografia gravada no registro dele (`metaBlocos`): editar a meta depois não
 * reclassifica dia já passado. Dia sem meta gravada não é "batido" nem "falho":
 * simplesmente não tem régua, e não conta.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {DietWeek} Dias batidos na semana (dias) e a cor (verde ou null).
 */
export function getDietWeek(records, today = getLocalDate()) {
  const days = getDietDays(records, getWeekStart(today), today).filter(isOnGoal).length;
  return { days, color: days >= GREEN_DIET_DAYS ? "green" : null };
}

/**
 * Os dias de dieta entre `from` e `until`, cada um com os blocos somados e a meta fotografada nele.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} from - Primeiro dia, AAAA-MM-DD.
 * @param {string} until - Último dia, AAAA-MM-DD.
 * @returns {Array<{blocks: number, meta: number|null}>} Um item por dia com dieta anotada.
 */
function getDietDays(records, from, until) {
  /** @type {Map<string, {blocks: number, meta: number|null}>} */
  const byDay = new Map();
  for (const record of records) {
    if (record.type !== "dieta" || record.date < from || record.date > until) continue;
    const day = byDay.get(record.date) || { blocks: 0, meta: null };
    day.blocks += getBlocksOfRecord(record);
    day.meta = Math.max(day.meta ?? 0, record.blockTarget ?? 0) || null;
    byDay.set(record.date, day);
  }
  return [...byDay.values()];
}
/**
 * @param {{blocks: number, meta: number|null}} day - Dia de dieta, com a meta fotografada.
 * @returns {boolean} true quando o dia tem meta e bateu.
 */
const isOnGoal = (day) => day.meta != null && day.blocks >= day.meta;

/**
 * Um dia depois do outro, sem cair no fuso: a data local continua sendo a régua.
 * @param {string} day - Dia, AAAA-MM-DD.
 * @param {number} quantity - Dias a somar; negativo volta no tempo.
 * @returns {string} O dia resultante, AAAA-MM-DD.
 */
const addDays = (day, quantity) => {
  const date = getNoon(day);
  date.setDate(date.getDate() + quantity);
  return getLocalDate(date);
};

/**
 * As doze semanas do programa, contadas a partir do primeiro treino anotado: é
 * o que o app sabe, e é o que a tela vazia promete ("a sua semana começa no
 * primeiro treino anotado"). Sem treino nenhum não há semana 1, e o app não
 * inventa data de início.
 */
export const PROGRAM_WEEKS = 12;
/**
 * Semanas que a tela marca como marcos do programa: início, primeiro mês e fim.
 */
export const DEFAULT_MILESTONES = [1, 4, 12];

/**
 * Semanas do programa, contadas do primeiro treino fechado, cada uma com treino e dieta.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {ProgramWeeks|null} Semanas, semana atual e total; null sem treino fechado.
 */
export function getProgramWeeks(records, today = getLocalDate()) {
  const dates = records
    .filter((record) => record.type === "treino" && isSessionClosed(record) && record.date <= today)
    .map((record) => record.date)
    .sort();
  if (!dates.length) return null;
  const start = getWeekStart(dates[0]);
  /** @type {ProgramWeek[]} */
  const weeks = [];
  for (let i = 0; i < PROGRAM_WEEKS; i++) {
    const begin = addDays(start, i * 7);
    if (begin > today) break;
    const end = addDays(begin, 6);
    const last = end > today ? today : end;
    weeks.push({
      number: i + 1,
      begin,
      current: end >= today,
      workout: getWorkoutWeek(records, last),
      dieta: getDietWeek(records, last),
    });
  }
  return { begin: start, weeks, number: weeks.length, total: PROGRAM_WEEKS };
}

/**
 * O peso como tendência semanal: a média de cada semana com registro, nunca o dia isolado.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {number} [quantity=4] - Quantas semanas, as mais recentes.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {Array<{begin: string, days: number, average: number}>} Média de cada semana com pesagem, da mais antiga à mais nova.
 */
function getWeeklyWeights(records, quantity = 4, today = getLocalDate()) {
  /** @type {Map<string, {begin: string, soma: number, days: number}>} */
  const byWeek = new Map();
  for (const record of records) {
    if (record.type !== "peso" || record.date > today || record.kg == null) continue;
    const week = getWeekStart(record.date);
    const current = byWeek.get(week) || { begin: week, soma: 0, days: 0 };
    current.soma += record.kg;
    current.days += 1;
    byWeek.set(week, current);
  }
  return [...byWeek.values()]
    .sort((first, second) => first.begin.localeCompare(second.begin))
    .slice(-quantity)
    .map(({ begin: start, soma: sum, days }) => ({
      begin: start,
      days,
      average: sum / days,
    }));
}

/** Tolerância, em minutos, entre o levantar e a Âncora para o dia contar como na Âncora. */
const ANCHOR_TOLERANCE = 30;
/**
 * O relógio confirmado no registro é estável mesmo quando o aparelho muda de fuso.
 * @param {string|undefined} localTime - Horário local, AAAA-MM-DDTHH:MM.
 * @returns {number|null} Minutos desde a meia-noite, ou null sem horário.
 */
const getDayMinutes = (localTime) =>
  localTime && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(localTime)
    ? Number(localTime.slice(11, 13)) * 60 + Number(localTime.slice(14, 16))
    : null;

/**
 * Quantos dias úteis da semana o leitor levantou dentro da janela da Âncora.
 * A noite pela regularidade da Âncora: em quantos dias úteis desta semana o
 * leitor levantou dentro da janela. O protocolo fixa o horário e não declara
 * tolerância nenhuma, então a janela é leitura do app e aparece escrita na tela.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string|undefined} anchor - Âncora, HH:MM; sem ela, `naAncora` é null.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {AnchorRegularity} Noites, dias úteis, dias na Âncora, janela e tempo médio na cama.
 */
export function getAnchorRegularity(records, anchor, today = getLocalDate()) {
  const start = getWeekStart(today);
  const nights = filterByType(records, "sono").filter(
    (record) => record.date >= start && record.date <= today,
  );
  const byDay = new Map(nights.map((record) => [record.date, record]));
  const workdays = [0, 1, 2, 3, 4].map((i) => addDays(start, i)).filter((day) => day <= today);
  const target =
    anchor && /^\d{2}:\d{2}$/.test(anchor)
      ? Number(anchor.slice(0, 2)) * 60 + Number(anchor.slice(3, 5))
      : null;
  const onAnchor =
    target == null
      ? null
      : workdays.filter((day) => {
          const minutes = getDayMinutes(byDay.get(day)?.gotUp);
          return minutes != null && Math.abs(minutes - target) <= ANCHOR_TOLERANCE;
        }).length;
  const times = nights.map(getTimeInBed).filter((time) => time != null);
  return {
    nights: nights.length,
    useful: workdays.length,
    atAnchor: onAnchor,
    timeWindow: ANCHOR_TOLERANCE,
    timeInBed: times.length ? times.reduce((total, time) => total + time, 0) / times.length : null,
  };
}

/**
 * @param {number[]} values - Números a tirar a média.
 * @returns {number|null} Média; null para lista vazia, e não zero.
 */
const media = (values) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

/**
 * Os últimos 7 dias e os 7 de antes, cada protocolo na régua dele: na dieta, dias anotados, blocos por dia anotado e
 * dias na meta fotografada; na noite, noites anotadas, tempo na cama e como acordou. Média de nada é `null`, nunca
 * zero (REF-19): semana sem noite não é semana de sono zero.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {Performance} Janela atual e anterior de 7 dias, com dieta e sono.
 */
export function getPerformance(records, today = getLocalDate()) {
  /**
   * @param {string} until - Último dia da janela de 7 dias.
   * @returns {PerformanceWindow} Dieta e sono da janela.
   */
  const janela = (until) => {
    const from = addDays(until, -6);
    const days = getDietDays(records, from, until);
    const nights = filterByType(records, "sono").filter(
      (record) => record.date >= from && record.date <= until,
    );
    return {
      dieta: {
        days: days.length,
        blocks: media(days.map((day) => day.blocks)),
        onTarget: days.filter(isOnGoal).length,
      },
      sono: {
        nights: nights.length,
        timeInBed: media(nights.map(getTimeInBed).filter((time) => time != null)),
        feeling: media(nights.map((record) => record.feeling)),
      },
    };
  };
  return { current: janela(today), previous: janela(addDays(today, -7)) };
}

/** Faixa semanal de variação do peso, em kg: abaixo de 0,2 pede lanche reforçado; acima de 0,5, cortar o extra mais fácil. */
const WEIGHT_BAND = { min: 0.2, max: 0.5 };

/**
 * A Regra da Balança sobre a média de cada semana: lanche reforçado, corte ou manter.
 * A Regra da Balança (Dieta, sessão 03), sobre a média de cada semana: de 200 a 500 g a mais na última semana, nada
 * muda; duas semanas seguidas abaixo de 200 g pedem +1 lanche reforçado; duas acima de 500 g, cortar o extra mais
 * fácil. Semana sem pesagem quebra a leitura, e pesagem velha não vota: sem as duas últimas semanas, `null`.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {WeightRuleResult|null} Variação e veredito da última semana; null sem duas semanas de pesagem.
 */
export function getWeightRule(records, today = getLocalDate()) {
  const weeks = getWeeklyWeights(records, 3, today);
  if (weeks.length < 2 || weeks[weeks.length - 1].begin < addDays(getWeekStart(today), -7))
    return null;
  // As variações de semanas seguidas, da mais recente para trás.
  /** @type {number[]} */
  const variations = [];
  for (let i = weeks.length - 1; i > 0 && addDays(weeks[i - 1].begin, 7) === weeks[i].begin; i--)
    variations.unshift(weeks[i].average - weeks[i - 1].average);
  if (!variations.length) return null;
  const isTwo = variations.length === 2;
  const verdict =
    isTwo && variations.every((value) => value < WEIGHT_BAND.min)
      ? "snack"
      : isTwo && variations.every((value) => value > WEIGHT_BAND.max)
        ? "cut"
        : "keep";
  return { change: variations[variations.length - 1], verdict };
}

/**
 * A linha da tabela de metas (Dieta, sessão 03) para o peso: a do peso de referência mais perto; acima de 85 kg, a última.
 * @param {GoalRow[]|null|undefined} rows - Linhas da tabela de metas, por peso de referência.
 * @param {number|null|undefined} kg - Peso atual, em kg.
 * @returns {GoalRow|null} Linha da tabela mais perto do peso, ou null sem dado.
 */
export function getTableRow(rows, kg) {
  if (!rows?.length || kg == null) return null;
  return rows.reduce((closest, row) =>
    Math.abs(row.referenceWeightKg - kg) < Math.abs(closest.referenceWeightKg - kg) ? row : closest,
  );
}

/**
 * A meta de blocos que ficou para trás do peso: o protocolo manda recalibrar na tabela a cada 5 kg, e as linhas dela
 * andam de 5 em 5. Devolve a linha do peso atual quando a meta escolhida está fora dela.
 * @param {GoalRow[]|null|undefined} rows - Linhas da tabela de metas.
 * @param {number|null|undefined} kg - Peso atual, em kg.
 * @param {number|null|undefined} goal - Meta de blocos escolhida pelo leitor.
 * @returns {GoalRow|null} Linha do peso atual quando a meta saiu da faixa; senão null.
 */
export function recalibrate(rows, kg, goal) {
  const row = getTableRow(rows, kg);
  return row && goal != null && (goal < row.blocks.min || goal > row.blocks.max) ? row : null;
}

/**
 * O melhor de cada exercício na história anotada: a maior carga e, nela, mais repetições; sem carga (peso do corpo,
 * prancha), mais repetições ou segundos. Só treino concluído conta, como na semana. `before` é o recorde batido, e
 * `novo` marca o batido nos últimos 7 dias sobre um de outro dia: a primeira vez de um exercício não é recorde.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {PersonalRecord[]} Melhor marca de cada exercício, a mais nova primeiro.
 */
export function getPersonalRecords(records, today = getLocalDate()) {
  /** @type {Map<string, Omit<PersonalRecord, "name"|"isNew">>} */
  const bests = new Map();
  /** @type {Map<string, string>} */
  const names = new Map();
  /**
   * @param {LoggedSet} set - Série candidata.
   * @param {{load: number|null, reps: number}|undefined} current - Melhor até aqui.
   * @returns {boolean} true quando a série supera a melhor até aqui.
   */
  const isAbove = (set, current) =>
    !current ||
    (set.load ?? -1) > (current.load ?? -1) ||
    ((set.load ?? -1) === (current.load ?? -1) && set.reps > current.reps);
  const workouts = filterByType(records, "treino")
    .filter((record) => isSessionClosed(record) && record.date <= today)
    .sort(
      (first, second) =>
        first.date.localeCompare(second.date) ||
        (first.createdAt || "").localeCompare(second.createdAt || ""),
    );
  for (const record of workouts)
    for (const exercise of record.exercises || []) {
      const key = getExerciseKey(exercise.name);
      names.set(key, formatName(exercise.name));
      for (const set of getLoggedSets(exercise)) {
        const current = bests.get(key);
        if (!isAbove(set, current)) continue;
        const antes = current && current.date < record.date ? current : current?.before;
        bests.set(key, {
          load: set.load ?? null,
          reps: set.reps,
          unit: exercise.unit,
          date: record.date,
          before: antes && { load: antes.load, reps: antes.reps, date: antes.date },
        });
      }
    }
  const week = addDays(today, -6);
  return [...bests]
    .map(([key, best]) => ({
      name: names.get(key) ?? "",
      ...best,
      isNew: best.date >= week && Boolean(best.before),
    }))
    .sort(
      (first, second) =>
        second.date.localeCompare(first.date) || first.name.localeCompare(second.name, "pt-BR"),
    );
}

/**
 * O peso de cada semana, da primeira pesada até a atual (no máximo as doze do programa), com `null` na semana sem pesagem.
 * @param {UserRecord[]} records - Registros do documento.
 * @param {string} [today] - Dia de referência, AAAA-MM-DD; padrão, hoje.
 * @returns {WeightPoint[]} Média semanal do peso, com null nas semanas sem pesagem.
 */
export function getWeightCurve(records, today = getLocalDate()) {
  const weeks = getWeeklyWeights(records, PROGRAM_WEEKS, today);
  if (!weeks.length) return [];
  const averages = new Map(weeks.map((set) => [set.begin, set.average]));
  /** @type {string[]} */
  const starts = [];
  for (let start = weeks[0].begin; start <= getWeekStart(today); start = addDays(start, 7))
    starts.push(start);
  return starts
    .slice(-PROGRAM_WEEKS)
    .map((start) => ({ begin: start, average: averages.get(start) ?? null }));
}

/**
 * As medidas do corpo, em cm, anotadas junto do peso. Todas opcionais: a fita é do leitor, e o protocolo não pede nenhuma.
 * @type {Array<[keyof import("./records.js").BodyMeasures, string]>}
 */
export const BODY_MEASURES = [
  ["cintura", "Cintura"],
  ["quadril", "Quadril"],
  ["peito", "Peito"],
  ["braco", "Braço"],
  ["coxa", "Coxa"],
];

/**
 * A primeira e a última de cada medida anotada: o corpo contra ele mesmo, nunca contra outro.
 * @param {UserRecord[]} records - Registros do documento.
 * @returns {MeasureSummary[]} Primeira e última medida de cada campo anotado, com a contagem.
 */
export function getBodyMeasures(records) {
  const weights = filterByType(records, "peso")
    .filter((record) => record.medidas)
    .sort(
      (first, second) =>
        first.date.localeCompare(second.date) ||
        (first.createdAt || "").localeCompare(second.createdAt || ""),
    );
  return BODY_MEASURES.flatMap(([field, name]) => {
    const withField = weights.filter((record) => record.medidas?.[field] != null);
    if (!withField.length) return [];
    /**
     * @param {WeightRecord} record - Peso com a medida anotada.
     * @returns {{value: number, date: string}} Valor da medida e o dia.
     */
    const point = (record) => ({
      value: /** @type {number} */ (record.medidas?.[field]),
      date: record.date,
    });
    return [
      {
        field,
        name,
        first: point(withField[0]),
        last: point(withField[withField.length - 1]),
        times: withField.length,
      },
    ];
  });
}

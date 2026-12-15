/** Calendário local, instantes e relógios têm contratos distintos. */

/**
 * Formata um número com dois dígitos, com zero à esquerda.
 * @param {number} value - Número a formatar.
 * @returns {string} Dois dígitos, com zero à esquerda.
 */
export const padTwoDigits = (value) => String(value).padStart(2, "0");
/**
 * Dia de calendário local, no formato AAAA-MM-DD.
 * @param {Date} [date] - Instante a converter; padrão é agora.
 * @returns {string} Dia local em AAAA-MM-DD.
 */
export const getLocalDate = (date = new Date()) =>
  date.getFullYear() + "-" + padTwoDigits(date.getMonth() + 1) + "-" + padTwoDigits(date.getDate());
/**
 * Fuso horário do aparelho, como o navegador o conhece.
 * @returns {string} Nome IANA do fuso, por exemplo America/Sao_Paulo.
 */
export const getLocalTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
/**
 * Meio-dia local do dia, para o fuso não empurrar a data para o dia anterior ou seguinte.
 * @param {string} day - Dia em AAAA-MM-DD.
 * @returns {Date} Instante do meio-dia local.
 */
export const getNoon = (day) => new Date(day + "T12:00:00");
/**
 * Conferência em UTC para aceitar só dias existentes, independentemente do fuso.
 * @param {unknown} day - Texto a conferir.
 * @returns {day is string} true quando é uma data de calendário real.
 */
export function isValidDate(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T12:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === day;
}
/**
 * Instante local no formato AAAA-MM-DDTHH:MM.
 * @param {Date} date - Instante a converter.
 * @returns {string} Data e relógio locais, separados por T.
 */
export const getLocalDateTime = (date) => getLocalDate(date) + "T" + getLocalClock(date);
/**
 * Relógio local no formato HH:MM.
 * @param {Date} date - Instante a converter.
 * @returns {string} Horas e minutos locais.
 */
export const getLocalClock = (date) =>
  padTwoDigits(date.getHours()) + ":" + padTwoDigits(date.getMinutes());
/**
 * As casas do mês `AAAA-MM`, de segunda a domingo: `null` é casa antes do dia 1.
 * @param {string} month - Mês em AAAA-MM.
 * @returns {Array<string|null>} Casas da semana, de segunda a domingo; null é casa antes do dia 1.
 */
export function getMonthGrid(month) {
  const firstDay = getNoon(month + "-01");
  const totalDays = new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0).getDate();
  return [
    ...Array((firstDay.getDay() + 6) % 7).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => month + "-" + padTwoDigits(i + 1)),
  ];
}

/**
 * Soma meses a um mês, sem sair do calendário local.
 * @param {string} month - Mês em AAAA-MM.
 * @param {number} amount - Meses a somar; negativo volta no tempo.
 * @returns {string} Mês resultante em AAAA-MM.
 */
export const addMonths = (month, amount) => {
  const date = getNoon(month + "-01");
  date.setMonth(date.getMonth() + amount);
  return getLocalDate(date).slice(0, 7);
};

/**
 * Dia de calendário real, até hoje: o que a rota aceita como data de um registro.
 * @param {string} day - Dia em AAAA-MM-DD.
 * @returns {boolean} true quando é um dia real que já chegou (até hoje).
 */
export const isPastDay = (day) => isValidDate(day) && day <= getLocalDate();

/**
 * Os últimos dias até um dia final, em ordem crescente.
 * @param {number} [amount=7] - Quantos dias.
 * @param {string} [end] - Último dia em AAAA-MM-DD; padrão é hoje.
 * @returns {string[]} Dias em AAAA-MM-DD, do mais antigo ao último.
 */
export function getPeriodDays(amount = 7, end = getLocalDate()) {
  const last = getNoon(end);
  return Array.from({ length: amount }, (_, i) => {
    const day = new Date(last);
    day.setDate(day.getDate() - amount + i + 1);
    return getLocalDate(day);
  });
}

/**
 * Semana começa na segunda; domingo pertence à semana que começou antes.
 * @param {string} [day] - Dia em AAAA-MM-DD; padrão é hoje.
 * @returns {string} Segunda-feira da semana, em AAAA-MM-DD.
 */
export function getWeekStart(day = getLocalDate()) {
  const date = getNoon(day);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return getLocalDate(date);
}

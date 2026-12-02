/**
 * Campo vazio é explícito: null em medidas opcionais, zero em macros, NaN em quantidades.
 * @template [T=number]
 * @param {unknown} text - Texto digitado.
 * @param {T} [emptyValue=NaN] - Valor devolvido quando o campo está vazio; sem ele, NaN.
 * @returns {number|T} Número, com vírgula aceita como decimal, ou `emptyValue` quando o campo está vazio.
 */
export function parseDecimal(text, emptyValue) {
  const value = String(text ?? "").trim();
  return value === ""
    ? emptyValue === undefined
      ? NaN
      : emptyValue
    : Number(value.replace(",", "."));
}

/**
 * Número seguido da palavra no singular ou no plural.
 * @param {number} count - Quantidade.
 * @param {string} singular - Palavra para um.
 * @param {string} pluralForm - Palavra para os demais valores.
 * @returns {string} Quantidade e palavra, separados por espaço.
 */
export const pluralize = (count, singular, pluralForm) =>
  count + " " + (count === 1 ? singular : pluralForm);

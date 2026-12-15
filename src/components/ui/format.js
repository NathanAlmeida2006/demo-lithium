/** Como número, data e endereço aparecem na tela. Um lugar só, para o app inteiro falar igual. */
import { getNoon } from "../../domain/calendar.js";

/**
 * `buildLink("trilha", pilar, sessao)` vira `#/trilha/<pilar>/<sessao>`; partes vazias somem. Cada parte é codificada:
 * um id com barra continua sendo um trecho só.
 * @param {...(string|undefined|null|false)} parts - Partes do endereço, na ordem.
 * @returns {string} Endereço de rota com `#/` na frente.
 */
export const buildLink = (...parts) =>
  "#/" + parts.flatMap((part) => (part ? [encodeURIComponent(part)] : [])).join("/");

/**
 * Valor ausente vira hífen, e nunca "Sem registro": ausência escrita em destaque é o defeito que a REF-19 proíbe.
 * @param {number|null|undefined} value - Número a mostrar.
 * @param {number} [decimals=0] - Casas decimais no máximo.
 * @returns {string} Número no formato pt-BR, ou "-" quando ausente.
 */
export const formatNumber = (value, decimals = 0) =>
  value == null ? "-" : value.toLocaleString("pt-BR", { maximumFractionDigits: decimals });

export { pluralize } from "../../domain/numbers.js";

/**
 * `2026-09-14` vira `14/09/2026`. Meio-dia, para o fuso não puxar a data para ontem.
 * @param {string} date - Data no formato `AAAA-MM-DD`.
 * @returns {string} Data no formato `DD/MM/AAAA`.
 */
export const formatDate = (date) => getNoon(date).toLocaleDateString("pt-BR");

export { padTwoDigits } from "../../domain/calendar.js";

/**
 * O peso usa a balança, a mesma da Hoje; os outros tipos têm ícone com o próprio nome.
 * @param {string} type - Tipo de registro (`treino`, `sono`, `dieta`, `peso`).
 * @returns {string} Nome do ícone da barra.
 */
export const getTypeIcon = (type) => (type === "peso" ? "scale" : type);

/**
 * O que falta para uma sessão fechada abrir (`getMissingRequirements`, em domain/progress.js), numa frase só, igual no mapa e no aviso.
 * @param {object} missing - Pendências da sessão.
 * @param {{name: string}} [missing.read] - Trecho a ler antes, se faltar.
 * @param {number} [missing.workouts] - Treinos que ainda faltam, se houver.
 * @returns {string} Frase pronta para a tela.
 */
export const describeMissingRequirements = ({ read, workouts }) =>
  "Abre depois de " +
  [
    read && "ler “" + read.name + "”",
    workouts && "mais " + workouts + (workouts === 1 ? " treino" : " treinos"),
  ]
    .filter(Boolean)
    .join(" e de ") +
  ".";

/**
 * A diferença para os 7 dias de antes; sem número de antes, não há seta.
 * @param {number} now - Valor de agora.
 * @param {number|null|undefined} before - Valor de antes; ausente devolve `null`.
 * @param {number} decimals - Casas decimais para arredondar a diferença.
 * @param {string} [unit=""] - Unidade colada ao número.
 * @returns {{sign: string, text: string}|null} O sinal (`=`, `▲` ou `▼`) e o texto, ou `null` sem comparação.
 */
export const formatDifference = (now, before, decimals, unit = "") => {
  if (before == null) return null;
  const diff = Math.round((now - before) * 10 ** decimals) / 10 ** decimals;
  return diff === 0
    ? { sign: "=", text: "igual" }
    : {
        sign: diff > 0 ? "▲" : "▼",
        text: (diff > 0 ? "+" : "−") + formatNumber(Math.abs(diff), decimals) + unit,
      };
};

/**
 * O título em duas linhas para o cartaz, cortado na palavra mais perto do meio; uma palavra só fica numa linha.
 * @param {string} name - Título completo.
 * @returns {string[]} Uma ou duas linhas.
 */
export function splitInTwoLines(name) {
  const words = name.split(" ");
  if (words.length < 2) return [name];
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

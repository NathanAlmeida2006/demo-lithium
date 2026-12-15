import { getSessionKey } from "../../domain/progress.js";

/**
 * Carregadores dinâmicos do cartaz de cada protocolo, pelo id do pilar. Cada um baixa o chunk do protocolo na primeira sessão dele que abre.
 * @type {Record<"hipertrofia"|"dieta"|"sono", () => Promise<object>>}
 */
export const POSTER_LOADERS = {
  hipertrofia: () => import("./poster-hipertrofia.js"),
  dieta: () => import("./poster-dieta.js"),
  sono: () => import("./poster-sono.js"),
};
/**
 * @typedef {"feature"|"article"|"guide"|"data"|"plate"|"impact"} PosterLayout
 */
/**
 * Na demo só a Abertura (a sessão 00) de cada protocolo abre. Cada edição guarda o módulo e a composição de cada página na ordem de leitura.
 * A sequência também dá a contagem para o índice enquanto as peças carregam.
 * @type {Record<string, [string, PosterLayout[]]>}
 */
export const POSTERS = {
  "sono:s00-abertura": [
    "n00",
    ["feature", "impact", "article", "impact", "guide", "guide", "article", "impact", "impact"],
  ],
  "dieta:s00-abertura": [
    "d00",
    [
      "feature",
      "guide",
      "guide",
      "guide",
      "guide",
      "guide",
      "impact",
      "guide",
      "article",
      "impact",
    ],
  ],
  "hipertrofia:s00-abertura": [
    "s00",
    ["feature", "guide", "guide", "guide", "impact", "impact", "article"],
  ],
};
/**
 * Diz se a sessão faz parte do catálogo de edições, sem baixar o módulo.
 * @param {string} pillar - Id do pilar: `hipertrofia`, `dieta` ou `sono`.
 * @param {string} id - Id da sessão, como no catálogo.
 * @returns {boolean} `true` quando a sessão abre como cartaz.
 */
export const isPoster = (pillar, id) => getSessionKey(pillar, id) in POSTERS;

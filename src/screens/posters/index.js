import { getSessionKey } from "../../domain/progress.js";

/**
 * As sessões que são cartaz (`screens/posters/`): as páginas na ordem do PDF ou do resumo, em vez da leitura cortada pela Regra dos 5,
 * desenhadas como uma revista antiga: fundo --void, osso e o acento do protocolo, nas fontes do app (Secundária e Terciária).
 * Abre na capa de sempre (o cartaz com o modelo 3D ao fundo). Cada página é um cartão de 9:16 (`styles/poster.css`, medidas em `cqw`).
 * Depois da última vem só o fecho, que não está nas páginas: é onde a sessão se conclui. Cada módulo exporta `buildPages(goTo, pillar)` e
 * `BACKGROUNDS` (o campo animado de cada página, pelo número dela).
 *
 * Os módulos não vêm no chunk principal: cada protocolo é um chunk (`poster-<pilar>.js`), baixado na primeira
 * sessão que abre. Aqui ficam o nome do módulo e a quantidade de páginas, só das sessões 00 e 01.
 */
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
 * Cada sessão em cartaz, pela chave `pilar:id-da-sessão`, com o nome do módulo do protocolo (`n00`, `d03`...) e o número de páginas do cartaz.
 * As chaves são ids de sessão e os nomes dos módulos são contrato com os arquivos s00, s01, d00, d01, n00 e n01.
 * @type {Record<string, [string, number]>}
 */
export const POSTERS = {
  "sono:s00-abertura": ["n00", 9],
  "sono:s01-primeira-vitoria": ["n01", 7],
  "dieta:s00-abertura": ["d00", 10],
  "dieta:s01-primeira-vitoria": ["d01", 8],
  "hipertrofia:s00-abertura": ["s00", 9],
  "hipertrofia:s01-primeira-vitoria": ["s01", 14],
};
/**
 * Diz se a sessão é cartaz, sem baixar o módulo: a conta vem da tabela `POSTERS`.
 * @param {string} pillar - Id do pilar: `hipertrofia`, `dieta` ou `sono`.
 * @param {string} id - Id da sessão, como no catálogo.
 * @returns {boolean} `true` quando a sessão abre como cartaz.
 */
export const isPoster = (pillar, id) => getSessionKey(pillar, id) in POSTERS;

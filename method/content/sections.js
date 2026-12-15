import { CONFIG } from "../infra/config.js";
import { getPublishableTestimonials } from "../infra/validation.js";

/**
 * @typedef Section Seção da página.
 * @property {string} id - Id estável, o mesmo do `id` no DOM.
 * @property {string} label - Nome mostrado no índice.
 * @property {boolean} isPresent - `false` retira a seção da página.
 * @property {boolean} [outOfIndex] - `true` tira a seção do menu e do contador.
 */

/**
 * Ordem das seções no menu e no contador.
 * @type {Section[]}
 */
const SECTIONS = [
  { id: "inicio", label: "Dobra", isPresent: true },
  { id: "espelho", label: "Espelho", isPresent: true },
  { id: "espectro", label: "Espectro", isPresent: true, outOfIndex: true },
  {
    id: "social-vibe",
    label: "Social Vibe",
    isPresent: true,
    outOfIndex: true,
  },
  { id: "o-que-e", label: "O que é", isPresent: true },
  {
    id: "prova-social",
    label: "Prova",
    isPresent: getPublishableTestimonials(CONFIG.testimonials).length > 0,
    outOfIndex: true,
  },
  {
    id: "mapa",
    label: "Mapa do caminho",
    isPresent: CONFIG.sections.mapa.active,
  },
  { id: "objecoes", label: "Objeções", isPresent: true },
  { id: "oferta", label: "Oferta", isPresent: true },
  { id: "fechamento", label: "Fechamento", isPresent: true },
  {
    id: "rodape-legal",
    label: "Rodapé legal",
    isPresent: true,
    outOfIndex: true,
  },
];

/** @type {Record<string, Section>} */
export const SECTIONS_BY_ID = Object.fromEntries(SECTIONS.map((section) => [section.id, section]));
/** @type {string[]} */
export const INDEX_SECTION_IDS = SECTIONS.filter(
  ({ isPresent, outOfIndex }) => isPresent && !outOfIndex,
).map(({ id }) => id);

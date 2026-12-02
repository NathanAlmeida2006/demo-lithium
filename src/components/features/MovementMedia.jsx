import {
  EXERCISE_CATEGORIES,
  getExerciseImages,
  getPatternImages,
} from "../../content/exercises.js";
import { SeamlessImage } from "../ui/SeamlessImage.jsx";
import { isMotionReduced } from "../../sensory/tokens.js";

/**
 * A imagem do exercício na ficha: a do próprio exercício (`getExerciseImages`) quando o catálogo tem, e a imagem de
 * execução do padrão de movimento (`getPatternImages`, as mesmas de Exercícios) quando não tem: o guia diz de qual padrão
 * ele é. A miniatura é a primeira imagem. O herói, do exercício aberto, alterna a posição inicial e a final (a CSS,
 * parada com movimento reduzido).
 * @param {object} props
 * @param {string} props.guide - Guia do padrão de movimento (`guide` do catálogo de categorias).
 * @param {string} props.exerciseId - Id do exercício no catálogo de imagens.
 * @param {boolean} [props.isHero=false] - Herói do exercício aberto: alterna as posições e põe o vídeo do padrão.
 * @param {import("react").ReactNode} [props.children] - Conteúdo sobreposto à mídia.
 * @returns {import("react").JSX.Element|null} A mídia, ou nada quando o guia não é de nenhum padrão.
 */
export function MovementMedia({ guide, exerciseId, isHero = false, children }) {
  const pattern = EXERCISE_CATEGORIES.find((category) => category.guide === guide);
  if (!pattern) return null;
  const own = getExerciseImages(exerciseId);
  const [start, end] = own.length ? own : getPatternImages(pattern);
  return (
    <span
      className={isHero ? "exercise-media exercise-media-hero" : "exercise-media"}
      data-padrao={pattern.id}
      data-imagem="true"
      aria-hidden="true"
    >
      <SeamlessImage src={start} decoding="async" />
      {isHero && end && !isMotionReduced() && (
        <SeamlessImage className="exercise-media-end" src={end} decoding="async" />
      )}
      {isHero && <span className="exercise-media-standard">{pattern.short || pattern.name}</span>}
      {children}
    </span>
  );
}

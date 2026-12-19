import {
  EXERCISE_CATEGORIES,
  getExerciseImages,
  getFullImage,
  getPatternImages,
} from "../../content/exercises.js";
import { isEmbedded } from "../../lib/embed.ts";

/**
 * Mostra só a pose inicial na miniatura e carrega as poses em alta resolução ao ampliar. Embutida na landing, a foto
 * ampliada é baixa (demo.css) e a leve basta: quem só vê a animação não baixa as duas nítidas.
 * @param {{guide: string, exerciseId: string, isOpen: boolean}} props
 * @returns {import("react").JSX.Element|null}
 */
export function MovementMedia({ guide, exerciseId, isOpen }) {
  const exerciseImages = getExerciseImages(exerciseId);
  const pattern = EXERCISE_CATEGORIES.find((category) => category.guide === guide);
  const images = exerciseImages.length ? exerciseImages : pattern ? getPatternImages(pattern) : [];
  if (!images.length) return null;

  const visibleImages = isOpen ? images : images.slice(0, 1);
  return (
    <span className="exercise-media" aria-hidden="true">
      {visibleImages.map((src) => (
        <img
          key={src}
          src={src}
          srcSet={isOpen && !isEmbedded ? getFullImage(src) : undefined}
          // A leve (~25 KB) fica de fundo enquanto a nítida (~400 KB) baixa: a prévia aparece na hora, como no `PhotoFrame`.
          style={isOpen ? { backgroundImage: "url(" + src + ")" } : undefined}
          onError={(event) => event.currentTarget.removeAttribute("srcset")}
          alt=""
          decoding={isOpen ? "async" : "sync"}
        />
      ))}
    </span>
  );
}

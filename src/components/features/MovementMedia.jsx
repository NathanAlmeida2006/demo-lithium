import {
  EXERCISE_CATEGORIES,
  getExerciseImages,
  getPatternImages,
} from "../../content/exercises.js";
import { SeamlessImage } from "../ui/SeamlessImage.jsx";

/**
 * Miniatura na ficha. Se faltar a ilustração do próprio exercício, usa a do padrão.
 * @param {{guide: string, exerciseId: string}} props
 */
export function MovementMedia({ guide, exerciseId }) {
  const pattern = EXERCISE_CATEGORIES.find((category) => category.guide === guide);
  if (!pattern) return null;
  const [image] = getExerciseImages(exerciseId);
  return (
    <span className="exercise-media" aria-hidden="true">
      <SeamlessImage src={image || getPatternImages(pattern)[0]} decoding="async" />
    </span>
  );
}

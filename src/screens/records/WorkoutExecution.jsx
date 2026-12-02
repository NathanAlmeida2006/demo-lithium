import { useState } from "react";
import { getExerciseImages } from "../../content/exercises.js";
import { getWorkoutCue } from "../../content/workout-cues.js";
import { PROTOCOL } from "../../domain/workout.js";
import { PhotoFrame } from "../../components/features/ExercisePhoto.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { Icon } from "../../components/ui/Icon.jsx";

const POSITIONS = ["Início", "Fim"];

/** @param {{movement: import("../../domain/workout.js").Movement, guide: string, onClose: () => void}} props */
export function WorkoutExecution({ movement, guide, onClose }) {
  const [position, setPosition] = useState(0);
  const images = getExerciseImages(movement.exerciseId);

  return (
    <Dialog title={movement.name} onClose={onClose} isFullscreen>
      <div className="workout-execution">
        <p className="workout-execution-cue">{getWorkoutCue(movement.exerciseId)}</p>
        <div className="workout-execution-media">
          {images.length > 0 ? (
            <PhotoFrame
              images={images}
              movement={movement}
              className="exercise-photo workout-execution-photo"
              activePosition={position}
            />
          ) : (
            <p className="workout-execution-empty copy-secondary">
              A ilustração deste exercício ainda não está disponível.
            </p>
          )}
          {images.length > 1 && (
            <div
              className="workout-execution-positions"
              role="group"
              aria-label="Posição do movimento"
            >
              {POSITIONS.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={position === index}
                  onClick={() => setPosition(index)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
        <a
          className="button secondary workout-execution-guide"
          href={"#/kit/" + PROTOCOL + "/" + guide}
        >
          Guia completo do movimento <Icon name="seta" size={16} />
        </a>
      </div>
    </Dialog>
  );
}

import { useState } from "react";
import { getExerciseImages } from "../../content/exercises.js";
import { PROTOCOL } from "../../domain/workout.js";
import { PhotoFrame } from "../../components/features/ExercisePhoto.jsx";
import { ExerciseInstructions } from "../../components/features/ExerciseInstructions.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import { useContent } from "../../components/ui/useContent.js";
import { ContentState } from "../../components/ui/ModuleText.jsx";

const POSITIONS = ["Início", "Fim"];

/** @param {{movement: import("../../domain/workout.js").Movement, guide: string, onClose: () => void}} props */
export function WorkoutExecution({ movement, guide, onClose }) {
  const [position, setPosition] = useState(0);
  const images = getExerciseImages(movement.exerciseId);
  const loadState = useContent(PROTOCOL);

  return (
    <Dialog title={movement.name} onClose={onClose} isFullscreen>
      <div className="workout-execution">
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
        <div className="workout-execution-instructions">
          <ExerciseInstructions
            content={loadState.content}
            guideId={guide}
            exerciseId={movement.exerciseId}
            showPatternGuide
          />
          <ContentState loadState={loadState} />
          <a className="button secondary" href={"#/kit/" + PROTOCOL + "/" + guide}>
            Guia completo do movimento <Icon name="seta" size={16} />
          </a>
        </div>
      </div>
    </Dialog>
  );
}

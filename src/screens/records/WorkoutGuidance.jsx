import { useId, useState } from "react";
import { Icon } from "../../components/ui/Icon.jsx";

const RULES = [
  "Faça 2 séries por exercício.",
  "Reps no topo da faixa.",
  "Segundos no piso da faixa.",
  "Use cargas conservadoras.",
  "Deixe 3 reps no tanque.",
];

/** @param {{phase: import("../../domain/workout.js").PlanPhase}} props */
export function WorkoutGuidance({ phase }) {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="workout-guidance" data-aberto={isOpen}>
      <button
        type="button"
        className="workout-guidance-trigger"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="workout-guidance-heading">
          Como treinar nesta fase
          <small>
            Fase {phase.id} · {phase.name}
          </small>
        </span>
        <span className="workout-guidance-toggle" aria-hidden="true">
          <Icon name="descer" size={18} />
        </span>
      </button>
      <div className="workout-guidance-panel" id={panelId} inert={!isOpen} aria-hidden={!isOpen}>
        <div>
          <div className="workout-guidance-body">
            <p className="workout-guidance-weeks">
              Semanas {phase.weeks.begin} a {phase.weeks.end}
            </p>
            <p className="workout-guidance-goal">
              <strong>Objetivo</strong>
              Técnica sólida e registro inicial.
            </p>
            <ul>
              {RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

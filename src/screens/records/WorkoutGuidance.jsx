import { useId, useState } from "react";
import { Icon } from "../../components/ui/Icon.jsx";

/** @type {Partial<Record<number, {goal?: string, rules: string[]}>>} */
const PHASE_GUIDANCE = {
  1: {
    goal: "Técnica sólida e registro inicial.",
    rules: [
      "Faça 2 séries por exercício.",
      "Reps no topo da faixa.",
      "Segundos no piso da faixa.",
      "Use cargas conservadoras.",
      "Deixe 3 reps no tanque.",
    ],
  },
  2: {
    rules: [
      "Faça 3 séries por exercício.",
      "Use toda a faixa de reps.",
      "Deixe 1 a 2 reps no tanque.",
      "A Regra do 12 orienta a carga.",
    ],
  },
  3: {
    rules: [
      "Mantenha as 3 séries e a faixa.",
      "Siga a Regra do 12.",
      "Goblet → agachamento na barra.",
      "Troque o supino máquina no C.",
      "Faça supino reto com barra.",
    ],
  },
};

/** @param {{phase: import("../../domain/workout.js").PlanPhase}} props */
export function WorkoutGuidance({ phase }) {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const guidance = PHASE_GUIDANCE[phase.id];
  const rules = guidance?.rules ?? phase.rule.split(/(?<=\.)\s+/).filter(Boolean);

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
            {guidance?.goal && (
              <p className="workout-guidance-goal">
                <strong>Objetivo</strong>
                {guidance.goal}
              </p>
            )}
            <ul>
              {rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

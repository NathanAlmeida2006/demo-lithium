import { CommonMistake, ExecutionSteps } from "../ui/ExecutionSteps.jsx";
import { InlineText, ModuleText } from "../ui/ModuleText.jsx";

/**
 * @typedef {{id: string, title?: string, text?: string, executions?: Record<string, {steps?: {title: string, text: string}[], error?: string|null, fix?: string|null}>}} ExerciseGuide
 */

/**
 * As orientações do exercício vêm do mesmo guia para a ficha e para a aba Exercícios.
 * @param {{content: object|null, guideId: string, exerciseId: string, showPatternGuide?: boolean}} props
 */
export function ExerciseInstructions({ content, guideId, exerciseId, showPatternGuide = false }) {
  const guide = /** @type {{sessions: {modules: ExerciseGuide[]}[]}|null} */ (content)?.sessions
    .flatMap((session) => session.modules)
    .find((moduleItem) => moduleItem.id === guideId);
  const { steps = [], error, fix } = guide?.executions?.[exerciseId] ?? {};

  return (
    <>
      {steps.length > 0 && (
        <ExecutionSteps
          label="Como fazer"
          steps={steps.map((step, index) => ({
            stepKey: index,
            title: step.title,
            text: <InlineText text={step.text} />,
          }))}
        />
      )}
      {showPatternGuide &&
        content &&
        steps.length === 0 &&
        (guide?.text ? (
          <section className="exercise-guide">
            <h3>Guia do padrão{guide.title ? " · " + guide.title : ""}</h3>
            <ModuleText text={guide.text} />
          </section>
        ) : (
          <p className="copy-secondary">
            Confira o guia completo para ver as orientações do padrão.
          </p>
        ))}
      {error && (
        <CommonMistake>
          <p className="overtitle">(erro comum)</p>
          <p>
            <InlineText text={error} />
          </p>
          {fix && (
            <p className="text-silver">
              <strong>Corrija:</strong> <InlineText text={fix} />
            </p>
          )}
        </CommonMistake>
      )}
    </>
  );
}

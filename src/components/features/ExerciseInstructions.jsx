import { CommonMistake, ExecutionSteps } from "../ui/ExecutionSteps.jsx";
import { InlineText } from "../ui/ModuleText.jsx";

/**
 * @typedef {{id: string, executions?: Record<string, {steps?: {title: string, text: string}[], error?: string|null, fix?: string|null}>}} ExerciseGuide
 */

/**
 * Os passos detalhados da aba Exercícios vêm do guia do padrão.
 * @param {{content: object|null, guideId: string, exerciseId: string}} props
 */
export function ExerciseInstructions({ content, guideId, exerciseId }) {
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

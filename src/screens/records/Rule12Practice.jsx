import { useState } from "react";
import { answerPractice } from "../../data/infra/repository.ts";
import { useContent } from "../../components/ui/useContent.js";
import { countRule12Hits, getRule12Context } from "../../domain/rule12.js";
import { Question } from "../../components/features/Question.jsx";
import { formatNumber } from "../../components/ui/format.js";
import { LockedButton } from "../../demo/LockedButton.tsx";

/** @typedef {import("../../domain/records.js").UserRecord} UserRecord */
/** @typedef {import("../../domain/workout.js").WorkoutPlan} WorkoutPlan */
/**
 * Texto editorial da prática (`practiceRecord` do conteúdo): a pergunta (ReaderQuestion) mais o que a tela lê além dela.
 * Não há typedef no domínio para isso; a parte da pergunta vem do componente Question.
 * @typedef {import("../../components/features/Question.jsx").ReaderQuestion & {confirmation: string, feedbackItems: Record<string, string>}} Rule12Editorial
 */

/**
 * A pergunta usa o treino confirmado; carga e ficha nunca são alteradas por ela.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {string} props.recordId - Id do treino confirmado em que a pergunta se apoia.
 * @returns {import("react").JSX.Element|null} A pergunta da Regra do 12, ou nada quando o treino não tem o que perguntar.
 */
export function Rule12Practice({ userData, recordId }) {
  // `content` chega como `object|null` de useContent; aqui só se lê o plano e o texto editorial.
  const { content: rawContent } = useContent("hipertrofia");
  const content = /** @type {{plan?: WorkoutPlan, practiceRecord?: Rule12Editorial}|null} */ (
    rawContent
  );
  const [isConfirmed, setIsConfirmed] = useState(false);
  const record = userData?.records.find((entry) => entry.id === recordId);
  const context = getRule12Context(record, userData?.records || [], content?.plan);
  const editorial = content?.practiceRecord;
  if (!context || !editorial) return null;
  // Com contexto, o treino existe: getRule12Context só devolve contexto para um registro de treino.
  const answered = userData.rule12Practice?.find(
    (entry) => entry.recordId === /** @type {UserRecord} */ (record).id,
  );
  const hasMastered = countRule12Hits(userData) >= 3;
  const item = {
    ...editorial,
    scenario:
      context.name +
      ": " +
      context.reps.join(", ") +
      " repetições, com " +
      formatNumber(context.load, 2) +
      " kg. Topo da faixa: " +
      context.top +
      ".",
    correct: context.decision,
    feedback: editorial.feedbackItems[context.decision],
  };
  /** @param {boolean} isCorrect */
  const handleCheck = (isCorrect) => answerPractice(recordId, isCorrect);
  return (
    <section className="panel" aria-label="Regra do 12 no registro" data-pratica-regra12>
      <h2>Regra do 12</h2>
      <p>{item.scenario}</p>
      {answered || hasMastered ? (
        <p role="status">
          {answered && (answered.correct ? "Isso mesmo. " : "Veja o critério. ")}
          {context.decision === "raise"
            ? "Regra do 12: todas as séries com técnica e 1 a 2 repetições de sobra? Sobe no menor salto."
            : "Regra do 12: repete o peso até completar o topo da faixa em todas as séries, com técnica e margem de esforço."}
        </p>
      ) : (
        <>
          <label className="option">
            <input
              type="checkbox"
              checked={isConfirmed}
              onChange={(event) => setIsConfirmed(event.target.checked)}
            />
            <span>{editorial.confirmation}</span>
          </label>
          {isConfirmed && (
            <Question
              item={item}
              shouldShowScenario={false}
              onCheckAnswer={
                /** @type {(isCorrect: boolean) => Promise<void>} */ (
                  /** @type {unknown} */ (handleCheck)
                )
              }
            />
          )}
        </>
      )}
      <LockedButton feature="kit">Reler a Regra do 12</LockedButton>
    </section>
  );
}

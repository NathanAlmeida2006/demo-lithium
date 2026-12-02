import { useId, useState } from "react";
import { LockedButton } from "../../demo/LockedButton.tsx";

/**
 * Item de decisão do conteúdo editorial: as chaves do JSON de `src/content` que a pergunta usa.
 * @typedef {object} ReaderQuestion
 * @property {string} id
 * @property {string} [scenario] - Cenário acima da pergunta.
 * @property {string} question
 * @property {{id: string, text: string}[]} options - Alternativas, na ordem da base.
 * @property {string} correct - Id da alternativa certa.
 * @property {string} feedback - Explicação mostrada depois de conferir.
 * @property {{part: string}} origin - Trecho a reler.
 */

/**
 * Apresenta o item editorial. Alternativas, ordem e explicação vêm da base.
 * @param {object} props
 * @param {ReaderQuestion} props.item - Item editorial de decisão.
 * @param {(isCorrect: boolean) => Promise<void>} [props.onCheckAnswer] - Chamado ao conferir a resposta; pode falhar, e a mensagem do erro vai para a tela.
 * @param {boolean} [props.shouldShowScenario=true] - Mostra o cenário acima da pergunta.
 * @returns {import("react").JSX.Element} A pergunta com as alternativas.
 */
export function Question({ item, onCheckAnswer, shouldShowScenario = true }) {
  const groupName = useId();
  const [answer, setAnswer] = useState(/** @type {string|null} */ (null));
  const [isChecked, setIsChecked] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const isCorrect = answer === item.correct;
  /** @param {string} id */
  function handleChoose(id) {
    setAnswer(id);
    setIsChecked(false);
  }
  async function handleCheck() {
    setError("");
    setIsProcessing(true);
    try {
      await onCheckAnswer?.(isCorrect);
      setIsChecked(true);
    } catch (error) {
      setError(/** @type {Error} */ (error).message);
    } finally {
      setIsProcessing(false);
    }
  }
  return (
    <section className="question" data-item={item.id} aria-label="Decisão da leitura">
      <p className="overtitle">NA SUA ROTINA</p>
      {shouldShowScenario && <p>{item.scenario}</p>}
      <fieldset className="review">
        <legend>{item.question}</legend>
        {item.options.map((option) => (
          <label className={"option " + (answer === option.id ? "selected" : "")} key={option.id}>
            <input
              type="radio"
              name={groupName}
              value={option.id}
              checked={answer === option.id}
              onChange={() => handleChoose(option.id)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="button secondary"
        disabled={answer === null || isChecked || isProcessing}
        onClick={handleCheck}
      >
        {isProcessing ? "Salvando…" : "Conferir resposta"}
      </button>
      {error && <p role="alert">{error}</p>}
      {isChecked && (
        <div className={isCorrect ? "return-correct" : "notice"} role="status">
          <p>
            {isCorrect ? "Isso mesmo. " : "Veja o critério. "}
            {item.feedback}
          </p>
          <LockedButton feature="kit">Reler: {item.origin.part}</LockedButton>
        </div>
      )}
    </section>
  );
}

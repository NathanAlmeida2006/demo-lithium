import { useId, useState } from "react";
import { parseDecimal } from "../../domain/numbers.js";
import { Icon } from "./Icon.jsx";

/**
 * Ajuste por toque, com o teclado numérico como alternativa. Nada aqui é obrigatório.
 * @param {object} props
 * @param {string} props.label - Rótulo do campo; em minúsculas, também nomeia os botões ("Aumentar ...").
 * @param {string} [props.hint] - Dica curta, mostrada acima do campo.
 * @param {number|null} props.value - Valor atual; `null` desabilita o botão de diminuir.
 * @param {number} props.step - Quanto cada toque soma ou tira.
 * @param {number} props.min - Piso: o botão de diminuir fica desabilitado nele.
 * @param {(value: number) => string} [props.formatValue] - Formatação do número ao abrir e ajustar o campo.
 * @param {string} [props.emptyText=""] - Texto de fundo do campo quando não há valor.
 * @param {(delta: number) => void} props.onAdjust - Chamado com `-step` ou `step` ao tocar.
 * @param {(text: string) => void} props.onType - Chamado com o texto digitado no campo.
 * @returns {import("react").JSX.Element} O campo com os dois botões.
 */
export function NumberStepper({
  label,
  hint,
  value,
  step,
  min,
  emptyText = "",
  formatValue = String,
  onAdjust,
  onType,
}) {
  const id = useId();
  const name = label.toLocaleLowerCase("pt-BR");
  // O campo mostra o texto digitado ("62," ainda não é 62,5): o pai devolve o número interpretado, e se o texto o
  // interpreta no mesmo número, ele fica como está. Só um `value` diferente (botões, troca de exercício) reescreve o texto.
  const [text, setText] = useState(value == null ? "" : formatValue(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    const typed = parseDecimal(text, null);
    if ((Number.isFinite(typed) ? typed : null) !== (value ?? null))
      setText(value == null ? "" : formatValue(value));
  }
  return (
    <div className="log-setting">
      <label htmlFor={id}>{label}</label>
      {hint && <span className="order-1 mt-2 text-center text-[13px] text-silver">{hint}</span>}
      <div className="log-step">
        <button
          className="button-icon"
          onClick={() => onAdjust(-step)}
          aria-label={"Diminuir " + name}
          disabled={value == null || value <= min}
        >
          <Icon name="menos" size={16} />
        </button>
        <input
          id={id}
          inputMode="decimal"
          value={text}
          placeholder={emptyText}
          onChange={(e) => {
            setText(e.target.value);
            onType(e.target.value);
          }}
        />
        <button
          className="button-icon"
          onClick={() => onAdjust(step)}
          aria-label={"Aumentar " + name}
        >
          <Icon name="mais" size={16} />
        </button>
      </div>
    </div>
  );
}

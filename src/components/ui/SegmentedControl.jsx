/**
 * A chave deslizante da EU > Semana, para escolher uma opção entre poucas: a pastilha clara anda até a ativa. `--k` é o
 * índice da opção ativa e `--n` o total, os dois postos aqui para a CSS (`.segmented`).
 * @template {string|number} T
 * @param {object} props
 * @param {string} props.label - Nome do grupo, lido pelos leitores de tela.
 * @param {[T, string][]} props.options - Pares `[valor, rótulo]`, na ordem da chave.
 * @param {T} props.value - Valor da opção ativa.
 * @param {(value: T) => void} props.onChange - Chamado com o valor da opção tocada.
 * @returns {import("react").JSX.Element} A chave, com um botão por opção.
 */
export function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div
      className="segmented"
      role="group"
      aria-label={label}
      style={
        /** @type {import("react").CSSProperties} */ ({
          "--k": options.findIndex(([id]) => id === value),
          "--n": options.length,
        })
      }
    >
      {options.map(([id, name]) => (
        <button type="button" key={id} aria-pressed={id === value} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

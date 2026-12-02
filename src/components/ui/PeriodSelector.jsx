/**
 * Seletor de período com rótulo. `options` é uma lista de `[valor, rótulo]`. O valor volta como texto, do jeito que o `<select>` entrega.
 * @param {object} props
 * @param {string} props.label - Texto ao lado do seletor.
 * @param {string} props.value - Valor selecionado.
 * @param {(value: string) => void} props.onChange - Chamado com o valor escolhido, como texto.
 * @param {[string, string][]} props.options - Pares `[valor, rótulo]`, na ordem da lista.
 * @returns {import("react").JSX.Element} O seletor com rótulo.
 */
export function PeriodSelector({ label, value, onChange, options }) {
  return (
    <label className="period flex items-center gap-3 text-small [@media(max-width:639px)]:text-[12px]">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([optionValue, name]) => (
          <option key={optionValue} value={optionValue}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

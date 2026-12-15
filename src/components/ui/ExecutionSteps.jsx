/**
 * Os passos de execução e o erro comum: a mesma peça da tela de Exercícios. O estilo mora em exercises.css: os passos são
 * uma linha do tempo (um trilho com um marco por passo) e o erro comum é a placa de aviso ao fim dela.
 */

/**
 * Lista numerada de passos de execução. Cada passo traz `stepKey`, `title` (opcional) e `text`, as chaves dos JSON de conteúdo.
 * @param {object} props
 * @param {string} props.label - Nome acessível da lista de passos.
 * @param {{stepKey: string|number, title?: string, text: import("react").ReactNode}[]} props.steps - Passos, na ordem de execução. `stepKey` vira a `key` do item; `text` é o que se renderiza, text ou elemento.
 * @returns {import("react").JSX.Element} A lista de passos.
 */
export function ExecutionSteps({ label, steps }) {
  return (
    <ol className="execute-steps" aria-label={label}>
      {steps.map(({ stepKey, title, text }, index) => (
        <li key={stepKey} style={/** @type {import("react").CSSProperties} */ ({ "--i": index })}>
          {title && <span className="execute-step-title">{title}</span>}
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

/**
 * O aviso de erro comum, ao fim dos passos.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto do aviso.
 * @returns {import("react").JSX.Element} O bloco de aviso.
 */
export function CommonMistake({ children }) {
  return <aside className="execute-error">{children}</aside>;
}

/**
 * Os passos de execução e o erro comum: a mesma peça da tela de Exercícios e do Kit. O estilo mora em exercises.css.
 */

const STEPS_CLASS = "execute-steps [counter-reset:passo] list-none m-0 p-0 grid gap-3";
const STEP_CLASS =
  "[counter-increment:passo] grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 pt-3 pr-4 pb-3 pl-3 [border:var(--thread)] bg-surface-1";
const STEP_TITLE_CLASS =
  "col-start-2 mb-1 text-silver [font:700_12px/1.2_var(--font-tertiary)] tracking-[.08em] uppercase";
const STEP_TEXT_CLASS = "m-0 col-start-2 text-[17px] leading-[1.45]";
const MISTAKE_CLASS =
  "execute-error py-3 px-4 [border-left:3px_solid_var(--accent-interface)] bg-surface-1";

/**
 * Lista numerada de passos de execução. Cada passo traz `stepKey`, `title` (opcional) e `text`, as chaves dos JSON de conteúdo.
 * @param {object} props
 * @param {string} props.label - Nome acessível da lista de passos.
 * @param {{stepKey: string|number, title?: string, text: import("react").ReactNode}[]} props.steps - Passos, na ordem de execução. `stepKey` vira a `key` do item; `text` é o que se renderiza, text ou elemento.
 * @returns {import("react").JSX.Element} A lista de passos.
 */
export function ExecutionSteps({ label, steps }) {
  return (
    <ol className={STEPS_CLASS} aria-label={label}>
      {steps.map(({ stepKey, title, text }) => (
        <li key={stepKey} className={STEP_CLASS}>
          {title && <span className={STEP_TITLE_CLASS}>{title}</span>}
          <p className={STEP_TEXT_CLASS}>{text}</p>
        </li>
      ))}
    </ol>
  );
}

/**
 * O aviso de erro comum, ao lado dos passos.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto do aviso.
 * @returns {import("react").JSX.Element} O bloco de aviso.
 */
export function CommonMistake({ children }) {
  return <aside className={MISTAKE_CLASS}>{children}</aside>;
}

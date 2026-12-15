import { cloneElement, useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon.jsx";
import { isMotionReduced } from "../../sensory/tokens.js";

/**
 * Diálogo modal nativo: o navegador prende o foco e o Esc fecha; ao sair, o
 * foco volta para quem abriu. `data-lenis-prevent` deixa a roda rolar dentro
 * dele em vez de rolar a página por trás.
 * @param {object} props
 * @param {string} props.title - Título no cabeçalho; é o nome acessível do diálogo.
 * @param {import("react").ReactNode} props.children - Corpo do diálogo, rolável abaixo do cabeçalho.
 * @param {() => void} props.onClose - Chamado quando o diálogo deve fechar (X, Esc ou voltar do Android).
 * @param {boolean} [props.canClose=true] - Falso enquanto uma operação roda: X e Esc não começam a saída.
 * @returns {import("react").JSX.Element} O diálogo.
 */
export function Dialog({ title, children, onClose, canClose = true }) {
  const ref = useRef(/** @type {HTMLDialogElement|null} */ (null));
  // Id próprio: um diálogo aberto de dentro de outro não pode emprestar o título do de baixo.
  const titleId = useId();
  useEffect(() => {
    const origin = document.activeElement;
    // O efeito roda depois do mount, com o `<dialog>` já na página.
    /** @type {HTMLDialogElement} */ (ref.current).showModal();
    return () => {
      if (origin?.isConnected) /** @type {HTMLElement} */ (origin).focus();
    };
  }, []);
  // O X e o Esc tocam a saída antes de fechar; com movimento reduzido não há animação, e fecha na hora. Com uma
  // operação em curso (`canClose` falso) a saída nem começa: o erro dela não se perde no fim da animação.
  const [isLeaving, setIsLeaving] = useState(false);
  const handleCloseRequest = () => {
    if (isLeaving || !canClose) return;
    if (isMotionReduced()) onClose();
    else setIsLeaving(true);
  };
  // O Esc de um diálogo aberto por cima chega aqui pela árvore do React: cada um fecha só o seu.
  /** @param {import("react").SyntheticEvent<HTMLDialogElement>} event */
  const handleCancel = (event) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    handleCloseRequest();
  };
  // `animationend` sobe dos filhos também: só a saída do próprio diálogo fecha. Pai que recusa fechar (operação
  // em curso) não desmonta: a saída se desfaz e o diálogo volta, em vez de ficar invisível prendendo a página.
  /** @param {import("react").AnimationEvent<HTMLDialogElement>} event */
  const handleAnimationEnd = (event) => {
    if (event.target === event.currentTarget && event.animationName === "panel-descend") {
      onClose();
      setIsLeaving(false);
    }
  };
  // O Chrome deixa o segundo Esc (ou o voltar do Android) fechar o modal sem `cancel` que se possa recusar. O pai decide
  // como no X; se recusa, o diálogo abre de novo depois da renderização, em vez de sumir com o pai montado.
  const handleNativeClose = () => {
    onClose();
    queueMicrotask(() => {
      if (ref.current?.isConnected && !ref.current.open) ref.current.showModal();
    });
  };

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      className="dialog-app"
      data-saindo={isLeaving || undefined}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onAnimationEnd={handleAnimationEnd}
      aria-labelledby={titleId}
    >
      <header className="dialog-head flex items-center justify-between gap-3 py-4 px-5 [border-bottom:var(--thread)] sticky top-0 bg-surface-1 z-[1] [@media(max-width:639px)]:p-4">
        <h2 id={titleId}>{title}</h2>
        <button className="button-icon" onClick={handleCloseRequest} aria-label="Fechar">
          <Icon name="fechar" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

/**
 * Rótulo ligado ao controle. Sem filho, o controle é um `<input>` com as props recebidas.
 * @param {import("react").InputHTMLAttributes<HTMLInputElement> & {name: string, children?: import("react").ReactElement}} props - `name` é o texto do rótulo; `children`, um controle próprio que recebe o `id` que liga o rótulo a ele. O resto vai para o `<input>`.
 * @returns {import("react").JSX.Element} O campo com rótulo.
 */
export function FormField({ name, children, ...props }) {
  const id = useId();
  return (
    <div className="input-field">
      <label htmlFor={id}>{name}</label>
      {children ? cloneElement(children, { id }) : <input id={id} {...props} />}
    </div>
  );
}

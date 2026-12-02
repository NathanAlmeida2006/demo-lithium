import { Component } from "react";
import { ErrorPanel } from "../components/ui/ErrorPanel.jsx";

/**
 * @typedef {object} ScreenErrorProps
 * @property {string} [route] - Rota atual; trocar de rota zera o aviso e tenta a tela de novo. Sem ela (a rede da raiz e a das peças), o aviso não zera sozinho.
 * @property {() => void} [onRetry] - Chamado ao tocar em "Tentar de novo", antes de zerar o aviso: repete o que não carregou (o import da tela), que zerar o aviso sozinho não repete.
 * @property {import("react").ReactNode} [children] - A tela da rota ou a peça.
 */

/**
 * A rede de uma tela que quebra ao desenhar. Sem ela o React desmonta a raiz inteira e o app fica preto, sem aviso
 * e sem saída (27/09/2026). Aqui o que quebrou vira um aviso com duas saídas, e o resto fica de pé: em volta do
 * conteúdo, a navegação continua funcionando e trocar de rota tenta de novo; em volta do app inteiro, é a última
 * rede. O erro segue para o console.
 * @param {ScreenErrorProps} props
 */
/** @extends {Component<ScreenErrorProps, {error: unknown}>} */
export class ScreenError extends Component {
  state = { error: /** @type {unknown} */ (null) };

  /**
   * @param {unknown} error
   */
  static getDerivedStateFromError(error) {
    return { error };
  }

  /**
   * @param {unknown} error
   */
  componentDidCatch(error) {
    (window.reportError || console.error)(error);
  }

  /**
   * @param {ScreenErrorProps} previousProps
   */
  componentDidUpdate(previousProps) {
    if (this.state.error && previousProps.route !== this.props.route)
      this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <ErrorPanel
        kicker="erro · tela"
        titleLines={["Esta tela", "não abriu."]}
        text="O que você anotou continua nesta aba. Tente de novo; se voltar a acontecer, recarregue o app."
        action={
          <>
            <button
              className="button primary"
              data-seta="nenhuma"
              onClick={() => {
                this.props.onRetry?.();
                this.setState({ error: null });
              }}
            >
              Tentar de novo
            </button>
            <button
              className="button secondary"
              data-seta="nenhuma"
              onClick={() => location.reload()}
            >
              Recarregar o app
            </button>
          </>
        }
      />
    );
  }
}

/**
 * Rede de uma peça opcional: se ela quebra, some só a peça; a tela fica. Sem `route`, não zera sozinha.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - A peça opcional.
 */
export class PieceErrorBoundary extends ScreenError {
  render() {
    return this.state.error ? null : this.props.children;
  }
}

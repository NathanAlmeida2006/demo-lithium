import { PosterPanel } from "./PosterPanel.jsx";

/**
 * Toda tela de erro do app no idioma do cartaz "Projeto Lithium" da Hoje (`PosterPanel`): cantos que se desenham,
 * campo de pontos, pontas soltas, fio que abre e o título digitado, só que no vermelho (`.error-screen`). `titleLines`
 * são as linhas do título (a primeira vazada, como o PROJETO); `text` é o que houve; `action` fica no terço de baixo.
 * O título encolhe pela linha mais longa (`--n`), para "encontrado." caber na largura do aparelho.
 * @param {object} props
 * @param {string} [props.kicker] - Sobretítulo entre parênteses, acima do título.
 * @param {string[]} props.titleLines - Linhas do título; a primeira sai vazada.
 * @param {string} [props.text] - Explicação do erro, abaixo do título.
 * @param {import("react").ReactNode} [props.action] - Ação de saída, no terço de baixo.
 * @returns {import("react").JSX.Element} A tela de erro em formato de cartaz.
 */
export function ErrorPanel({ kicker, titleLines, text, action }) {
  return (
    <div
      className="today-screen error-screen"
      role="alert"
      style={
        /** @type {import("react").CSSProperties & {"--n": number}} */ ({
          "--n": Math.max(...titleLines.map((line) => line.length)),
        })
      }
    >
      <PosterPanel id="erro-titulo" kicker={kicker} titleLines={titleLines} action={action}>
        {text && <p className="today-body">{text}</p>}
      </PosterPanel>
    </div>
  );
}

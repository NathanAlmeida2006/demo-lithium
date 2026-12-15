import { useEffect, useRef } from "react";
import { CoverBackground } from "./CoverBackground.jsx";
import { Model3D } from "../features/Model3D.jsx";
import { drawStroke, typeLetters } from "../../sensory/reveal.js";

/** Os quatro cantos do painel da landing (`Moldura.jsx`), um SVG fixo por quina. */
const CORNERS = [
  ["se", "M1 28 L1 1 L28 1"],
  ["sd", "M1 1 L28 1 L28 28"],
  ["id", "M28 1 L28 28 L1 28"],
  ["ie", "M28 28 L1 28 L1 1"],
];

/**
 * O painel "Natural Cresce" da landing, com o fundo e a máquina de escrever da
 * capa da Chapa 3: cantos, grão, grade e malha de pontos, pontas soltas, e a
 * headline de cartaz em duas linhas (a primeira em contorno) digitada letra a
 * letra. Abre a Hoje e a EU.
 *
 * `titleLines` são as duas linhas do título; `children` é o que vem abaixo dele
 * (corpo, links); `action` fica no terço de baixo, com os números crus. `id` só muda
 * quando o painel se repete na mesma página (o Mural da Vibe usa o seu próprio),
 * senão duas seções vazam o mesmo `id="painel-titulo"`. `titleAs` também: a página
 * só tem um `<h1>` de verdade (o do painel que abre a tela); um segundo painel na
 * mesma página (o "Social Vibe" do Mural, dentro da Hoje ou da EU) é `<h2>`, senão
 * a página vaza dois `<h1>`. `model` é o caminho de um `.glb` opcional, flutuando
 * atrás do título por cima do fundo (o Mural da Vibe usa o raio; sem ele, fica só a
 * malha de pontos de sempre).
 * @param {object} props
 * @param {string} [props.kicker] - Sobretítulo entre parênteses, acima do título.
 * @param {string[]} props.titleLines - Linhas do título; a primeira sai vazada quando há mais de uma.
 * @param {import("react").ReactNode} [props.children] - Corpo e links, abaixo do título.
 * @param {import("react").ReactNode} [props.action] - Ação no terço de baixo do painel.
 * @param {[string|number, string][]} [props.rawFigures] - Pares `[número, legenda]` mostrados no terço de baixo.
 * @param {string} [props.id="painel-titulo"] - Id do título, para o `aria-labelledby`; só muda se o painel se repetir.
 * @param {"h1"|"h2"} [props.titleAs="h1"] - Elemento do título: `h1` só num painel por página.
 * @param {boolean} [props.isTabEntry=false] - Usa a entrada simples das abas na capa.
 * @param {boolean} [props.hasDots=true] - Mostra a malha de pontos no fundo do painel.
 * @param {string} [props.model] - Caminho de um `.glb` flutuando atrás do título.
 * @returns {import("react").JSX.Element} O painel de cartaz.
 */
export function PosterPanel({
  kicker,
  titleLines,
  children,
  action,
  rawFigures,
  id = "painel-titulo",
  titleAs: Title = "h1",
  model,
  isTabEntry = false,
  hasDots = true,
}) {
  const root = useRef(/** @type {HTMLElement|null} */ (null));
  const title = titleLines.join(" ");

  useEffect(() => {
    if (isTabEntry) return;
    drawStroke(root.current?.querySelectorAll(".today-frame path"), {
      isImmediate: true,
      delay: 120,
    });
    typeLetters(root.current?.querySelectorAll(".today-letter"), { delay: 320 });
  }, [title, isTabEntry]);

  return (
    <section
      className={isTabEntry ? "today-panel grain tab-entry" : "today-panel grain"}
      aria-labelledby={id}
      ref={root}
    >
      <CoverBackground hasDots={hasDots} />
      {model && (
        <Model3D file={model} label="" hasBackground={false} className="today-panel-model" />
      )}
      <div
        className="today-frame absolute inset-2 text-line-strong pointer-events-none"
        aria-hidden="true"
      >
        {CORNERS.map(([corner, d]) => (
          <svg
            key={corner}
            className={"today-corner absolute today-corner--" + corner}
            viewBox="0 0 29 29"
            width="29"
            height="29"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d={d} />
          </svg>
        ))}
      </div>

      <div className="today-center">
        {kicker && (
          <>
            <p className="overtitle">({kicker})</p>
            <span className="today-thread" aria-hidden="true" />
          </>
        )}
        <Title className="today-display" id={id} tabIndex={-1} aria-label={title}>
          {titleLines.map((line, i) => (
            <span
              key={line}
              className={
                "today-line" +
                (i === 0 && titleLines.length > 1 ? " outlined" : "") +
                (/\p{M}/u.test(line.normalize("NFD")) ? " with-accent" : "")
              }
              aria-hidden="true"
            >
              {[...line].map((letter, j) => (
                <span key={j} className="today-letter">
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </Title>
        <span className="today-thread" aria-hidden="true" />
        {children}
      </div>

      {(action || rawFigures) && (
        <div className="today-action">
          {action}
          {rawFigures && (
            <ul className="today-raw">
              {rawFigures.map(([figure, name]) => (
                <li key={name}>
                  <b>{figure}</b> {name}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

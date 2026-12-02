import { useLayoutEffect, useRef } from "react";
import { InlineText } from "../../components/ui/ModuleText.jsx";

/** As peças das páginas do cartaz (`styles/poster.css`), comuns a todas as sessões. */

/**
 * O kanji decorativo do ornamento de três pontos. Interno, não é exportado.
 * @param {object} props
 * @param {string} [props.color] - Cor do acento (`"acento"`) ou vazio para o padrão.
 * @returns {import("react").JSX.Element} O ideograma, escondido de leitores de tela.
 */
const Kanji = ({ color }) => (
  <span className="cz-kanji" data-cor={color} aria-hidden="true">
    決意
  </span>
);

/**
 * O ornamento de três kanji, um no meio e dois nas pontas, usado para fechar uma página.
 * @returns {import("react").JSX.Element} A linha decorativa, escondida de leitores de tela.
 */
export const ThreeDots = () => (
  <div className="flex justify-between mt-auto pt-[6cqw]" aria-hidden="true">
    <Kanji color="acento" />
    <Kanji />
    <Kanji color="acento" />
  </div>
);

const MIN_CQW = 5;
const MAX_CQW = 22;
/**
 * A palavra de impacto: o texto grande que acende palavra por palavra toda vez que a página chega (`lightUpOnArrival`), como o
 * manifesto da landing. O tamanho é sempre o maior que cabe: com a página inteira para ela, enche a página; dividindo a página com
 * outras peças, enche o que sobra delas (`fit`). `size="p"` a deixa pequena e fixa, para fechar a página sem tirar o lugar da outra.
 * Dividindo a página ele se justifica; `isLeft` o mantém alinhado à esquerda.
 * `scaleFactor` abaixo de 1 tira uma parte do tamanho máximo (0,7 = 30% menor), quando o máximo fica grande demais para aquele texto.
 * @param {object} props
 * @param {string} props.children - Texto da palavra de impacto.
 * @param {"p"} [props.size] - `"p"` fixa o tamanho pequeno; sem valor, o tamanho é o maior que cabe.
 * @param {number} [props.scaleFactor=1] - Fração do tamanho máximo, entre 0 e 1.
 * @param {boolean} [props.isLeft] - Alinha o texto à esquerda, sem justificar.
 * @returns {import("react").JSX.Element} O parágrafo de impacto, com o tamanho ajustado à página.
 */
export function Impact({ children, size, scaleFactor = 1, isLeft }) {
  const node = useRef(/** @type {HTMLParagraphElement|null} */ (null));
  useLayoutEffect(() => {
    const el = node.current;
    const page = /** @type {HTMLElement|null|undefined} */ (el?.closest(".cz-in"));
    if (!el || !page || size === "p") return;
    // O tamanho da página na última busca. O `ResizeObserver` avisa já ao observar e o `fonts.ready` quase sempre já
    // resolveu: com a página do mesmo tamanho e as fontes carregadas, a busca repetiria o mesmo número, a 10 layouts forçados.
    let measure = "";
    let alive = true;
    /** Busca binária do tamanho em cqw: cabe quando as peças da página, juntas, não passam da altura útil dela, nem uma palavra passa da largura. */
    const fitText = () => {
      const sizeKey = page.clientWidth + "x" + page.clientHeight;
      if (sizeKey === measure) return;
      const computedStyle = getComputedStyle(page);
      const usable =
        page.clientHeight -
        parseFloat(computedStyle.paddingTop) -
        parseFloat(computedStyle.paddingBottom);
      /** @param {number} cqwSize */
      const fits = (cqwSize) => {
        el.style.fontSize = cqwSize + "cqw";
        const used =
          /** @type {Element} */ (page.lastElementChild).getBoundingClientRect().bottom -
          /** @type {Element} */ (page.firstElementChild).getBoundingClientRect().top;
        return used <= usable && el.scrollWidth <= el.clientWidth + 1;
      };
      let low = MIN_CQW;
      let high = MAX_CQW;
      if (fits(high)) low = high;
      else
        for (let i = 0; i < 9; i += 1) {
          const middle = (low + high) / 2;
          if (fits(middle)) low = middle;
          else high = middle;
        }
      el.style.fontSize = low * scaleFactor + "cqw";
      // Medida com fonte ainda chegando não vale: o `fonts.ready` mede de novo.
      measure = document.fonts?.status === "loaded" ? sizeKey : "";
    };
    fitText();
    const observer = new ResizeObserver(fitText);
    observer.observe(page);
    document.fonts?.ready.then(() => alive && fitText());
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [children, size, scaleFactor]);
  return (
    <p
      ref={node}
      className={
        "cz-impact headline" +
        (size ? " cz-impact--" + size : "") +
        (isLeft ? " cz-impact--esq" : "")
      }
    >
      <InlineText text={children} shouldSplitWords />
    </p>
  );
}

/**
 * O título médio da página, entre dois fios. `as` escolhe a tag; o padrão é `h2`.
 * @param {object} props
 * @param {string} props.children - Texto do título.
 * @param {"h1"|"h2"|"h3"} [props.as="h2"] - Tag do título.
 * @returns {import("react").JSX.Element} O título da página.
 */
export const Heading = ({ children, as = "h2" }) => {
  const Tag = as;
  return (
    <Tag className="cz-heading [font:700_11.5cqw/1_var(--heading)] tracking-[.015em] uppercase [text-wrap:balance] [border-top:1cqw_solid_currentColor] [border-bottom:.3cqw_solid_currentColor] [padding:2.4cqw_0_2.8cqw]">
      {children}
    </Tag>
  );
};

/**
 * A lista de itens soltos: `tone` "caixa" (quadradinho vazio, de conferir), "alerta" (vermelho, entre fios) ou "rol" (marcador cheio).
 * @param {object} props
 * @param {string[]} props.items - Itens da lista, um por linha.
 * @param {"caixa"|"alerta"|"rol"} [props.tone="caixa"] - Marcador e cor da lista.
 * @param {number} [props.columns=1] - Número de colunas da lista.
 * @param {string|boolean} [props.textSize] - Tamanho maior do texto (`"xl"`, ou `true` nas páginas que pedem o tamanho grande) para lista curta.
 * @returns {import("react").JSX.Element} A lista com o marcador do tom escolhido.
 */
export function Sheet({ items, tone = "caixa", columns = 1, textSize }) {
  return (
    <ul
      className={"cz-sheet cz-sheet--" + tone}
      data-colunas={columns}
      data-grande={textSize || undefined}
    >
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * O mito: o que dizem, riscado, e o que acontece de verdade, com a primeira frase em destaque. `isLarge` enche a página quando o mito é a única peça.
 * @param {object} props
 * @param {string} props.claim - O que dizem, mostrado riscado.
 * @param {string} props.fact - A primeira frase do que acontece de verdade, em destaque.
 * @param {string} [props.rest] - O restante da explicação.
 * @param {boolean} [props.isLarge] - Enche a página, quando o mito é a única peça.
 * @returns {import("react").JSX.Element} O quadro do mito.
 */
export function Myth({ claim, fact, rest, isLarge }) {
  return (
    <div
      className="cz-myth flex flex-col gap-[4cqw] data-[grande]:gap-[5cqw]"
      data-grande={isLarge || undefined}
    >
      <blockquote className="cz-myth-say">
        <span className="cz-label">Dizem</span>
        <s>{claim}</s>
      </blockquote>
      <div className="cz-myth-fact">
        <span className="cz-label">Na prática</span>
        <strong>{fact}</strong>
        {rest}
      </div>
    </div>
  );
}

/**
 * Cartas de título, texto, uma linha miúda (o setup, a ressalva) e, se houver, o que se fazia antes, riscado.
 * @param {object} props
 * @param {Array<[string, string, string?, string?]>} props.items - Cartas: `[title, body, fine?, struck?]`.
 * @returns {import("react").JSX.Element} A pilha de cartas.
 */
export function Cards({ items }) {
  return (
    <ul className="cz-deck flex flex-col gap-[3cqw] [padding:0] [list-style:none]">
      {items.map(([title, body, fine, struck]) => (
        <li key={title}>
          <h3>{title}</h3>
          <p>{body}</p>
          {fine && <small>{fine}</small>}
          {struck && <s>{struck}</s>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Os pares que se contradizem: duas frases uma sobre a outra, cada par num fio; a primeira com o marcador vazio, a segunda com o cheio.
 * @param {object} props
 * @param {Array<[string, string]>} props.pairs - Pares: `[first, second]`.
 * @returns {import("react").JSX.Element} A lista de pares.
 */
export function Pairs({ pairs }) {
  return (
    <ul className="cz-pairs">
      {pairs.map(([first, second]) => (
        <li key={first}>
          <span>{first}</span>
          <span>{second}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * O visor da câmera: o quadro com os quatro cantos de enquadramento e o ponto de gravar, para a foto que o leitor vai tirar.
 * @param {object} props
 * @param {string} props.largeText - Texto grande do visor.
 * @param {string} props.smallText - Texto pequeno, abaixo do grande.
 * @returns {import("react").JSX.Element} O quadro do visor.
 */
export function Display({ largeText, smallText }) {
  return (
    <div className="cz-display relative grid [align-content:center] [justify-items:center] gap-[3cqw] [aspect-ratio:3/2] [padding:7cqw] text-center [background:linear-gradient(currentColor,currentColor)_0_0/10cqw_.7cqw_no-repeat,linear-gradient(currentColor,currentColor)_0_0/.7cqw_10cqw_no-repeat,linear-gradient(currentColor,currentColor)_100%_0/10cqw_.7cqw_no-repeat,linear-gradient(currentColor,currentColor)_100%_0/.7cqw_10cqw_no-repeat,linear-gradient(currentColor,currentColor)_0_100%/10cqw_.7cqw_no-repeat,linear-gradient(currentColor,currentColor)_0_100%/.7cqw_10cqw_no-repeat,linear-gradient(currentColor,currentColor)_100%_100%/10cqw_.7cqw_no-repeat,linear-gradient(currentColor,currentColor)_100%_100%/.7cqw_10cqw_no-repeat,var(--surface-1)]">
      <p className="[font:700_19cqw/.9_var(--heading)] tracking-[.02em] uppercase">{largeText}</p>
      <p className="max-w-[56cqw] [font-size:max(3.6cqw,14px)] leading-[1.5]">{smallText}</p>
    </div>
  );
}

/**
 * A linha de abertura da página, em destaque com um fio à esquerda.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da linha.
 * @returns {import("react").JSX.Element} O parágrafo de abertura.
 */
export const Lead = ({ children }) => (
  <p className="pl-[3.5cqw] [border-left:.9cqw_solid_var(--highlight)] [font-size:max(4.2cqw,14.5px)] leading-[1.5] text-left [hyphens:manual]">
    {children}
  </p>
);

/**
 * A nota pequena alinhada à direita, no fim da página.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da nota.
 * @returns {import("react").JSX.Element} O parágrafo da nota.
 */
export const Note = ({ children }) => (
  <p className="cz-note self-end max-w-[50cqw] mt-auto pt-[6cqw] [font-size:max(3.4cqw,13px)] leading-[1.4] text-right [opacity:.85]">
    {children}
  </p>
);

/**
 * O título grande da página de abertura, entre dois fios; o `Heading` é o médio.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da manchete.
 * @returns {import("react").JSX.Element} O título grande.
 */
export const Headline = ({ children }) => (
  <h2 className="cz-headline [font:700_13cqw/1_var(--heading)] tracking-[.015em] uppercase [text-wrap:balance] [border-top:1cqw_solid_currentColor] [border-bottom:.3cqw_solid_currentColor] [padding:2.4cqw_0_2.8cqw]">
    {children}
  </h2>
);

/**
 * Um parágrafo de corpo, com respiro acima e largura limitada.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto do parágrafo.
 * @returns {import("react").JSX.Element} O parágrafo de corpo.
 */
export const Paragraph = ({ children }) => (
  <p className="mt-[3.5cqw] max-w-[66cqw] [font-size:max(4.6cqw,15px)] leading-[1.5] text-left [hyphens:manual]">
    {children}
  </p>
);

/**
 * Uma palavra solta, gigante, na cor de destaque; não é a palavra de impacto (ver `Impact`).
 * @param {object} props
 * @param {import("react").ReactNode} props.children - A palavra.
 * @returns {import("react").JSX.Element} A palavra gigante.
 */
export const BigWord = ({ children }) => (
  <p className="cz-word [color:var(--highlight)] [font:700_25cqw/.9_var(--heading)] tracking-[.02em] uppercase text-left [hyphens:none]">
    {children}
  </p>
);

/**
 * A grade de números, em duas colunas, ou em três quando `columns` for "3".
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Os pares `dt`/`dd` da grade.
 * @param {string} [props.columns] - `"3"` para três colunas; sem valor, duas.
 * @returns {import("react").JSX.Element} A grade de números.
 */
export const Numbers = ({ children, columns }) => (
  <dl
    className="cz-numbers grid [grid-template-columns:1fr_1fr] [gap:4cqw_5cqw] [margin-block-end:0] [margin-inline:0] [padding:0] data-[colunas=3]:[grid-template-columns:repeat(3,1fr)] data-[colunas=3]:gap-[3cqw]"
    data-colunas={columns}
  >
    {children}
  </dl>
);

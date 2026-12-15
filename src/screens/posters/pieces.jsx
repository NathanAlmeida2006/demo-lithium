import { useLayoutEffect, useRef } from "react";
import { InlineText } from "../../components/ui/ModuleText.jsx";
import { typeLetters } from "../../sensory/reveal.js";
import { isMotionReduced } from "../../sensory/tokens.js";

/** As peças das páginas do cartaz (`styles/poster.css`), comuns a todas as sessões. */

/**
 * A palavra de impacto mantém seu tamanho pela largura disponível, com uma variante menor para notas.
 * @param {object} props
 * @param {string} props.children - Texto da palavra de impacto.
 * @param {"p"} [props.size] - Variante menor.
 * @param {number} [props.scaleFactor=1] - Fração do tamanho de destaque.
 * @param {boolean} [props.isLeft] - Preserva a quebra de linha livre.
 * @param {boolean} [props.shouldType] - Revela as letras quando a folha entra na área de leitura.
 * @returns {import("react").JSX.Element} O parágrafo de impacto.
 */
export function Impact({ children, size, scaleFactor = 1, isLeft, shouldType }) {
  return (
    <p
      className="cz-impact"
      data-size={size}
      data-align={isLeft ? "left" : undefined}
      style={/** @type {import("react").CSSProperties} */ ({ "--impact-scale": scaleFactor })}
    >
      {shouldType ? <ImpactLetters text={children} /> : <InlineText text={children} />}
    </p>
  );
}

/** @param {{text: string}} props */
function ImpactLetters({ text }) {
  const run = useRef(/** @type {HTMLSpanElement|null} */ (null));

  useLayoutEffect(() => {
    const node = run.current;
    const page = node?.closest(".session-card.cz-page");
    // A cópia usada na medição e o diálogo de leitura já mostram o texto inteiro.
    if (
      !node ||
      !page ||
      node.closest("dialog") ||
      isMotionReduced() ||
      typeof IntersectionObserver !== "function"
    ) {
      return;
    }

    const letters = node.querySelectorAll("[data-impact-letter]");
    if (!letters.length) return;
    const duration = 1400;
    const delay = 120;
    /** @type {ReturnType<typeof typeLetters>} */
    let animation;
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    let timer;
    const finish = () => {
      clearTimeout(timer);
      animation?.complete();
      animation = undefined;
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        finish();
        const arrived = entry.intersectionRatio >= 0.6;
        node.style.opacity = arrived || isMotionReduced() ? "" : "0";
        if (!arrived) return;
        animation = typeLetters(letters, { delay, speed: duration / letters.length });
        if (animation) timer = setTimeout(finish, duration + delay + 80);
      },
      { root: page.parentElement, threshold: 0.6 },
    );
    node.style.opacity = "0";
    observer.observe(page);
    return () => {
      observer.disconnect();
      finish();
      node.style.opacity = "";
    };
  }, [text]);

  return (
    <>
      <span className="sr-only">
        <InlineText text={text} />
      </span>
      <span ref={run} aria-hidden="true">
        <InlineText text={text} shouldSplitLetters />
      </span>
    </>
  );
}

/**
 * O título de uma matéria ou seção. `as` escolhe a tag; o padrão é `h2`.
 * @param {object} props
 * @param {string} props.children - Texto do título.
 * @param {"h1"|"h2"|"h3"} [props.as="h2"] - Tag do título.
 * @returns {import("react").JSX.Element} O título da página.
 */
export const Heading = ({ children, as = "h2" }) => {
  const Tag = as;
  return <Tag className="cz-heading">{children}</Tag>;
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
 * A pilha: poucas linhas curtas e grandes, uma sobre a outra; a última, a que fecha a ideia, vai no acento. `size="m"` para linhas mais longas, que quebram em duas, `size="p"` para listas de muitas linhas; `isPlain` tira o acento da última.
 * @param {object} props
 * @param {string[]} props.items - Linhas da pilha, na ordem de leitura.
 * @param {"m"|"p"} [props.size] - Tamanho das linhas: `"m"` mais longas, `"p"` para muitas linhas.
 * @param {boolean} [props.isPlain] - Sem acento na última linha.
 * @returns {import("react").JSX.Element} A lista empilhada.
 */
export function Stack({ items, size, isPlain }) {
  return (
    <ul className="cz-stack" data-tam={size} data-liso={isPlain || undefined}>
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
 * @param {boolean} [props.isOpening] - Usa a tipografia e os divisores dos avisos de abertura.
 * @returns {import("react").JSX.Element} A pilha de cartas.
 */
export function Cards({ items, isOpening }) {
  const layout = isOpening
    ? "grid gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-6"
    : "cz-deck flex flex-col gap-[3cqw]";

  return (
    <ul className={layout + " [padding:0] [list-style:none]"}>
      {items.map(([title, body, fine, struck]) => (
        <li key={title} className={isOpening ? "[border-top:var(--thread)] pt-3" : undefined}>
          <h3>{title}</h3>
          <p className={isOpening ? "text-normal" : undefined}>{body}</p>
          {fine && <small>{fine}</small>}
          {struck && <s className={isOpening ? "text-normal text-silver" : undefined}>{struck}</s>}
        </li>
      ))}
    </ul>
  );
}

/**
 * A semana: um dia por linha; o treino em destaque, o dia livre apagado, o opcional tracejado. `kind`: "treino", "livre" ou "opcional".
 * @param {object} props
 * @param {Array<[string, string, ("treino"|"livre"|"opcional")?]>} props.days - Dias: `[day, what, kind?]`.
 * @returns {import("react").JSX.Element} A lista da semana.
 */
export function Week({ days }) {
  return (
    <ul className="cz-week">
      {days.map(([day, what, kind]) => (
        <li key={day} data-tipo={kind}>
          <span>{day}</span>
          <b>{what}</b>
        </li>
      ))}
    </ul>
  );
}

/**
 * As fases: a régua das semanas, marcadas pela fase a que cada uma pertence, e uma faixa por fase. `bands` = [nome, semanas, texto, startWeek, endWeek].
 * @param {object} props
 * @param {Array<[string, string, string, number, number]>} props.bands - Faixas de fase: `[name, when, body, startWeek, endWeek]`.
 * @param {number} [props.weeks=12] - Quantas semanas a régua mostra.
 * @returns {import("react").JSX.Element} A régua de semanas e as faixas das fases.
 */
export function Phases({ bands, weeks = 12 }) {
  /** @param {number} week */
  const phaseOf = (week) =>
    bands.findIndex(([, , , startWeek, endWeek]) => week >= startWeek && week <= endWeek) + 1;
  return (
    <div className="flex flex-col gap-[5.5cqw]">
      <ol className="cz-ruler" aria-hidden="true">
        {Array.from({ length: weeks }, (_, i) => (
          <li
            key={i}
            data-fase={phaseOf(i + 1)}
            data-inicio={
              bands.some(([, , , startWeek], f) => f > 0 && startWeek === i + 1) || undefined
            }
          >
            {i + 1}
          </li>
        ))}
      </ol>
      <ul className="cz-deck flex flex-col gap-[3cqw] [padding:0] [list-style:none] cz-ranges">
        {bands.map(([name, when, body], f) => (
          <li key={name} data-fase={f + 1}>
            <h3>{name}</h3>
            <small>{when}</small>
            <p>{body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A decisão: a pergunta no alto e os dois caminhos embaixo, "sim" no acento e "não" apagado.
 * @param {object} props
 * @param {string} props.question - A pergunta.
 * @param {string} props.yes - O que fazer se a resposta for sim.
 * @param {string} props.no - O que fazer se a resposta for não.
 * @returns {import("react").JSX.Element} A pergunta com os dois ramos.
 */
export function Decision({ question, yes, no }) {
  return (
    <div className="cz-decision flex flex-col gap-[3cqw]">
      <p className="[padding:3.5cqw_4cqw] [border:max(.4cqw,1.5px)_solid_currentColor] [font-size:max(4.4cqw,14.5px)] leading-[1.45] text-left [hyphens:manual]">
        {question}
      </p>
      <div data-ramo="sim">
        <b>Sim</b>
        <p>{yes}</p>
      </div>
      <div data-ramo="nao">
        <b>Não</b>
        <p>{no}</p>
      </div>
    </div>
  );
}

/**
 * Os marcos: a régua das semanas com só as marcas dos marcos preenchidas, e uma faixa por marco. `milestones` = [nome, quando, texto, week].
 * @param {object} props
 * @param {Array<[string, string, string, number]>} props.milestones - Marcos: `[name, when, body, week]`.
 * @param {number} [props.weeks=12] - Quantas semanas a régua mostra.
 * @returns {import("react").JSX.Element} A régua com as marcas e as faixas dos marcos.
 */
export function Milestones({ milestones, weeks = 12 }) {
  const marked = new Set(milestones.map(([, , , week]) => week));
  return (
    <div className="flex flex-col gap-[5.5cqw]">
      <ol className="cz-ruler" aria-hidden="true">
        {Array.from({ length: weeks }, (_, i) => (
          <li key={i} data-marco={marked.has(i + 1) || undefined}>
            {i + 1}
          </li>
        ))}
      </ol>
      <ul className="cz-deck flex flex-col gap-[3cqw] [padding:0] [list-style:none] cz-ranges">
        {milestones.map(([name, when, body]) => (
          <li key={name} data-fase="3">
            <h3>{name}</h3>
            <small>{when}</small>
            <p>{body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * O placar semanal: o número de sessões grande, na cor da semana (verde ou amarela, sempre com o nome dela escrito), e o que ela significa.
 * @param {object} props
 * @param {Array<[string, string, string, string]>} props.items - Linhas: `[number, title, body, color]`.
 * @returns {import("react").JSX.Element} A lista de semáforos.
 */
export function TrafficLight({ items }) {
  return (
    <ul className="cz-traffic-light">
      {items.map(([number, title, body, color]) => (
        <li key={title} data-cor={color}>
          <b>{number}</b>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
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
 * O prédio: os andares de baixo para cima, o de baixo o mais largo e cheio no acento, o de cima tracejado e apagado. `floors` vem de cima para baixo: [nome, rótulo, texto].
 * @param {object} props
 * @param {Array<[string, string, string]>} props.floors - Andares, de cima para baixo: `[name, label, body]`.
 * @returns {import("react").JSX.Element} A pilha de andares.
 */
export function Building({ floors }) {
  return (
    <div className="cz-building flex flex-col items-center gap-[2cqw]">
      {floors.map(([name, label, body], i) => (
        <section key={name} data-andar={floors.length - i}>
          <span className="cz-label">{name}</span>
          <h3>{label}</h3>
          <p>{body}</p>
        </section>
      ))}
    </div>
  );
}

/**
 * Etiquetas em linha, quebrando para a seguinte quando faltar largura, e uma legenda embaixo: o que foi comparado, sem dar nota a nenhum.
 * @param {object} props
 * @param {string[]} props.items - Etiquetas, em ordem.
 * @param {string} props.caption - Legenda embaixo das etiquetas.
 * @returns {import("react").JSX.Element} As etiquetas e a legenda.
 */
export function Tags({ items, caption }) {
  return (
    <div className="cz-tags">
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p>{caption}</p>
    </div>
  );
}

/**
 * Linhas de sumário sem link: o nome, os pontinhos e o valor à direita (a tabela de porções, a tabela de metas).
 * @param {object} props
 * @param {Array<[string, string]>} props.items - Linhas: `[name, value]`.
 * @returns {import("react").JSX.Element} O sumário.
 */
export function Rows({ items }) {
  return (
    <ul className="cz-list [padding:0] [list-style:none]">
      {items.map(([name, value]) => (
        <li key={name}>
          <div>
            <span>{name}</span>
            <i aria-hidden="true" />
            <b>{value}</b>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * As regras de "se... então...": a condição pequena em cima e o que fazer grande embaixo, num cartão com o fio do acento.
 * @param {object} props
 * @param {Array<[string, string]>} props.items - Regras: `[condition, action]`.
 * @returns {import("react").JSX.Element} A lista de regras.
 */
export function Rules({ items }) {
  return (
    <ul className="cz-rules">
      {items.map(([condition, action]) => (
        <li key={condition}>
          <p>{condition}</p>
          <b>{action}</b>
        </li>
      ))}
    </ul>
  );
}

/** @param {number} angle @param {number} radius */
const point = (angle, radius) => [
  (100 + radius * Math.cos((angle * Math.PI) / 180)).toFixed(2),
  (100 + radius * Math.sin((angle * Math.PI) / 180)).toFixed(2),
];
/**
 * O prato visto de cima, em quatro quartos, desenhado em SVG: a borda dupla, o fundo, e cada quarto com o nome e o detalhe escritos nele. Os quartos ficam afastados uns dos outros, e o primeiro (a
 * mistura) vai no acento e mais solto que os demais. `slices` = [nome, detalhe, cor], a cor sendo a de `.cz-prato [data-cor]`; `caption` vai embaixo.
 * @param {object} props
 * @param {Array<[string, string, string]>} props.slices - Quartos: `[name, detail, color]`.
 * @param {string} props.caption - Legenda embaixo do prato.
 * @returns {import("react").JSX.Element} O prato em SVG com a legenda.
 */
export function Plate({ slices, caption }) {
  return (
    <figure className="cz-plate">
      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label={slices.map(([name, detail]) => name + ": " + detail).join(". ")}
      >
        <circle className="cz-plate-edge" cx="100" cy="100" r="98" />
        <circle className="cz-plate-background" cx="100" cy="100" r="91" />
        {slices.map(([name, detail, color], i) => {
          const start = -90 + i * 90;
          const [x1, y1] = point(start, 80);
          const [x2, y2] = point(start + 90, 80);
          const [textX, textY] = point(start + 45, 52);
          const pushOut = i === 0 ? 7 : 3.5;
          const middle = ((start + 45) * Math.PI) / 180;
          const offset = `translate(${(pushOut * Math.cos(middle)).toFixed(2)} ${(pushOut * Math.sin(middle)).toFixed(2)})`;
          return (
            <g key={name} data-cor={color} transform={offset}>
              <path d={`M100 100 L${x1} ${y1} A80 80 0 0 1 ${x2} ${y2} Z`} />
              <text x={textX} y={textY} textAnchor="middle">
                <tspan className="cz-plate-name" x={textX} dy="-1">
                  {name}
                </tspan>
                <tspan className="cz-plate-detail" x={textX} dy="9">
                  {detail}
                </tspan>
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/**
 * A fala pronta, num quadro grande, com o que cada trecho faz em etiquetas embaixo.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da fala.
 * @returns {import("react").JSX.Element} O quadro da fala.
 */
export function Speech({ children }) {
  return <blockquote className="cz-speech">{children}</blockquote>;
}

/**
 * O ranking de custo: uma linha por item, com a posição, o nome, o preço e uma barra que cobre a faixa de preço numa régua de 0 a `cap`. Os `highlightedCount`
 * primeiros vão no acento, os demais em cinza. `items` = [nome, mínimo, máximo, rótulo do preço].
 * @param {object} props
 * @param {Array<[string, number, number, string]>} props.items - Itens: `[name, min, max, price]`.
 * @param {number} [props.cap=10] - Valor máximo da régua.
 * @param {number} [props.highlightedCount=4] - Quantos primeiros itens vão no acento.
 * @param {string} [props.unit="R$"] - Unidade mostrada na régua.
 * @param {number} [props.offset=0] - Posição inicial quando o ranking continua em outra página.
 * @returns {import("react").JSX.Element} O ranking com as barras de preço.
 */
export function Costs({ items, cap = 10, highlightedCount = 4, unit = "R$", offset = 0 }) {
  /** @param {number} vertex */
  const position = (vertex) => (vertex / cap) * 100 + "%";
  return (
    <div className="cz-costs">
      <ul>
        {items.map(([name, min, max, price], i) => (
          <li key={name} data-top={offset + i < highlightedCount || undefined}>
            <div>
              <span>{offset + i + 1}º</span>
              <b>{name}</b>
              <em>{price}</em>
            </div>
            <div
              className="cz-costs-track relative h-[2cqw] mt-[1.2cqw] [background:var(--surface-1)]"
              aria-hidden="true"
            >
              <i style={{ left: position(min), width: `max(${position(max - min)}, 2.2cqw)` }} />
            </div>
          </li>
        ))}
      </ul>
      <p aria-hidden="true">
        <span>{unit} 0</span>
        <span>
          {unit} {cap / 2}
        </span>
        <span>
          {unit} {cap}
        </span>
      </p>
    </div>
  );
}

/**
 * O que é e o que não é: duas listas, a primeira com marcador cheio no acento, a segunda riscada e apagada.
 * @param {object} props
 * @param {string[]} props.is - Itens do que é.
 * @param {string[]} props.isNot - Itens do que não é.
 * @returns {import("react").JSX.Element} As duas listas do contraste.
 */
export function Contrast({ is, isNot }) {
  return (
    <div className="cz-contrast flex flex-col gap-[5cqw]">
      <section data-lado="e">
        <h3>É</h3>
        <ul>
          {is.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section data-lado="nao">
        <h3>Não é</h3>
        <ul>
          {isNot.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
/**
 * O placar da semana: sete quadradinhos, os `goal` primeiros cheios no acento e os outros tracejados, e a legenda embaixo. Desenho da conta, não registro de dias.
 * @param {object} props
 * @param {number} props.goal - Quantos dos sete dias ficam cheios.
 * @param {string} props.caption - Legenda embaixo dos quadradinhos.
 * @returns {import("react").JSX.Element} O placar semanal.
 */
export function Scoreboard({ goal, caption }) {
  return (
    <div className="cz-scoreboard">
      <ol aria-hidden="true">
        {DAYS.map((day, i) => (
          <li key={day} data-verde={i < goal || undefined}>
            {day}
          </li>
        ))}
      </ol>
      <p>{caption}</p>
    </div>
  );
}

const VERTICES = [
  [100, 34],
  [24, 150],
  [176, 150],
];
/**
 * O triângulo dos três protocolos: Treino no alto, Dieta e Sono embaixo, a ponta do protocolo atual no acento e as outras duas como links. `tips` = [nome, rótulo, href, atual],
 * na ordem treino, dieta, sono.
 * @param {object} props
 * @param {Array<[string, string, (string|null)?, boolean?]>} props.tips - Pontas: `[name, label, href?, current?]`; `href` null quando a ponta não leva a lugar nenhum.
 * @returns {import("react").JSX.Element} O triângulo com as três pontas.
 */
export function Triangle({ tips }) {
  return (
    <svg
      className="cz-triangle"
      viewBox="0 0 200 196"
      role="group"
      aria-label="Treino, dieta e sono"
    >
      <polygon points={VERTICES.map((vertex) => vertex.join(",")).join(" ")} />
      {tips.map(([name, label, href, current], i) => {
        const [x, y] = VERTICES[i];
        const above = i === 0;
        const labels = (
          <>
            <circle cx={x} cy={y} r="8" data-atual={current || undefined} />
            <text x={x} y={above ? y - 26 : y + 26} textAnchor="middle">
              <tspan className="[font:700_16px/1_var(--heading)] tracking-[.03em] uppercase" x={x}>
                {name}
              </tspan>
              <tspan className="[font:400_8.6px/1_var(--running)] [opacity:.8]" x={x} dy="12">
                {label}
              </tspan>
            </text>
          </>
        );
        return href ? (
          <a key={name} href={href} aria-label={name + ", " + label}>
            {labels}
          </a>
        ) : (
          <g key={name}>{labels}</g>
        );
      })}
    </svg>
  );
}

/**
 * Os passos de um gesto, numerados (é uma sequência): o número grande no acento, o nome do passo e o que fazer. `steps` = [nome, texto].
 * @param {object} props
 * @param {number} [props.offset=0] - Posição inicial quando a sequência continua em outra página.
 * @param {Array<[string, string]>} props.steps - Passos: `[name, body]`.
 * @returns {import("react").JSX.Element} A lista numerada de passos.
 */
export function Steps({ steps, offset = 0 }) {
  return (
    <ol className="cz-steps" start={offset + 1}>
      {steps.map(([name, body], i) => (
        <li key={name}>
          <b aria-hidden="true">{offset + i + 1}</b>
          <div>
            <h3>{name}</h3>
            <p>{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * O erro que se repete, riscado, e a autocorreção que o desfaz, num quadro só e com o rótulo na própria linha.
 * @param {object} props
 * @param {string} props.mistake - O erro, mostrado riscado.
 * @param {string} props.correction - A autocorreção.
 * @returns {import("react").JSX.Element} O quadro do erro e da correção.
 */
export function Mistake({ mistake, correction }) {
  return (
    <div className="cz-error [padding:3.5cqw_4cqw] [border-left:.9cqw_solid_var(--line-strong)] [background:var(--surface-1)]">
      <p>
        <b>Erro comum</b>
        <s>{mistake}</s>
      </p>
      <p>
        <b>Autocorreção</b>
        {correction}
      </p>
    </div>
  );
}

/**
 * A linha de abertura da página, com a ideia que conduz a leitura.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da linha.
 * @returns {import("react").JSX.Element} O parágrafo de abertura.
 */
export const Lead = ({ children }) => <p className="cz-lead">{children}</p>;

/**
 * A nota pequena alinhada à direita, no fim da página.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da nota.
 * @returns {import("react").JSX.Element} O parágrafo da nota.
 */
export const Note = ({ children }) => <p className="cz-note">{children}</p>;

/**
 * A manchete de uma abertura de matéria.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto da manchete.
 * @returns {import("react").JSX.Element} O título grande.
 */
export const Headline = ({ children }) => <h2 className="cz-headline">{children}</h2>;

/**
 * Um parágrafo de corpo, com respiro acima e largura limitada.
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Texto do parágrafo.
 * @returns {import("react").JSX.Element} O parágrafo de corpo.
 */
export const Paragraph = ({ children }) => <p className="cz-prose">{children}</p>;

/**
 * Uma palavra solta, gigante, na cor de destaque; não é a palavra de impacto (ver `Impact`).
 * @param {object} props
 * @param {import("react").ReactNode} props.children - A palavra.
 * @returns {import("react").JSX.Element} A palavra gigante.
 */
export const BigWord = ({ children }) => <p className="cz-word">{children}</p>;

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

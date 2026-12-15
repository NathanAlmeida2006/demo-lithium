import { Fragment } from "react";
import { NUMBER_COLUMN_PATTERN, readTableRows } from "../../domain/tables.js";

/**
 * O texto das sessões chega do pipeline em markdown mínimo, e vira elemento
 * aqui, sempre como JSX: o conteúdo nunca é interpretado como HTML.
 */

// Negrito, itálico e código. A nota numerada `[12]` sai do card: as referências ficam em Ajustes.
const INLINE_MARKS = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
const NOTE_PATTERN = /\s*\[\d{1,2}\]/g;
const ITEM_START_PATTERN = /^\s*(?:\d+\.|[-·])\s/;
const ITEM_BREAK_PATTERN = /\n(?=\s*(?:\d+\.|[-·])\s)/;

// Uma `.word` por palavra, com o espaço fora dela: a justificação continua valendo.
/**
 * @param {string} text
 * @param {string|number} key
 */
const splitIntoWords = (text, key) =>
  text.split(/(\s+)/).map((part, index) =>
    part.trim() ? (
      <span className="word" key={key + "-" + index}>
        {part}
      </span>
    ) : (
      part
    ),
  );

/**
 * Texto de uma linha só, com negrito, itálico e código. `shouldSplitWords` fatia o texto para a manchete acender;
 * quem fatia é o React, então nada reescreve o nó por fora.
 * @param {object} props
 * @param {string} props.text - Texto com marcas de markdown mínimo.
 * @param {boolean} [props.shouldSplitWords=false] - Envolve cada palavra num `span` para a manchete acender.
 * @param {boolean} [props.shouldSplitLetters=false] - Envolve as letras para o efeito de digitação.
 * @returns {import("react").ReactNode} O texto já com as marcas viradas em elementos (uma lista de nós, como `Fragment`s).
 */
export function InlineText({ text, shouldSplitWords = false, shouldSplitLetters = false }) {
  /**
   * @param {string} segment
   * @param {number} index
   */
  const renderSegment = (segment, index) => {
    if (shouldSplitLetters) {
      return Array.from(segment.normalize("NFC"), (letter, position) =>
        /\s/u.test(letter) ? (
          letter
        ) : (
          <span data-impact-letter="" key={position}>
            {letter}
          </span>
        ),
      );
    }
    return shouldSplitWords ? splitIntoWords(segment, index) : segment;
  };
  return String(text)
    .replace(NOTE_PATTERN, "")
    .split(INLINE_MARKS)
    .map((part, i) => {
      if (part.startsWith("**"))
        return <strong key={i}>{renderSegment(part.slice(2, -2), i)}</strong>;
      if (part.startsWith("*")) return <em key={i}>{renderSegment(part.slice(1, -1), i)}</em>;
      if (part.startsWith("`")) {
        const code = part.slice(1, -1);
        return <span key={i}>{shouldSplitLetters ? renderSegment(code, i) : code}</span>;
      }
      return <Fragment key={i}>{renderSegment(part, i)}</Fragment>;
    });
}

// Célula longa é frase, não dado: em coluna, o olho não acha onde começa nem onde acaba.
const LONG_CELL_LENGTH = 60;
// Cabeçalho que só posiciona a célula (passo, contato, esquerda...) não precisa aparecer como rótulo.
const NO_LABEL_COLUMN = /^(marca|#|passo|contato|esquerda|direita|nome|fala|texto)\b/i;

/**
 * Tabela de texto corrido como lista: um item por linha, uma frase por célula, sem colunas. `isNumbered` vem da tabela inteira.
 * @param {object} props
 * @param {string[]} props.header - Cabeçalho da tabela, usado como rótulo de cada célula.
 * @param {string[][]} props.body - Linhas da tabela, sem o cabeçalho.
 * @param {boolean} props.isNumbered - Verdadeiro quando a primeira coluna é número de item.
 * @returns {import("react").JSX.Element} A lista de itens.
 */
function TableList({ header, body, isNumbered }) {
  const startIndex = isNumbered ? 1 : 0;
  const items = body.map((row, rowIndex) => (
    <li key={rowIndex}>
      {row.slice(startIndex).map((cell, j) => {
        if (!cell.replace(/·/g, "").trim()) return null;
        const label = header[j + startIndex]?.replace(/\*/g, "");
        const hasLabel = label && !cell.startsWith("**") && !NO_LABEL_COLUMN.test(label);
        return (
          <p key={j}>
            {hasLabel && <strong>{label}: </strong>}
            <InlineText text={cell} />
          </p>
        );
      })}
    </li>
  ));
  // A lista começa no número da primeira linha.
  const firstNumber = isNumbered ? Number(body[0]?.[0]) : 1;
  return isNumbered ? (
    <ol className="list-table" start={firstNumber > 1 ? firstNumber : undefined}>
      {items}
    </ol>
  ) : (
    <ul className="list-table">{items}</ul>
  );
}

/**
 * Tabela em markdown: vira lista quando alguma célula é longa, e tabela de verdade quando cabe.
 * @param {object} props
 * @param {string[]} props.lines - Linhas da tabela em markdown, a primeira é o cabeçalho.
 * @returns {import("react").JSX.Element} A tabela ou a lista equivalente.
 */
function TableBlock({ lines }) {
  const [header = [], ...body] = readTableRows(lines, true);
  if (body.some((row) => row.some((cell) => cell.length > LONG_CELL_LENGTH))) {
    const isNumbered =
      NUMBER_COLUMN_PATTERN.test(header[0]?.replace(/\*/g, "")) &&
      body.every((row) => /^\d+$/.test(row[0]));
    return <TableList header={header} body={body} isNumbered={isNumbered} />;
  }
  return (
    <div className="table-adapted">
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            {header.map((cell, j) => (
              <th role="columnheader" scope="col" key={j}>
                <InlineText text={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {body.map((row, rowIndex) => (
            <tr role="row" key={rowIndex}>
              {row.map((cell, j) => (
                <td role="cell" key={j} data-rotulo={header[j]?.replace(/\*/g, "")}>
                  <InlineText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Lista numerada começa no número escrito, e cada item vira âncora `fonte-N` para o link da nota.
 * @param {object} props
 * @param {string} props.part - Bloco de texto que começa com itens (`1.` ou `-`).
 * @returns {import("react").JSX.Element} A lista, numerada quando o bloco começa com número.
 */
function ListBlock({ part }) {
  part = part.trim(); // Quebra antes do primeiro item virava um item vazio.
  const rawItems = part.split(ITEM_BREAK_PATTERN);
  const items = rawItems.map((item) => item.replace(ITEM_START_PATTERN, "").replace(/\n/g, " "));
  if (!/^\d/.test(part))
    return (
      <ul>
        {items.map((item, j) => (
          <li key={j}>
            <InlineText text={item} />
          </li>
        ))}
      </ul>
    );
  // O bloco começa com dígito (checado acima), então o `exec` sempre acha o número.
  const startNumber = Number(/** @type {RegExpExecArray} */ (/^\s*(\d+)/.exec(rawItems[0]))[1]);
  return (
    <ol start={startNumber}>
      {items.map((item, j) => (
        <li key={j} id={"fonte-" + (startNumber + j)}>
          <InlineText text={item} />
        </li>
      ))}
    </ol>
  );
}

// Acima disto o parágrafo é leitura, não manchete: acender palavra a palavra cansaria.
const MAX_HEADLINE_LENGTH = 180;

/**
 * Um bloco do texto: título de trecho, tabela, lista, citação, manchete ou parágrafo.
 * @param {object} props
 * @param {string} props.part - Bloco de texto, sem linhas em branco.
 * @param {boolean} [props.isHeadline=false] - Pede a manchete para este bloco, se ele for curto o bastante.
 * @returns {import("react").JSX.Element} O bloco já como elemento.
 */
function TextBlock({ part, isHeadline }) {
  const lines = part.trim().split("\n");
  // O título de trecho do markdown vira título de verdade: na seção ele organiza a leitura,
  // e no card ele já aparecia como "### alguma coisa", em texto cru.
  const heading = /^(#{2,4})\s+(.+)$/.exec(lines[0]);
  if (heading && lines.length === 1)
    return (
      <h3 className="copy-heading">
        <InlineText text={heading[2]} />
      </h3>
    );
  if (lines[0].startsWith("|")) return <TableBlock lines={lines} />;
  if (ITEM_START_PATTERN.test(part)) return <ListBlock part={part} />;
  if (lines[0].startsWith(">"))
    return (
      <blockquote>
        <InlineText text={lines.map((line) => line.replace(/^>\s?/, "")).join(" ")} />
      </blockquote>
    );
  if (isHeadline && part.length <= MAX_HEADLINE_LENGTH)
    return (
      <p className="headline">
        <InlineText text={part.replace(/\n/g, " ")} shouldSplitWords />
      </p>
    );
  return (
    <p>
      <InlineText text={part.replace(/\n/g, " ")} />
    </p>
  );
}

/**
 * `isHeadline`: o primeiro parágrafo curto abre o texto em escala de título, e acende.
 * @param {object} props
 * @param {string} [props.text=""] - Texto do módulo, com parágrafos separados por linha em branco.
 * @param {boolean} [props.isHeadline=false] - Abre o texto com a manchete.
 * @returns {import("react").JSX.Element} O texto do módulo.
 */
export function ModuleText({ text = "", isHeadline = false }) {
  return (
    <div className="copy-module">
      {text
        .split(/\n\s*\n/)
        .filter(Boolean)
        .map((part, i) => (
          <TextBlock key={i} part={part} isHeadline={isHeadline && i === 0} />
        ))}
    </div>
  );
}

/**
 * Enquanto o conteúdo do protocolo não chega, ou quando ele falha em chegar.
 * @param {object} props
 * @param {{content: object|null, error: string, retry: () => void}} props.loadState - Retorno de `useContent`.
 * @returns {import("react").JSX.Element|null} O aviso de espera ou de falha, ou nada quando o conteúdo chegou.
 */
export function ContentState({ loadState }) {
  if (loadState.content) return null;
  if (!loadState.error) return <p role="status">Preparando conteúdo…</p>;
  return (
    <div className="state-content" role="status">
      <p className="overtitle">(erro · conteúdo)</p>
      <p>{loadState.error}</p>
      <button className="button primary" data-seta="nenhuma" onClick={loadState.retry}>
        Tentar novamente
      </button>
    </div>
  );
}

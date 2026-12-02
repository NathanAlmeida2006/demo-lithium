/**
 * Linha separadora de tabela Markdown, como `|---|:---|`.
 */
const TABLE_SEPARATOR_PATTERN = /^\|[\s:|-]+\|?$/;
/**
 * Cabeçalho de coluna que traz o número da linha (marca, #, nº, número).
 */
export const NUMBER_COLUMN_PATTERN = /^(marca|#|nº|número)$/i;
/**
 * O leitor de conteúdo aceita bordas opcionais; o renderizador conserva seu contrato estrito.
 * @param {string[]} lines - Linhas da tabela, separador incluído.
 * @param {boolean} [requireBorders=false] - Exige as barras de borda nas pontas.
 * @returns {string[][]} Células de cada linha, sem o separador.
 */
export function readTableRows(lines, requireBorders = false) {
  return lines
    .filter((line) => !TABLE_SEPARATOR_PATTERN.test(line))
    .map((line) => {
      const cells = requireBorders
        ? line.split("|").slice(1, -1)
        : line
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|");
      return cells.map((cell) => cell.trim());
    });
}

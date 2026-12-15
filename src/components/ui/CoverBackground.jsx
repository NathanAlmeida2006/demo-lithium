import { DotField } from "./DotField.jsx";

/**
 * As pontas soltas da capa da Chapa 3 (`TriangulosSoltos`): dez triângulos
 * vagando pela seção, cada um com duração e atraso próprios, e o desalinho de
 * fase é o que lê como aleatório, sem laço de JS. Ornamento: somem sob
 * movimento reduzido.
 */
const TRIANGLE_INDEXES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * O fundo da capa da Chapa 3: grade e malha de pontos, com as pontas soltas por cima.
 * @param {{hasDots?: boolean}} [props] - Mostra a malha de pontos no fundo.
 * @returns {import("react").JSX.Element} O fundo, para ser posto atrás do conteúdo da capa.
 */
export function CoverBackground({ hasDots = true } = {}) {
  return (
    <>
      {hasDots && <DotField variant="capa" />}
      {TRIANGLE_INDEXES.map((index) => (
        <svg
          key={index}
          className={"today-tip today-tip--" + index}
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          <path d="M71.6 12.5L128.4 12.5L100.0 58.0Z" />
        </svg>
      ))}
    </>
  );
}

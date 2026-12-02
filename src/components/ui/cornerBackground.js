/**
 * A cor média de um quadradinho de 16 px (maior que isso, o ruído do WebP nos primeiros pixels some) da imagem, com o canto de cima à esquerda em (x, y).
 * @param {HTMLImageElement} img
 * @param {number} x
 * @param {number} y
 * @param {CanvasRenderingContext2D} ctx
 * @returns {number[]} Canais R, G e B.
 */
function getColorAt(img, x, y, ctx) {
  ctx.drawImage(img, x, y, 16, 16, 0, 0, 1, 1);
  return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

/**
 * O fundo que continua o da imagem: lê a cor ao longo das duas bordas que encostam no que sobra em volta dela
 * (`object-fit: contain`, ou o quadro de um cartão) e devolve dois degradês de vários pontos, um por borda. `isLeftRight`
 * diz onde sobra: nas laterais (imagem em pé num quadro quadrado) ou em cima e embaixo; sem dizer, vale a proporção da
 * própria imagem. Só as duas pontas não bastam: o fundo das imagens tem um degradê que não é reto (mais escuro no canto,
 * como na remada sentada) e a faixa aparecia. Lança se o canvas não deixar ler.
 * @param {HTMLImageElement} img - Imagem já carregada.
 * @param {boolean} [isLeftRight] - Verdadeiro quando a faixa cai nas laterais.
 * @returns {string} Valor de `background` em CSS, com os dois degradês.
 * @throws {Error} Quando o canvas não consegue ler a imagem.
 */
export function getCornerBackground(img, isLeftRight = img.naturalHeight > img.naturalWidth) {
  // Sem canvas 2D (raro), o getContext devolve null e o primeiro drawImage lança: quem chama já aguenta esse erro.
  const ctx = /** @type {CanvasRenderingContext2D} */ (
    Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", {
      willReadFrequently: true,
    })
  );
  // Recuado 12 px da borda: as primeiras linhas das imagens são de um cinza neutro (#eee) e o fundo de verdade, logo
  // adiante, tem um leve tom azulado (#eeedf0). Quem lê a ponta pinta a faixa de outro tom.
  const inset = 12;
  const pointCount = 7;
  const { naturalWidth: width, naturalHeight: height } = img;
  const [length, thickness] = isLeftRight ? [height, width] : [width, height];
  /** @param {number} i */
  const pointAt = (i) => Math.round(inset + ((length - 16 - 2 * inset) * i) / (pointCount - 1));
  /** @param {number} fixed */
  const edge = (fixed) =>
    Array.from({ length: pointCount }, (_, i) =>
      isLeftRight
        ? getColorAt(img, fixed, pointAt(i), ctx)
        : getColorAt(img, pointAt(i), fixed, ctx),
    );
  const edges = [edge(inset), edge(thickness - 16 - inset)];
  // Um objeto da cena encostado na borda (cabo, anilha, pé da máquina) não é fundo: o ponto que destoa da mediana leva a mediana.
  const allColors = edges.flat();
  const median = [0, 1, 2].map(
    (channel) =>
      allColors.map((color) => color[channel]).sort((a, b) => a - b)[allColors.length >> 1],
  );
  /**
   * @param {number[][]} colors
   * @param {string} direction
   */
  const gradient = (colors, direction) =>
    `linear-gradient(${direction}${colors.map((color) => `rgb(${(Math.abs(color[0] - median[0]) > 30 ? median : color).join(" ")})`).join(", ")})`;
  return isLeftRight
    ? `${gradient(edges[0], "")} left / 50% 100% no-repeat, ${gradient(edges[1], "")} right / 50% 100% no-repeat`
    : `${gradient(edges[0], "to right, ")} top / 100% 50% no-repeat, ${gradient(edges[1], "to right, ")} bottom / 100% 50% no-repeat`;
}

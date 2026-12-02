import { useEffect, useRef, useState } from "react";
import { getCornerBackground } from "./cornerBackground.js";

/**
 * A imagem de execução com o fundo do próprio elemento pintado da cor dos cantos dela. O fundo das imagens não é um
 * cinza só (a maioria é #eee, mas há #eaeaec e degradês nos cantos), e uma cor fixa no `object-fit: contain` deixava uma
 * faixa visível. Enquanto não leu, ou se a leitura falhar, o fundo é o da CSS. As demais props vão para o `img`.
 * @param {import("react").ImgHTMLAttributes<HTMLImageElement> & {src: string}} props - `src` é o endereço da imagem; trocá-lo refaz a leitura das cores. `style` é somado ao fundo calculado.
 * @returns {import("react").JSX.Element} A imagem, com o fundo que continua a cor das bordas.
 */
export function SeamlessImage({ style, ...props }) {
  const [background, setBackground] = useState(/** @type {string|null} */ (null));
  const imageRef = useRef(/** @type {HTMLImageElement|null} */ (null));
  // A faixa cai nas laterais quando o quadro é mais largo que a imagem, e em cima e embaixo quando é mais alto: quem
  // decide é a proporção do quadro, não a da imagem (uma imagem quadrada numa ficha 4:3 sobra dos lados).
  const readBackground = () => {
    const element = imageRef.current;
    if (!element?.complete || !element.naturalWidth) return;
    try {
      setBackground(
        getCornerBackground(
          element,
          element.clientHeight
            ? element.clientWidth / element.clientHeight >
                element.naturalWidth / element.naturalHeight
            : undefined,
        ),
      );
    } catch {
      /* sem canvas: fica o da CSS */
    }
  };
  // Imagem que já veio do cache pode ter carregado antes do React pôr o `onLoad`; o quadro muda de proporção com a tela.
  useEffect(() => {
    readBackground();
    const observer = new ResizeObserver(readBackground);
    // O efeito só roda depois do mount, com o `img` já na página.
    observer.observe(/** @type {HTMLImageElement} */ (imageRef.current));
    return () => observer.disconnect();
  }, [props.src]);
  return (
    <img
      alt=""
      {...props}
      ref={imageRef}
      onLoad={readBackground}
      style={background ? { ...style, background: background + ", #eee" } : style}
    />
  );
}

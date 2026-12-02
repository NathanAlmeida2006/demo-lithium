import { useEffect, useRef, useState } from "react";
import { getCornerBackground } from "../ui/cornerBackground.js";

/**
 * A imagem do exercício num quadro da cor do fundo dela: o quadro lê os cantos da imagem (`getCornerBackground`) e a metade de
 * cima leva o degradê dos cantos de cima, a de baixo o dos de baixo. A imagem não leva efeito nenhum. Enquanto não leu, ou
 * se a leitura falhar, o quadro fica em #eee. Com duas posições, a final fica sobre a inicial e a CSS alterna as duas
 * (parada com movimento reduzido).
 * @param {object} props
 * @param {string[]} props.images - Endereços das posições, na ordem inicial, final.
 * @returns {import("react").JSX.Element} O quadro com a imagem.
 */
export function CardPhoto({ images }) {
  const [src, end] = images;
  const [background, setBackground] = useState(/** @type {string|null} */ (null));
  const ref = useRef(/** @type {HTMLImageElement|null} */ (null));
  const readBackground = () => {
    try {
      // Só é chamada pelo `onLoad` da imagem ou por efeito que já checou `ref.current`: a imagem existe.
      setBackground(getCornerBackground(/** @type {HTMLImageElement} */ (ref.current), false));
    } catch {
      /* sem canvas: fica o #eee */
    }
  };
  // Imagem que já veio do cache pode ter carregado antes do React pôr o `onLoad`.
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) readBackground();
  }, [src]);
  return (
    <span
      className="exercise-card-photo grid place-items-center w-full h-full [border-left:var(--thread)] bg-[#eee]"
      style={background ? { background: background + ", #eee" } : undefined}
      aria-hidden="true"
    >
      <img ref={ref} src={src} alt="" decoding="async" onLoad={readBackground} />
      {end && <img className="exercise-card-end" src={end} alt="" decoding="async" />}
    </span>
  );
}

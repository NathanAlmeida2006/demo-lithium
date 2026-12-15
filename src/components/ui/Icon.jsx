/** @type {Record<string, string>} */
const ICON_PATHS = {
  hoje: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  trilha: "M5 4h5v5H5ZM14 15h5v5h-5ZM7.5 9v8h6.5M10 6.5h7V15",
  eu: "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7",
  registros: "M6 3h12v18H6ZM9 7h6M9 11h6M9 15h4",
  treino: "M3 8v8M6 5v14M18 5v14M21 8v8M6 12h12",
  dieta: "M5 3v7M2 3v4a3 3 0 0 0 6 0V3M5 10v11M19 3c-5 4-5 9 0 9V3v18",
  scale:
    "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 11a4 4 0 0 1 8 0m-4 0 1-2",
  sono: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  seta: "M5 12h14M13 6l6 6-6 6",
  descer: "M12 5v14M6 13l6 6 6-6",
  check: "m5 12 4 4L19 6",
  alerta: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 7.5v5M12 16h.01",
  cadeado: "M5 10h14v11H5ZM8 10V6a4 4 0 0 1 8 0v4M12 14v3",
  mais: "M12 5v14M5 12h14",
  menos: "M5 12h14",
  fechar: "m6 6 12 12M6 18 18 6",
  alvo: "M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6M8 12h8M12 8v8",
  offline: "m3 3 18 18M2 8c5-4 12-4 20 0M5 12c3-3 9-3 14 0M9 16c2-1 4-1 6 0M12 20h.01",
  salvo: "M3 3h15l3 3v15H3ZM7 3v6h10V3M7 21v-8h10v8",
  medalha: "M7 3h10v9l-5 3-5-3ZM9 14l-2 7 5-2 5 2-2-7",
  som: "M3 9h4l5-4v14l-5-4H3ZM16 9c1.5 1.5 1.5 4.5 0 6M19 6c3.5 3.5 3.5 8.5 0 12",
  mudo: "M3 9h4l5-4v14l-5-4H3ZM16 9l6 6M22 9l-6 6",
  sol: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1",
  imagem: "M3 4h18v16H3ZM3 16l5-5 4 4 3-3 6 6M16 8.5a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0Z",
  raio: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
  // O Compartilhar do iPhone: a caixa aberta em cima e a seta saindo dela.
  compartilhar: "M8 9H5v12h14V9h-3M12 3v12M8 7l4-4 4 4",
  ajuda:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1v1M12 17v.01",
};
// A aba Exercícios usa o halter do treino: é o mesmo gesto, visto por outra porta.
ICON_PATHS.exercicios = ICON_PATHS.treino;
// Caixa real (x, y, largura, altura) dos ícones da barra: cada um é redimensionado para ocupar a mesma área visual.
/** @type {Record<string, number[]>} */
const ICON_BOXES = {
  hoje: [3, 3, 18, 18],
  trilha: [5, 4, 14, 16],
  eu: [4, 3, 16, 18],
  registros: [6, 3, 12, 18],
  treino: [3, 5, 18, 14],
  exercicios: [3, 5, 18, 14],
};
const TARGET_AREA = 17;

/**
 * Enquadra o ícone: o viewBox e a espessura do traço, para ocupar a mesma área visual.
 * @param {string} name - Nome do ícone.
 * @returns {{viewBox: string, strokeWidth: number}} Viewbox e espessura do traço.
 */
function getIconFrame(name) {
  const box = ICON_BOXES[name];
  if (!box) return { viewBox: "0 0 24 24", strokeWidth: 1.5 };
  const [x, y, w, h] = box;
  const side = (24 * Math.sqrt(w * h)) / TARGET_AREA;
  return {
    viewBox: [x + w / 2 - side / 2, y + h / 2 - side / 2, side, side]
      .map((v) => +v.toFixed(2))
      .join(" "),
    strokeWidth: +((1.5 * side) / 24).toFixed(3),
  };
}

/**
 * Ícone de linha da barra e das telas. Nome sem desenho cai no alvo.
 * @param {object} props
 * @param {string} props.name - Nome do ícone (`hoje`, `treino`, `alvo`...).
 * @param {number} [props.size=22] - Lado do ícone, em pixels.
 * @returns {import("react").JSX.Element} O SVG, escondido de leitores de tela.
 */
export function Icon({ name, size = 22 }) {
  const { viewBox, strokeWidth } = getIconFrame(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name] || ICON_PATHS.alvo} />
    </svg>
  );
}

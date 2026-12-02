import { useEffect, useRef } from "react";
import { isMotionReduced } from "../../sensory/tokens.js";
import { PieceErrorBoundary } from "../../app/ScreenError.jsx";

/**
 * O campo de pontos da landing (`DotField.jsx`), em tres variantes:
 *
 *   `malha` - grade regular com deslocamento senoidal, ponto de 1 bit em
 *   `--bone`, nenhuma cor propria. Hoje nenhuma tela a usa sozinha: e a base da `capa`.
 *
 *   `capa` - o fundo da capa da Chapa 3: a malha, com ponto mais forte, onda
 *   mais alta e os fios de grade por tras. Fundo das capas das telas e de paginas dos cartazes.
 *
 *   `estelar` - campo estelar: pontos com profundidade (z) cada um na sua
 *   velocidade de deriva e sua fase de cintilar, sem grade por tras. Fundo dos
 *   blocos das telas e de paginas dos cartazes.
 *
 * Carrega a mesma pendencia do TR-03 ("faisca ou particula"). Reprovado o
 * teste, o conserto e trocar o componente por `null` em a tela que o renderiza.
 *
 * As tres travas de custo da landing: so anima na tela, movimento reduzido
 * pinta um quadro e para, densidade com teto.
 */
const SPACING = 22;
const MAX_DOTS = 1400;
const GRID_STEP = 160;
/** A estelar ocupa so os 95% de cima da caixa, e apaga no ultimo 15% do caminho ate ali. */
const FLOOR_RATIO = 0.95;
const FADE_RATIO = 0.15;

/**
 * As estrelas da `estelar`, com profundidade (z) e fase de cintilar fixas na semente.
 * @param {number} count
 */
function seedStars(count) {
  let seed = 20260907;
  const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const stars = [];
  for (let i = 0; i < count; i += 1)
    stars.push({
      x: random(),
      y: random(),
      depth: 0.25 + random() * 0.75,
      phase: random() * 6.28,
      accent: random() < 0.06,
    });
  return stars;
}

/**
 * O canvas do campo de pontos, sem a rede de proteção. Ver `DotField`.
 * @param {object} props
 * @param {"malha"|"capa"|"estelar"} [props.variant="malha"] - Variante do campo.
 * @returns {import("react").JSX.Element} O canvas, que é decorativo e fica escondido de leitores de tela.
 */
function DotFieldInner({ variant = "malha" }) {
  const canvasRef = useRef(/** @type {HTMLCanvasElement|null} */ (null));

  useEffect(() => {
    // O efeito roda depois do mount, com o `<canvas>` já na página.
    const canvas = /** @type {HTMLCanvasElement} */ (canvasRef.current);
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const isCover = variant === "capa";
    const isStarField = variant === "estelar";
    let width = 0;
    let height = 0;
    let spacing = SPACING;
    let dotColor = "";
    let lineColor = "";
    let accentColor = "";
    let frame = 0;
    let isLive = false;
    /** @type {ReturnType<typeof seedStars>} */
    let stars = [];

    const readColors = () => {
      const style = getComputedStyle(canvas);
      dotColor = style.getPropertyValue("--bone").trim() || "#ededf0";
      lineColor = style.getPropertyValue("--line").trim() || "#2c2c33";
      accentColor = style.getPropertyValue("--accent-interface").trim() || dotColor;
    };
    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      spacing = isCover ? 26 : SPACING;
      while ((width / spacing) * (height / spacing) > MAX_DOTS) spacing += 2;
      if (isStarField) {
        const target = Math.max(60, Math.min(260, Math.round((width * height) / 5500)));
        if (stars.length !== target) stars = seedStars(target);
      }
      readColors();
    };
    const paintGrid = () => {
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (let x = GRID_STEP / 2; x < width; x += GRID_STEP) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
      }
      for (let y = GRID_STEP / 2; y < height; y += GRID_STEP) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
      }
      ctx.stroke();
    };
    // A estelar: cada estrela deriva na sua velocidade (z perto = mais rapida e mais
    // clara, como se passasse voando), e o campo emenda de novo nas bordas. Os 5% de
    // baixo da caixa ficam vazios: a estrela desce so ate o PISO e some antes dele.
    /** @param {number} time */
    const paintStars = (time) => {
      for (const star of stars) {
        const nextX = (star.x + time * 0.000015 * star.depth) % 1;
        const nextY = (star.y + time * 0.000009 * star.depth) % 1;
        const x = nextX * width;
        const y = nextY * height * FLOOR_RATIO;
        const twinkle = 0.6 + Math.sin(time * 0.0018 + star.phase) * 0.4;
        const fade = Math.min(1, (1 - nextY) / FADE_RATIO);
        const alpha = Math.min(1, (0.12 + star.depth * 0.6) * twinkle) * fade;
        if (alpha < 0.04) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = star.accent ? accentColor : dotColor;
        const size = star.depth > 0.75 ? 2 : star.depth > 0.45 ? 1.5 : 1;
        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
      ctx.globalAlpha = 1;
    };
    // A mesma conta manda no deslocamento e na opacidade: ponto alto aparece,
    // ponto baixo some, e a malha le como relevo em vez de chuvisco.
    /** @param {number} time */
    const paint = (time) => {
      ctx.clearRect(0, 0, width, height);
      if (isStarField) return paintStars(time);
      // A capa usa os numeros da Chapa 3: grade por tras, ponto mais forte e onda mais alta.
      if (isCover) paintGrid();
      const [base, gain, amplitude] = isCover ? [0.06, 0.34, 9] : [0.05, 0.3, 7];
      ctx.fillStyle = dotColor;
      for (let x = spacing / 2; x < width; x += spacing) {
        for (let y = spacing / 2; y < height; y += spacing) {
          const wave =
            Math.sin(x * 0.011 + time * 0.00042) * Math.cos(y * 0.013 - time * 0.00031) +
            Math.sin((x + y) * 0.006 + time * 0.00019);
          const alpha = base + Math.max(0, wave) * gain;
          if (alpha <= 0.07) continue;
          ctx.globalAlpha = alpha;
          ctx.fillRect(Math.round(x), Math.round(y + wave * amplitude), 1.5, 1.5);
        }
      }
      ctx.globalAlpha = 1;
    };
    // Parado, repinta o ultimo instante: sob movimento reduzido o quadro unico
    // nao pode mudar so porque a janela ou o tema mudaram.
    let instant = 0;
    /** @param {number} time */
    const loop = (time) => {
      if (!isLive) return;
      instant = time;
      paint(time);
      frame = requestAnimationFrame(loop);
    };

    measure();
    paint(instant);
    const handleResize = () => {
      measure();
      if (!isLive) paint(instant);
    };
    // O canvas e medido no layout de agora; se a caixa muda depois (CSS, fonte ou conteudo
    // chegando apos o F5), o bitmap velho esticado vira retangulo. Observa a caixa, nao so a janela.
    const sizeObserver = "ResizeObserver" in window ? new ResizeObserver(handleResize) : null;
    sizeObserver
      ? sizeObserver.observe(canvas)
      : window.addEventListener("resize", handleResize, { passive: true });
    // O tema troca no `html`; a cor do ponto precisa acompanhar.
    const themeObserver = new MutationObserver(() => {
      readColors();
      if (!isLive) paint(instant);
    });
    themeObserver.observe(document.documentElement, { attributeFilter: ["data-theme"] });

    let visibilityObserver = null;
    if (!isMotionReduced() && "IntersectionObserver" in window) {
      visibilityObserver = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !isLive) {
          isLive = true;
          frame = requestAnimationFrame(loop);
        } else if (!entry.isIntersecting && isLive) {
          isLive = false;
          cancelAnimationFrame(frame);
        }
      });
      visibilityObserver.observe(canvas);
    }
    return () => {
      isLive = false;
      cancelAnimationFrame(frame);
      visibilityObserver?.disconnect();
      themeObserver.disconnect();
      sizeObserver?.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [variant]);

  return <canvas className="dot-field" ref={canvasRef} aria-hidden="true" />;
}

// Rede própria: se o campo quebra, some só ele; a tela fica.
/**
 * Campo de pontos decorativo, em canvas, para o fundo de capas e blocos.
 * @param {object} props
 * @param {"malha"|"capa"|"estelar"} [props.variant="malha"] - Variante do campo.
 * @returns {import("react").JSX.Element} O campo, ou nada se ele quebrar.
 */
export const DotField = (props) => (
  <PieceErrorBoundary>
    <DotFieldInner {...props} />
  </PieceErrorBoundary>
);

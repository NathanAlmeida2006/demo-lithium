import Lenis from "lenis";
import { getDuration, isMotionReduced } from "./tokens.js";

/**
 * Lenis, com os defaults do estúdio que o escreveu: `lerp 0.1`, `anchors:
 * true`. Não invente valores; foram calibrados em milhões de sessões.
 *
 * Três coisas que importam, e valem ainda mais no app que na landing:
 *
 *   - `syncTouch` fica em `false`, então no celular a rolagem é a do sistema,
 *     com o momentum do próprio iOS e Android. O Lenis só assume roda e
 *     trackpad. O app é principalmente celular: sequestrar o toque nativo é a
 *     forma mais rápida de um app parecer site.
 *   - `anchors` fica desligado: as rotas do app são hash (`#/hoje`), não
 *     âncora de seção, e o Lenis leria cada uma como alvo inexistente.
 *   - `respectReducedMotion` é da própria biblioteca: ela força o `lerp` para
 *     1 e mantém a instância viva. Não desligue o Lenis para isso.
 *
 * O laço de quadros é nosso, e não o `autoRaf`: ele só anda o que a roda ou o
 * `scrollToTarget` puseram em movimento e para quando a rolagem suave termina. Com
 * `autoRaf` eram 60 a 120 quadros por segundo a vida toda, com a tela parada e
 * no celular, onde o Lenis nem suaviza nada.
 */
/** @type {Lenis|null} */
let instance = null;
let frame = 0;
let frameInterval = 1000 / 60;

/**
 * Anda o Lenis até a rolagem suave acabar. O primeiro passo vale um quadro, como no `autoRaf`: o relógio do Lenis
 * parou no último quadro do laço anterior, e medido de lá ele pularia direto ao alvo.
 */
function wake() {
  const lenis = instance;
  if (frame || lenis?.isScrolling !== "smooth") return;
  let previous = 0;
  /** @param {number} now */
  const step = (now) => {
    if (previous) frameInterval = now - previous;
    else lenis.time = now - frameInterval;
    previous = now;
    lenis.raf(now);
    frame = lenis.isScrolling === "smooth" ? requestAnimationFrame(step) : 0;
  };
  frame = requestAnimationFrame(step);
}

/**
 * Liga o Lenis na janela e devolve a limpeza que o desliga.
 * @returns {() => void} Função que remove o ouvinte da roda e destrói o Lenis.
 */
export function startLenis() {
  if (typeof window === "undefined") return () => {};
  const lenis = (instance = new Lenis({ lerp: 0.1 }));
  // Depois do Lenis, que ouve a mesma janela e já pôs a roda em movimento.
  window.addEventListener("wheel", wake, { passive: true });
  return () => {
    window.removeEventListener("wheel", wake);
    cancelAnimationFrame(frame);
    frame = 0;
    lenis.destroy();
    if (instance === lenis) instance = null;
  };
}

/**
 * Leva o exercício à tela enquanto os cartões mudam de altura.
 * @param {Element} target - Cartão que acabou de abrir.
 * @returns {() => void} Cancela a rolagem quando outro cartão abre ou a tela sai.
 */
export function scrollToTarget(target) {
  const barHeight = document.querySelector(".demo-bar")?.getBoundingClientRect().height ?? 0;
  const inset = Math.max(barHeight + 24, window.innerHeight * 0.18);
  const duration = isMotionReduced() ? 0 : getDuration("--motion-celebration");
  const input = new window.AbortController();
  let frame = 0;
  let firstFrame = 0;
  let initialTop = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    input.abort();
  };
  /** @param {number} now */
  const follow = (now) => {
    if (!target.isConnected) {
      stop();
      return;
    }
    if (!firstFrame) {
      firstFrame = now;
      initialTop = target.getBoundingClientRect().top;
      if (instance?.isScrolling === "smooth") {
        instance.scrollTo(window.scrollY, { immediate: true, force: true });
      }
    }
    const progress = duration ? Math.min(1, (now - firstFrame) / duration) : 1;
    const eased = progress * progress * (3 - 2 * progress);
    const desiredTop = initialTop + (inset - initialTop) * eased;
    const offset = target.getBoundingClientRect().top - desiredTop;
    // A posição real acompanha o recolhimento do cartão anterior no mesmo quadro.
    if (Math.abs(offset) > 0.5)
      window.scrollTo({ top: window.scrollY + offset, behavior: "instant" });
    if (progress < 1) frame = requestAnimationFrame(follow);
    else stop();
  };

  const options = { passive: true, signal: input.signal };
  window.addEventListener("wheel", stop, options);
  window.addEventListener("touchmove", stop, options);
  frame = requestAnimationFrame(follow);
  return stop;
}

/**
 * Leva a rolagem ao topo, sem suavizar, na troca de tela.
 */
export function scrollToTop() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0, behavior: "instant" });
}

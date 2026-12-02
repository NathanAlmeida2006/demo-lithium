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
 * Acompanha a mudança de exercício com uma rolagem curta. Respeita movimento reduzido.
 * @param {Element} target - Elemento que a rolagem deve alcançar.
 */
export function scrollToTarget(target) {
  // Cabe na tela: fica no meio. Mais alto que ela: o topo aparece, com folga.
  const { height, top } = target.getBoundingClientRect();
  const barHeight = document.querySelector(".demo-bar")?.getBoundingClientRect().height ?? 0;
  const offset =
    height < window.innerHeight * 0.6 ? -(window.innerHeight - height) / 2 : -24 - barHeight;
  const destination = window.scrollY + top + offset;
  const immediate = isMotionReduced();
  // O próximo cartão pode alterar a altura da página no mesmo quadro.
  if (instance) {
    instance.resize();
    instance.scrollTo(destination, {
      force: true,
      immediate,
      duration: getDuration("--motion-celebration") / 1000,
      easing: (progress) => 1 - (1 - progress) ** 3,
    });
    wake();
  } else {
    window.scrollTo({ top: destination, behavior: immediate ? "instant" : "smooth" });
  }
}

/**
 * Leva a rolagem ao topo, sem suavizar, na troca de tela.
 */
export function scrollToTop() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0, behavior: "instant" });
}

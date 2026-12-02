import { useEffect, useRef } from "react";
import { isMotionReduced } from "./tokens.js";

const PULSE_STEPS = [
  { backgroundColor: "transparent", color: "var(--bone)" },
  { backgroundColor: "var(--accent-interface)", color: "var(--on-accent)", offset: 0.25 },
  { backgroundColor: "var(--accent-interface)", color: "var(--on-accent)", offset: 0.75 },
  { backgroundColor: "transparent", color: "var(--bone)" },
];
const DURATION_MS = 4000;
const STEP_MS = 1000;

/**
 * O pulso do raio da barra superior, em intervalos sorteados: o fundo acende em
 * 1 s, fica cheio na cor do tema por 2 s e apaga em 1 s. Devolve a ref para pôr
 * no elemento que pulsa. Com `seletor`, a ref vai no contêiner e o pulso desce
 * em cascata pelos elementos que casam com ele, em ordem: cada um começa quando
 * o anterior acabou de acender. Com movimento reduzido, não pulsa.
 * @param {string} [selector] - Seletor dos elementos que pulsam em cascata, dentro da ref.
 * @returns {{ current: Element | null }} Ref para o elemento (ou o contêiner, com `selector`).
 */
export function usePulse(selector) {
  const target = useRef(/** @type {Element|null} */ (null));
  useEffect(() => {
    if (isMotionReduced()) return;
    /** @type {ReturnType<typeof setTimeout>} */
    let timer;
    const pulse = () => {
      const node = target.current;
      const targets = !node ? [] : selector ? [...node.querySelectorAll(selector)] : [node];
      targets.forEach((element, index) =>
        element.animate(PULSE_STEPS, {
          duration: DURATION_MS,
          delay: index * STEP_MS,
          easing: "ease-in-out",
        }),
      );
      timer = setTimeout(
        pulse,
        DURATION_MS + Math.max(targets.length - 1, 0) * STEP_MS + 1000 + Math.random() * 5000,
      );
    };
    timer = setTimeout(pulse, 1200 + Math.random() * 2000);
    return () => clearTimeout(timer);
  }, [selector]);
  return target;
}

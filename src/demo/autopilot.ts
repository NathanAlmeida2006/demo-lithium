/**
 * No celular da landing ninguém toca na demo: ela se usa sozinha, registrando um treino em laço. O dedo aperta os botões
 * de verdade, então a animação mostra sempre a tela atual do app.
 */
import { start } from "../data/infra/repository.ts";

const OPEN_EXERCISE = '.log-exercise[data-aberto="true"]';
const FIND_INTERVAL_MS = 100;
const FIND_ATTEMPTS = 300;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * O laço só anda com o celular à vista. Num quadro de outra origem, o observador mede a janela da landing.
 * @returns Espera até a demo aparecer na tela.
 */
function watchVisibility(): () => Promise<void> {
  let isVisible = false;
  let wake = () => {};
  new IntersectionObserver((entries) => {
    isVisible = entries.at(-1)?.isIntersecting ?? false;
    if (isVisible) wake();
  }).observe(document.documentElement);
  return () =>
    isVisible
      ? Promise.resolve()
      : new Promise((resolve) => {
          wake = resolve;
        });
}

/** A tela pode estar chegando da rede. Um alvo que nunca chega para o laço, em vez de procurar para sempre. */
async function find(selector: string): Promise<HTMLElement> {
  for (let attempt = 0; attempt < FIND_ATTEMPTS; attempt += 1) {
    const target = document.querySelector<HTMLElement>(selector);
    if (target) return target;
    await wait(FIND_INTERVAL_MS);
  }
  throw new Error(`autopilot_target_missing: ${selector}`);
}

/** Rola só a janela da demo: o `scrollIntoView` rolaria também a landing em volta. */
async function bringIntoView(target: HTMLElement): Promise<void> {
  const { top, bottom } = target.getBoundingClientRect();
  if (top > 64 && bottom < window.innerHeight - 24) return;
  window.scrollTo({
    top: window.scrollY + (top + bottom) / 2 - window.innerHeight * 0.6,
    behavior: "smooth",
  });
  let previous = Infinity;
  while (Math.abs(previous - target.getBoundingClientRect().top) > 1) {
    previous = target.getBoundingClientRect().top;
    await wait(120);
  }
}

/** Troca de tela sem entrar no histórico: o botão voltar do visitante é da landing. */
function follow(link: HTMLElement): void {
  if (link instanceof HTMLAnchorElement) window.location.replace(link.href);
}

/** Volta para a Hoje e, já nela, apaga o treino: a próxima volta começa com a ficha em branco. */
function followAndReset(link: HTMLElement): void {
  window.addEventListener("hashchange", start, { once: true });
  follow(link);
}

/** Registra treinos até a página fechar. Só para com erro, quando a tela não tem mais um dos botões. */
export async function runAutopilot(): Promise<never> {
  const untilVisible = watchVisibility();
  const finger = document.createElement("div");
  finger.className = "autopilot-finger";
  document.body.append(finger);

  async function tap(
    selector: string,
    { times = 1, press = (target: HTMLElement) => target.click() } = {},
  ): Promise<void> {
    await untilVisible();
    const target = await find(selector);
    await bringIntoView(target);
    const { left, top, width, height } = target.getBoundingClientRect();
    finger.style.translate = `${left + width / 2}px ${top + height / 2}px`;
    await wait(650);
    for (let count = 0; count < times; count += 1) {
      finger.dataset.pressed = "";
      target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      press(target);
      await wait(90);
      delete finger.dataset.pressed;
      await wait(70);
    }
  }

  /** Duas séries: ajusta a carga, confirma, mostra o descanso contando e confirma a segunda. */
  async function logExercise(loadKg: number): Promise<void> {
    await tap(`${OPEN_EXERCISE} [aria-label="Aumentar carga (kg)"]`, { times: loadKg });
    await wait(500);
    await tap(`${OPEN_EXERCISE} .log-confirm`);
    await wait(400);
    await bringIntoView(await find(`${OPEN_EXERCISE} .log-rest`));
    await wait(2400);
    await tap(`${OPEN_EXERCISE} .log-confirm`);
    // O próximo exercício abre e rola até o topo.
    await wait(1600);
  }

  for (;;) {
    await wait(1200);
    await logExercise(12);
    await logExercise(8);
    await tap(".log-close");
    await wait(1800);
    await tap(".log-end a", { press: followAndReset });
    await wait(1800);
    await tap('main a.button.primary[href="#/anotar/treino"]', { press: follow });
  }
}

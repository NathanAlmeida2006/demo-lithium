/**
 * O vocabulario de movimento da fluor-landing (`src/sensorial/index.js`), trazido
 * para o app. Mesmos dois idiomas, e a mesma regra que os separa:
 *
 *   - REVELACAO DE MARCA e corte seco, em `steps()`: card que entra, numero que
 *     carimba, palavra que acende.
 *   - MOVIMENTO DE LAYOUT e continuo, em expo-out: titulo subindo do recorte,
 *     traco desenhando, a rolagem do Lenis.
 *
 * As tres travas da landing valem igual:
 *
 *   1. Com `prefers-reduced-motion` tudo vira opacidade.
 *   2. O estado inicial e escrito por JS. Sem JS o app nao existe, mas o
 *      conteudo nunca depende de animacao para ser lido.
 *   3. Nada fica preso invisivel: o gatilho e IntersectionObserver, com
 *      varredura na rolagem e rede de seguranca no fim.
 *
 * Uma diferenca, e ela e do app: aqui o React e dono do texto. Nada neste
 * arquivo reescreve filhos de um no (nada de `splitText`): so `style` e classe.
 * Um titulo que o React atualiza depois de fatiado continuaria mostrando o
 * texto velho, e o defeito seria silencioso.
 */
import { animate, createDrawable, cubicBezier, stagger, steps, utils } from "animejs";
import { getDuration, isMotionReduced } from "./tokens.js";

// A curva do Lenis (1.001 - 2^(-10t)), para rolagem e revelacao pesarem igual.
// Funcao, e nao texto: o anime.js 4.5 descarta a curva escrita como string.
// Espelha --ease-expo (motion.css): mesma curva, os dois valores mudam juntos.
const EXPO_EASING = cubicBezier(0.16, 1, 0.3, 1);

/**
 * O estado final garantido por relogio. O anime.js 4.5 as vezes perde o ultimo
 * quadro de uma animacao curta, e o elemento fica preso no meio: medido em
 * 14/09/2026, a data da tela Hoje parada em opacidade 0,5 em tres de quatro
 * aberturas. Revelacao que falha esconde o texto, entao o fim nao depende do motor.
 * @param {Element|null|undefined} target
 * @param {Record<string, number|string>} state
 * @param {number} ms
 * @param {() => void} [after]
 */
function settle(target, state, ms, after) {
  setTimeout(() => {
    if (!target?.isConnected) return;
    utils.set(target, state);
    after?.();
  }, ms + 80);
}

/* -------------------------------------------------------------------------
   Gatilho
   ------------------------------------------------------------------------- */

/** @type {IntersectionObserver|null} */
let observer = null;
/** @type {Map<Element, () => void>} */
const pending = new Map();

/** @param {Element} target */
function fire(target) {
  const action = pending.get(target);
  if (!action) return;
  pending.delete(target);
  observer?.unobserve(target);
  action();
}

// O observador perde callback em rolagem rapida; a varredura cobre o que ja
// passou pela tela, e nao so o que esta nela (licao medida na landing).
let clock = 0;
function sweep() {
  for (const target of [...pending.keys()]) {
    if (!target.isConnected) {
      pending.delete(target);
      observer?.unobserve(target);
    } else if (target.getBoundingClientRect().top < window.innerHeight) fire(target);
  }
}
if (typeof window !== "undefined") {
  // Em captura: a rolagem do carrossel da sessão não borbulha até a janela.
  window.addEventListener(
    "scroll",
    () => {
      // Throttle, nunca debounce: a varredura roda também durante a rolagem. Com debounce ela só rodava no ponto em que a
      // rolagem parou, e o que passou pela tela sem callback numa ida e volta ao topo ficava apagado para sempre.
      if (!pending.size || clock) return;
      clock = window.setTimeout(() => {
        clock = 0;
        sweep();
      }, 120);
    },
    { passive: true, capture: true },
  );
}

/**
 * @param {Element|null|undefined} target
 * @param {() => void} execute
 */
function whenInView(target, execute) {
  if (!target) return;
  if (!("IntersectionObserver" in window)) return execute();
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) fire(entry.target);
  });
  pending.set(target, execute);
  observer.observe(target);
}

/* -------------------------------------------------------------------------
   Revelacao
   ------------------------------------------------------------------------- */

/**
 * Aparicao em corte seco. `isImmediate` e para o que ja esta na tela.
 * @param {Element|null|undefined} target
 * @param {{delay?: number, offset?: number, isImmediate?: boolean}} [options]
 */
function reveal(target, { delay = 0, offset = 12, isImmediate = false } = {}) {
  if (!target) return;
  const isReduced = isMotionReduced();
  utils.set(target, { opacity: 0, y: isReduced ? 0 : offset });
  /** @type {HTMLElement} */ (target).dataset.revelar = "";
  const duration = getDuration(isReduced ? "--motion-fast" : "--motion-base");
  const play = () => {
    animate(target, {
      opacity: [0, 1],
      y: isReduced ? 0 : [offset, 0],
      duration,
      delay,
      ease: isReduced ? "linear" : steps(2),
    });
    settle(target, { opacity: 1, y: 0 }, delay + duration);
  };
  isImmediate ? play() : whenInView(target, play);
}

/**
 * Cascata com gatilho POR ITEM: uma lista longa nao cabe na tela, e disparar
 * tudo pelo primeiro animaria no vazio o que esta tres telas abaixo. O
 * escalonamento para no quarto item, senao o fim da lista chega atrasado.
 * @param {Iterable<Element> | NodeListOf<Element>} targets - Itens da cascata.
 * @param {object} [options={}] - Opções.
 * @param {number} [options.delay=0] - Atraso em ms antes do primeiro item.
 * @param {number} [options.interval=60] - Intervalo entre itens em ms, até o quarto.
 */
export function revealInCascade(targets, { delay = 0, interval = 60 } = {}) {
  const isReduced = isMotionReduced();
  for (const [index, item] of Array.from(targets ?? []).entries()) {
    // Deslocamento de layout, por isso contínuo; a opacidade continua em corte.
    const y = isReduced ? 0 : 10;
    utils.set(item, { opacity: 0, x: 0, y });
    /** @type {HTMLElement} */ (item).dataset.revelar = "";
    whenInView(item, () => {
      const start = delay + (isReduced ? 0 : Math.min(index, 3) * interval);
      // Sob movimento reduzido não há deslocamento: animar x e y de 0 a 0 eram 780 ms de quadros à toa.
      const layoutDuration = getDuration(isReduced ? "--motion-fast" : "--motion-layout");
      const layout = isReduced
        ? {}
        : {
            x: { to: 0, ease: EXPO_EASING, duration: layoutDuration },
            y: { to: 0, ease: EXPO_EASING, duration: layoutDuration },
          };
      animate(
        item,
        /** @type {Parameters<typeof animate>[1]} */ ({
          opacity: {
            to: 1,
            ease: isReduced ? "linear" : steps(2),
            duration: getDuration(isReduced ? "--motion-fast" : "--motion-base"),
          },
          ...layout,
          delay: start,
        }),
      );
      settle(item, { opacity: 1, x: 0, y: 0 }, start + layoutDuration);
    });
  }
}

/**
 * O titulo sobe de dentro do proprio recorte. Na landing isso e `subirLinhas`,
 * com um `span` por linha; aqui o recorte e `clip-path` no proprio titulo, para
 * nao tocar nos filhos que o React controla. Limpa o recorte no fim: `inset`
 * zero comeria acento e haste.
 * @param {Element|null|undefined} target
 * @param {{delay?: number, isImmediate?: boolean}} [options]
 */
function raiseTitle(target, { delay = 0, isImmediate = true } = {}) {
  if (!target) return;
  if (isMotionReduced()) return reveal(target, { delay, offset: 0, isImmediate });
  /** @type {HTMLElement} */ (target).dataset.revelar = "";
  const layoutDuration = getDuration("--motion-layout");
  utils.set(target, { opacity: 1, y: "0.6em", clipPath: "inset(0% 0% 100% 0%)" });
  const play = () =>
    animate(target, {
      y: ["0.6em", "0em"],
      clipPath: ["inset(0% 0% 100% 0%)", "inset(-30% -5% -30% -5%)"],
      duration: layoutDuration,
      delay,
      ease: EXPO_EASING,
      onComplete: () => {
        /** @type {HTMLElement} */ (target).style.clipPath = "";
      },
    });
  const playAndSettle = () => {
    play();
    settle(target, { y: "0em" }, delay + layoutDuration, () => {
      /** @type {HTMLElement} */ (target).style.clipPath = "";
    });
  };
  isImmediate ? playAndSettle() : whenInView(target, playAndSettle);
}

/**
 * A maquina de escrever da capa da Chapa 3: a letra nao chega de lugar nenhum,
 * so aparece, em intervalo fixo entre teclas e curva linear. Recebe as letras
 * ja separadas pelo React (nada de `splitText` em no que o React controla).
 * Sob movimento reduzido o titulo ja nasce inteiro.
 * @param {Iterable<Element> | NodeListOf<Element> | null | undefined} letters - Letras já separadas pelo React.
 * @param {object} [options={}] - Opções.
 * @param {number} [options.delay=0] - Atraso em ms antes da primeira letra.
 * @param {number} [options.speed=45] - Intervalo entre letras em ms.
 */
export function typeLetters(letters, { delay = 0, speed = 45 } = {}) {
  const list = Array.from(letters ?? []);
  if (!list.length || isMotionReduced()) return;
  utils.set(list, { opacity: 0 });
  animate(list, {
    opacity: [0, 1],
    duration: 16,
    delay: stagger(speed, { start: delay }),
    ease: "linear",
  });
}

/**
 * O carimbo: tres degraus na duracao de celebracao. Reservado a numero e conquista.
 * @param {Element|null|undefined} target
 * @param {{delay?: number, isImmediate?: boolean, rotation?: number}} [options]
 */
function stamp(target, { delay = 0, isImmediate = false, rotation = 0 } = {}) {
  if (!target) return;
  const isReduced = isMotionReduced();
  // Carimbo nunca cai reto: entra torto e assenta (selo de garantia, T09).
  utils.set(target, { opacity: 0, scale: isReduced ? 1 : 1.14, rotate: isReduced ? 0 : rotation });
  /** @type {HTMLElement} */ (target).dataset.revelar = "";
  const duration = getDuration(isReduced ? "--motion-fast" : "--motion-celebration");
  const play = () => {
    animate(target, {
      opacity: [0, 1],
      scale: isReduced ? 1 : [1.14, 1],
      rotate: isReduced ? 0 : [rotation, 0],
      duration,
      delay,
      ease: isReduced ? "linear" : steps(3),
    });
    settle(target, { opacity: 1, scale: 1, rotate: 0 }, delay + duration);
  };
  isImmediate ? play() : whenInView(target, play);
}

/**
 * Desenha tracos de SVG. Sob movimento reduzido o traco so aparece.
 * @param {Iterable<Element> | NodeListOf<Element> | null | undefined} targets - Traços de SVG a desenhar.
 * @param {object} [options={}] - Opções.
 * @param {number} [options.delay=0] - Atraso em ms antes do primeiro traço.
 * @param {number} [options.duration] - Duração em ms; padrão é o dobro do token de movimento lento.
 * @param {boolean} [options.isImmediate=false] - Desenha sem esperar a tela.
 */
export function drawStroke(targets, { delay = 0, duration, isImmediate = false } = {}) {
  const list = Array.from(targets ?? []).filter(Boolean);
  if (!list.length) return;
  const isReduced = isMotionReduced();
  if (isReduced) utils.set(list, { opacity: 0 });
  const play = () =>
    isReduced
      ? animate(list, {
          opacity: [0, 1],
          duration: getDuration("--motion-fast"),
          delay,
          ease: "linear",
        })
      : animate(createDrawable(list), {
          draw: ["0 0", "0 1"],
          duration: duration ?? getDuration("--motion-slow") * 2,
          delay: stagger(40, { start: delay }),
          ease: "out(2)",
        });
  isImmediate ? play() : whenInView(list[0], play);
}

/**
 * Acende um a um, a fronteira no acento. Na landing o avanco e ligado a
 * rolagem; aqui a tela de hoje cabe inteira, entao o relogio faz o papel da
 * rolagem. Sob movimento reduzido tudo nasce aceso.
 */
/**
 * @param {Iterable<Element> | NodeListOf<Element>} targets - Palavras a acender, na ordem.
 * @param {{delay?: number, step?: number, className?: string, currentClassName?: string|null, root?: Element|null}} [options]
 */
function lightUpInSequence(
  targets,
  { delay = 0, step = 110, className = "word--lit", currentClassName = null, root = null } = {},
) {
  const list = Array.from(targets ?? []);
  if (!list.length) return;
  if (isMotionReduced()) return;
  root?.setAttribute("data-acendendo", "");
  // Sem `currentClassName`, o `remove` recebe null e não tira nada: a mesma chamada de sempre.
  for (const el of list) el.classList.remove(className, /** @type {string} */ (currentClassName));
  const state = { progress: 0 };
  let last = -1;
  const animation = animate(state, {
    progress: [0, list.length + 1],
    duration: (list.length + 1) * step,
    delay,
    ease: "linear",
    onUpdate: () => {
      const litCount = Math.min(list.length, Math.floor(state.progress));
      if (litCount === last) return;
      last = litCount;
      for (const [i, el] of list.entries()) {
        el.classList.toggle(className, i < litCount);
        if (currentClassName)
          el.classList.toggle(currentClassName, i === litCount - 1 && state.progress < list.length);
      }
    },
    onComplete: () => {
      root?.removeAttribute("data-acendendo");
      if (currentClassName) for (const el of list) el.classList.remove(currentClassName);
    },
  });
  // Se o ultimo quadro se perder, a frase termina acesa do mesmo jeito.
  const safetyTimer = setTimeout(
    () => {
      root?.removeAttribute("data-acendendo");
      for (const el of list) {
        el.classList.add(className);
        if (currentClassName) el.classList.remove(currentClassName);
      }
    },
    delay + (list.length + 1) * step + 120,
  );
  // Devolve o cancelamento: quem acende de novo (`lightUpOnArrival`) para o laco e o relogio antigos antes.
  return () => {
    animation.pause();
    clearTimeout(safetyTimer);
  };
}

/**
 * Resposta ao toque. Um degrau: e confirmacao, nao animacao.
 * @param {Element | null} target - Elemento que recebe o pulso; sem ele, nada acontece.
 */
export function pulse(target) {
  if (!target || isMotionReduced()) return;
  animate(target, { scale: [1, 0.97, 1], duration: getDuration("--motion-fast"), ease: steps(2) });
}

/* -------------------------------------------------------------------------
   Rede de seguranca
   ------------------------------------------------------------------------- */

/**
 * A função com o relógio de `clock` (o adiamento da última passada), que o JS escreve nela depois de declarada.
 * @typedef {typeof ensureVisibility & {clock?: ReturnType<typeof setTimeout>}} EnsureVisibility
 */

/** Qualquer `[data-revelar]` ainda apagado dentro da tela volta a aparecer. */
function ensureVisibility(deadline = 2500) {
  clearTimeout(/** @type {EnsureVisibility} */ (ensureVisibility).clock);
  /** @type {EnsureVisibility} */ (ensureVisibility).clock = setTimeout(() => {
    // Duas passadas por laço: lê tudo antes de escrever, para não forçar layout por elemento.
    const revealed = [...document.querySelectorAll("[data-revelar]")].filter((el) => {
      const box = el.getBoundingClientRect();
      return (
        box.top < window.innerHeight &&
        box.bottom > 0 &&
        parseFloat(getComputedStyle(el).opacity) < 0.99
      );
    });
    for (const el of revealed) {
      utils.set(el, { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 });
      /** @type {HTMLElement} */ (el).style.clipPath = "";
    }
    // Manchete na tela sem nenhuma palavra acesa: o gatilho falhou, e ela acende inteira.
    const loose = [...document.querySelectorAll("[data-acendendo]")].filter((el) => {
      const box = el.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0 && !el.querySelector(".word--lit");
    });
    for (const el of loose) el.removeAttribute("data-acendendo");
  }, deadline);
}

/**
 * A palavra de impacto dos cartazes (`screens/posters/`): cada `.headline` espera a página dela chegar (60% na tela, já
 * assentada no carrossel) e acende palavra por palavra, toda vez que a página chega; ao sair, apaga de novo. Sob movimento
 * reduzido nasce inteira acesa. Devolve a limpeza.
 * @param {Element | null} carousel - Carrossel cujas páginas disparam a palavra de impacto.
 * @returns {(() => void) | undefined} Função que desfaz o observador e as animações em curso.
 */
export function lightUpOnArrival(carousel) {
  if (!carousel || isMotionReduced() || !("IntersectionObserver" in window)) return;
  const running = new Map();
  /** @param {Element} headline */
  const erase = (headline) => {
    running.get(headline)?.();
    running.delete(headline);
    headline.setAttribute("data-acendendo", "");
    for (const word of headline.querySelectorAll(".word"))
      word.classList.remove("word--lit", "word--current");
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        for (const headline of target.querySelectorAll(".headline")) {
          erase(headline);
          if (!isIntersecting) continue;
          const words = headline.querySelectorAll(".word");
          running.set(
            headline,
            lightUpInSequence(words, {
              delay: 160,
              step: Math.max(30, Math.min(90, 1400 / words.length)),
              currentClassName: "word--current",
              root: headline,
            }),
          );
        }
      }
    },
    { root: carousel, threshold: 0.6 },
  );
  for (const page of carousel.querySelectorAll(".cz-page")) {
    if (!page.querySelector(".headline")) continue;
    for (const headline of page.querySelectorAll(".headline")) erase(headline);
    observer.observe(page);
  }
  ensureVisibility(4000);
  return () => {
    observer.disconnect();
    for (const cancel of running.values()) cancel?.();
  };
}

// Grupo disjunto do `ROWS_SELECTOR` de `animateScreen`: blockquote e linha de tabela sao dela.
const CARD_PIECES_SELECTOR = [
  ".care-group",
  ".care-seal",
  ".learning-content > .copy-module > :is(p, ul, ol)",
].join(",");

/**
 * A coreografia de um card: as peças entram em cascata conforme a rolagem as
 * alcança, o selo do cuidado se desenha e a guarda de visibilidade fica de pé.
 * @param {Element | null} root - Card cujas peças entram em cascata.
 */
export function animateCard(root) {
  if (!root) return;
  /** @param {string} selector */
  const query = (selector) => root.querySelectorAll(selector);
  revealInCascade(query(CARD_PIECES_SELECTOR), { interval: 50 });
  drawStroke(query(".care-seal path"), { delay: 120 });
  ensureVisibility();
}

/* -------------------------------------------------------------------------
   A coreografia de uma tela
   ------------------------------------------------------------------------- */

// Grupos disjuntos: um elemento em dois grupos seria zerado duas vezes.
const CARDS_SELECTORS = [
  ".carregando",
  ".today-action",
  "main > .panel",
  ".map-panel",
  ".reference",
  ".legacy",
].join(",");
const ROWS_SELECTOR =
  ".list-records > li, .option, .table-adapted tbody tr, .copy-module blockquote";

/**
 * A ordem de `abrirPainel` na landing, lida como ordem de leitura: rotulo,
 * titulo subindo, o resto do cabecalho e os cartoes em cascata.
 * @param {Element | null} main - Tela (elemento `main`) a animar.
 * @param {object} [options={}] - Opções.
 * @param {number} [options.delay=0] - Atraso em ms de toda a coreografia.
 */
export function animateScreen(main, { delay = 0 } = {}) {
  if (!main) return;
  /** @param {string} selector */
  const query = (selector) => main.querySelectorAll(selector);
  // O que a tela anterior deixou esperando rolagem ja saiu do documento.
  for (const target of [...pending.keys()])
    if (!target.isConnected) {
      observer?.unobserve(target);
      pending.delete(target);
    }

  for (const el of query("main > .back-app")) reveal(el, { delay: delay + 60, isImmediate: true });
  const title = main.querySelector("h1");
  if (!title?.closest(".record-screen")) raiseTitle(title, { delay: delay + 120 });
  for (const [i, el] of [...query(".tabs-pillars")].entries()) {
    reveal(el, { delay: delay + 320 + i * 60, isImmediate: true });
  }

  revealInCascade(query(CARDS_SELECTORS), { delay: delay + 260 });
  revealInCascade(query(".roadmap-step"), { delay: delay + 200 });
  // O cabeçalho e os atalhos do Registro entram juntos pelo CSS. As linhas do
  // histórico e das consultas ficam legíveis ao entrar, filtrar ou expandir.
  revealInCascade(
    [...query(ROWS_SELECTOR)].filter(
      (el) => !el.closest(".record-screen, .record-internal, .kit-screen"),
    ),
    { delay: delay + 420, interval: 45 },
  );

  drawStroke(document.querySelectorAll(".nav-main a[aria-current] path"), {
    isImmediate: true,
    delay: delay + 100,
  });
  ensureVisibility(delay + 2500);
}

/**
 * Etapa concluida: o selo de garantia (T09) aplicado a conquista. A medalha
 * gira na moldura, o titulo cai torto e assenta em tres degraus, e so entao a regua e as saidas.
 * @param {Element | null} section - Seção da conquista (medalha, título, saídas).
 */
export function celebrate(section) {
  if (!section) return;
  stamp(section.querySelector("h1"), { isImmediate: true, delay: 420, rotation: -2 });
  revealInCascade(
    section.querySelectorAll(".note-envelope > :is(p, .celebration-track), .actions-form > *"),
    { delay: 640 },
  );
  ensureVisibility();
}

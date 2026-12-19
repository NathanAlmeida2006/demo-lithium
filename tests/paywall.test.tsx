// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { closePaywall } from "../src/demo/paywall-store.ts";
import { getLocalDate } from "../src/domain/calendar.js";
import {
  ADD_TO_CART,
  PAYWALL_TITLES,
  SLOW,
  buildWorkout,
  click,
  expectLock,
  findTitle,
  logNextSet,
  renderApp,
  seedRecords,
  type Feature,
} from "./app-harness.tsx";

// O Paywall mora num módulo: sem isto, um teste que falha deixaria o próximo com ele aberto.
afterEach(closePaywall);

type Lock = [name: RegExp, feature: Feature, count?: number];

const TRACK_STEPS: Record<string, string[]> = {
  hipertrofia: [
    "Sua primeira vitória",
    "Como o músculo cresce",
    "O programa",
    "Execução sem medo",
    "Progressão no piloto automático",
    "O caderno de vitórias",
    "O plano de retorno",
    "Seu arco começa agora",
    "Fechamento",
  ],
  dieta: [
    "Sua primeira vitória",
    "A hierarquia do que importa",
    "Seus números do dia",
    "O prato da casa",
    "Cardápio de estagiário",
    "Suplementos: só dois",
    "O sábado e o dia seguinte",
    "Seu arco passa pela cozinha",
    "Fechamento",
  ],
  sono: [
    "Sua primeira vitória",
    "A vantagem desleal",
    "A Âncora",
    "A noite: do jogo à cama",
    "Os sabotadores",
    "O fim de semana",
    "O diário e a noite seguinte",
    "O treino de olhos fechados",
    "Fechamento",
  ],
};

const stepLocks = (pillar: string, getFeature: (sessionNumber: number) => Feature): Lock[] =>
  TRACK_STEPS[pillar].map((name, index) => [
    new RegExp(`0${index + 1}Bloqueada.*${name}`),
    getFeature(index + 1),
  ]);

/** Todo controle travado de cada tela, com o recurso que ele precisa abrir. */
const SCREENS: [hash: string, locks: Lock[]][] = [
  [
    "",
    [
      [/^Sono/, "sleep"],
      [/^Dieta/, "diet"],
      [/Os canais de treino/, "vibe"],
      [/Um toque e o vídeo/, "vibe"],
    ],
  ],
  [
    "#/trilha/hipertrofia",
    [
      // A capa ainda convida para a 00; as nove travas são do mapa, da 01 à 09.
      ...stepLocks("hipertrofia", (number) => (number === 7 ? "consistency" : "week_2")),
    ],
  ],
  ["#/trilha/dieta", stepLocks("dieta", () => "diet")],
  ["#/trilha/sono", stepLocks("sono", () => "sleep")],
  [
    "#/registros",
    [
      [/^Sono\s*\(bloqueado\)$/, "sleep"],
      [/^Dieta\s*\(bloqueado\)$/, "diet"],
    ],
  ],
  ["#/anotar/sono", [[/^Desbloquear$/, "sleep"]]],
  ["#/anotar/sono/2026-01-05", [[/^Desbloquear$/, "sleep"]]],
  ["#/anotar/dieta", [[/^Desbloquear$/, "diet"]]],
  ["#/anotar/dieta/um-id-qualquer", [[/^Desbloquear$/, "diet"]]],
  [
    "#/eu/vibe",
    [
      [/Os canais de treino/, "vibe"],
      [/Um toque e o vídeo/, "vibe"],
      [/Shorts para ver/, "vibe"],
      [/Treino em 30 segundos/, "vibe"],
      [/As notícias do fisiculturismo/, "vibe"],
    ],
  ],
  ["#/eu/ajustes", [[/Desbloquear o app completo/, "settings"]]],
  ["#/kit", [[/^Desbloquear$/, "kit"]]],
];

const LOCK_NAME = /bloquead|^Desbloquear|^Quero |O Kit|Fontes e referências/i;

describe("every lock opens the paywall of its feature", () => {
  it.each(SCREENS)(
    "screen '%s'",
    async (hash, locks) => {
      const { track } = renderApp(hash);
      const main = within(screen.getByRole("main"));
      const total = locks.reduce((sum, [, , count = 1]) => sum + count, 0);
      for (const [name, feature, count = 1] of locks) {
        // Cada controle é esperado: parte deles chega com o pacote do cartaz, sob demanda.
        const controls = await main.findAllByRole("button", { name }, SLOW);
        expect(controls, String(name)).toHaveLength(count);
        for (const control of controls) await expectLock(control, feature, track);
      }
      // Nenhum controle travado fica de fora da tabela.
      expect(main.queryAllByRole("button", { name: LOCK_NAME })).toHaveLength(total);
    },
    20000,
  );

  it("the guided-execution card on Today opens the full-app paywall", async () => {
    const { track } = renderApp("");
    const card = await screen.findByRole("button", { name: /Da teoria inútil ao passo a passo/ });
    await expectLock(card, "settings", track);
  });

  it("'Reler a Regra do 12' is a kit lock on a previously confirmed exercise", async () => {
    const workout = buildWorkout("old-mark", getLocalDate(), "draft", [
      { load: 12, reps: 12 },
      { load: 12, reps: 12 },
    ]);
    await seedRecords([
      {
        ...workout,
        exercises: workout.exercises.map((exercise) => ({ ...exercise, technique: true })),
      },
    ]);
    const { track } = renderApp("#/anotar/treino");
    expect(await screen.findByText(/Regra do 12: na próxima sessão, sobe/)).toBeTruthy();
    await expectLock(screen.getByRole("button", { name: /Reler a Regra do 12/ }), "kit", track);
  }, 15000);

  it("'Reler a Regra do 12' is a kit lock in the practice panel too", async () => {
    await seedRecords([
      buildWorkout("older", "2026-01-05", "finished", [
        { load: 14, reps: 12 },
        { load: 14, reps: 12 },
      ]),
    ]);
    const { track } = renderApp("#/anotar/treino");
    await findTitle("Treino A");
    await logNextSet(1);
    await logNextSet(2);
    await click(screen.getByRole("button", { name: "Encerrar treino aqui" }));
    const panel = await screen.findByRole("region", { name: "Regra do 12 no registro" });
    await expectLock(
      within(panel).getByRole("button", { name: /Reler a Regra do 12/ }),
      "kit",
      track,
    );
  }, 15000);
});

describe("paywall content and events", () => {
  // O Paywall deixa o Esc com a ação padrão do `<dialog>`, que o jsdom não executa: aqui só o `close` que ela gera.
  it("the top bar has the demo offer and the Social Vibe shortcut", async () => {
    const { track } = renderApp("");
    await findTitle(/^Projeto Lithium$/);
    expect(screen.getByRole("link", { name: "Social Vibe" }).getAttribute("href")).toBe(
      "#/eu/vibe",
    );
    track.mockClear();
    await click(screen.getByRole("button", { name: "DESBLOQUEAR" }));
    // A barra não é uma trava: só o AddToCart.
    expect(track.mock.calls).toEqual([ADD_TO_CART]);
    expect(screen.getByRole("dialog", { name: PAYWALL_TITLES.topbar_unlock })).toBeTruthy();
  });

  it("closes on a native close", async () => {
    renderApp("");
    await findTitle(/^Projeto Lithium$/);
    await click(screen.getByRole("button", { name: /^Sono/ }));
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", {
      name: PAYWALL_TITLES.sleep,
    });
    await act(async () => dialog.close());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes with an exit animation when motion is allowed", async () => {
    const reduced = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...reduced(query),
      matches: false,
    })) as typeof reduced;
    try {
      renderApp("");
      await findTitle(/^Projeto Lithium$/);
      await click(screen.getByRole("button", { name: /^Sono/ }));
      const dialog = screen.getByRole<HTMLDialogElement>("dialog");
      await click(within(dialog).getByRole("button", { name: "Fechar" }));
      // Primeiro a saída anima, com o popup ainda aberto; só depois o `<dialog>` fecha.
      expect(dialog.hasAttribute("data-closing")).toBe(true);
      expect(dialog.open).toBe(true);
      await waitFor(() => expect(dialog.open).toBe(false), { timeout: 1000 });
      expect(dialog.hasAttribute("data-closing")).toBe(false);
    } finally {
      window.matchMedia = reduced;
    }
  });

  it("shows the offer, two footer links and no e-mail field", async () => {
    const { track } = renderApp("");
    await findTitle(/^Projeto Lithium$/);
    track.mockClear();
    await click(screen.getByRole("button", { name: /^Sono/ }));
    expect(track.mock.calls).toEqual([
      ["Demo_LockedFeatureClick", { feature: "sleep" }],
      ADD_TO_CART,
    ]);

    const dialog = within(screen.getByRole("dialog", { name: PAYWALL_TITLES.sleep }));
    expect(dialog.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Treino em 3 fases com progressão de carga",
      "Protocolos de dieta e sono",
      "Plano de retorno para retomar a rotina",
    ]);
    // Os elementos de confiança: a garantia e os selos da landing.
    expect(dialog.getByText("Garantia de 7 dias.")).toBeTruthy();
    expect(dialog.getByText(/Receba 100% de volta na Hotmart/)).toBeTruthy();
    for (const seal of ["Pagamento via Hotmart", "Compra protegida", "Liberação na hora"])
      expect(dialog.getByText(seal)).toBeTruthy();
    expect(dialog.getByText("R$ 79,99")).toBeTruthy();
    expect(dialog.getByText("Ou 3x de R$ 28,55 no cartão")).toBeTruthy();
    expect(dialog.getAllByRole("link").map((link) => link.textContent?.trim())).toEqual([
      "Comprar acesso vitalício",
      "Conhecer mais",
      "Login",
    ]);
    const [checkout, landing, member] = dialog.getAllByRole("link");
    expect(checkout.getAttribute("href")).toBe(
      "https://pay.hotmart.com/Y108171272A?checkoutMode=10",
    );
    expect(landing.getAttribute("href")).toBe("https://lithium.app.br/");
    expect(member.getAttribute("href")).toBe("https://app.lithium.app.br");
    expect(dialog.queryAllByRole("textbox")).toEqual([]);
    expect(screen.getByRole("dialog").querySelector("input, form")).toBeNull();

    // Só se mede o clique: o jsdom não navega.
    const stay = (event: Event) => event.preventDefault();
    document.addEventListener("click", stay);
    track.mockClear();
    await click(checkout);
    await click(member);
    expect(track.mock.calls).toEqual([]);
    await click(landing);
    expect(track.mock.calls).toEqual([["Paywall_To_LP", undefined]]);
    document.removeEventListener("click", stay);
  });
});

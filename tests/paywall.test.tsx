// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, screen, within } from "@testing-library/react";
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
    new RegExp(`0${index + 2}Bloqueada.*${name}`),
    getFeature(index + 2),
  ]);

/** Todo controle travado de cada tela, com o recurso que ele precisa abrir. */
const SCREENS: [hash: string, locks: Lock[]][] = [
  [
    "",
    [
      [/Como foi a noite/, "sleep"],
      [/No prato hoje/, "diet"],
      [/Vídeo bloqueado/, "vibe", 2],
    ],
  ],
  [
    "#/trilha/hipertrofia",
    [
      // A capa ainda convida para a 00; as oito travas são do mapa.
      ...stepLocks("hipertrofia", (number) => (number === 7 ? "consistency" : "week_2")),
      [/O Kit/, "kit"],
    ],
  ],
  ["#/trilha/dieta", [...stepLocks("dieta", () => "diet"), [/O Kit/, "kit"]]],
  ["#/trilha/sono", [...stepLocks("sono", () => "sleep"), [/O Kit/, "kit"]]],
  [
    "#/trilha/hipertrofia/s01-primeira-vitoria",
    [
      [/^Treino A \(bloqueado\)$/, "kit"],
      [/Fontes e referências/, "kit"],
    ],
  ],
  ["#/trilha/dieta/s01-primeira-vitoria", [[/Fontes e referências/, "kit"]]],
  ["#/trilha/sono/s00-abertura", [[/Fontes e referências/, "kit"]]],
  [
    "#/anotar/treino",
    [
      [/Treino B/, "week_2"],
      [/Treino C/, "week_2"],
      [/Treino D/, "week_2"],
      [/2 · Construir/, "week_2"],
      [/3 · Consolidar/, "week_2"],
    ],
  ],
  [
    "#/registros",
    [
      // O sufixo dos filtros vem num `span` só para leitor de tela: o jsdom junta os textos sem espaço.
      [/^Noite\s*\(bloqueado\)$/, "sleep"],
      [/^Sono\s*\(bloqueado\)$/, "sleep"],
      [/^Dieta\s*\(bloqueado\)$/, "diet", 2],
    ],
  ],
  ["#/anotar/sono", [[/^Desbloquear$/, "sleep"]]],
  ["#/anotar/sono/2026-01-05", [[/^Desbloquear$/, "sleep"]]],
  ["#/anotar/dieta", [[/^Desbloquear$/, "diet"]]],
  ["#/anotar/dieta/um-id-qualquer", [[/^Desbloquear$/, "diet"]]],
  ["#/eu", [[/Quero meu placar/, "profile"]]],
  [
    "#/eu/corpo",
    [
      [/Quero acompanhar/, "profile"],
      [/Foto do mês no app completo/, "profile"],
    ],
  ],
  [
    "#/eu/vibe",
    [
      [/Vídeo bloqueado/, "vibe", 3],
      [/Shorts\s*No app completo/, "vibe"],
      [/Notícias de fisiculturismo/, "vibe"],
      [/Playlists de treino/, "vibe"],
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

  it("'Reler a Regra do 12' is a kit lock on a previously confirmed exercise", async () => {
    const workout = buildWorkout("old-mark", getLocalDate(), "draft", [
      { load: 12, reps: 12 },
      { load: 12, reps: 12 },
    ]);
    seedRecords([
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
    seedRecords([
      buildWorkout("older", "2026-01-05", "finished", [
        { load: 14, reps: 12 },
        { load: 14, reps: 12 },
      ]),
    ]);
    const { track } = renderApp("#/anotar/treino");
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
  it("closes on a native close", async () => {
    renderApp("");
    await findTitle(/^Projeto Lithium$/);
    await click(screen.getByRole("button", { name: "DESBLOQUEAR" }));
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", {
      name: PAYWALL_TITLES.topbar_unlock,
    });
    await act(async () => dialog.close());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the offer, two footer links and no e-mail field", async () => {
    const { track } = renderApp("");
    await findTitle(/^Projeto Lithium$/);
    track.mockClear();
    await click(screen.getByRole("button", { name: "DESBLOQUEAR" }));
    // A barra não é uma trava: só o AddToCart.
    expect(track.mock.calls).toEqual([ADD_TO_CART]);

    const dialog = within(screen.getByRole("dialog", { name: PAYWALL_TITLES.topbar_unlock }));
    expect(dialog.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Treino em 3 fases com progressão de carga",
      "Protocolos de dieta e sono",
      "Plano de retorno para retomar a rotina",
    ]);
    expect(dialog.getByText("R$ 79,99")).toBeTruthy();
    expect(dialog.getByText("Ou 3x de R$ 28,55 no cartão")).toBeTruthy();
    expect(dialog.getByText("Liberação na hora · Garantia de 7 dias")).toBeTruthy();
    expect(dialog.getAllByRole("link").map((link) => link.textContent?.trim())).toEqual([
      "Comprar acesso vitalício",
      "Conhecer o método",
      "Entrar como membro",
    ]);
    const [checkout, landing, member] = dialog.getAllByRole("link");
    expect(checkout.getAttribute("href")).toBe("https://pay.hotmart.com/Y108171272A");
    expect(new URL(landing.getAttribute("href") ?? "").origin).toBe("https://lithium.app.br");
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

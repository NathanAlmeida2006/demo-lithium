// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { closePaywall } from "../src/demo/paywall-store.ts";
import { getLocalDate } from "../src/domain/calendar.js";
import {
  DATA_KEY,
  SLOW,
  buildWorkout,
  click,
  expectLock,
  findTitle,
  goTo,
  logNextSet,
  readStored,
  renderApp,
  seedRecords,
  type Feature,
} from "./app-harness.tsx";

afterEach(closePaywall);

const getHref = (name: RegExp | string) => screen.getByRole("link", { name }).getAttribute("href");

describe("shell", () => {
  it("opens on Today with the five tabs and no gate before the app", async () => {
    const { container } = renderApp("");
    await findTitle(/^Projeto Lithium$/);
    const tabs = within(screen.getByRole("navigation", { name: "Navegação principal" }));
    expect(tabs.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Hoje",
      "Trilha",
      "Exercícios",
      "Registro",
      "EU",
    ]);
    expect(getHref("Começar o Treino A")).toBe("#/anotar/treino");
    expect(getHref(/Treino do dia/)).toBe("#/anotar/treino");
    expect(container.querySelector("input, form")).toBeNull();
    expect(screen.queryByRole("button", { name: /instalar|entrar|cadastr/i })).toBeNull();
    // O mural compacto: um vídeo de verdade, que sai da demo.
    const wall = within(screen.getByRole("region", { name: "Social Vibe" }));
    const videos = wall.getAllByRole("link", { name: /abre fora do app/ });
    expect(videos.map((link) => link.getAttribute("href"))).toEqual([
      "https://www.youtube.com/watch?v=ZNfu_NBx3-I",
    ]);
  });

  it.each(["#/anotar/treino", "#/anotar/peso", "#/anotar/sono", "#/trilha/dieta/s00-abertura"])(
    "keeps the demo bar, and only it, on the focus screen %s",
    async (hash) => {
      renderApp(hash);
      await findTitle(/./);
      const bar = within(screen.getByRole("complementary", { name: "Modo demonstração" }));
      expect(bar.getByText("MODO DEMO")).toBeTruthy();
      expect(bar.getByRole("button", { name: "DESBLOQUEAR" })).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "Navegação principal" })).toBeNull();
    },
  );
});

const PILLARS: [pillar: string, track: string, feature: Feature, lockedIds: string[]][] = [
  [
    "hipertrofia",
    "Hipertrofia",
    "week_2",
    [
      "s02-como-o-musculo-cresce",
      "s03-o-programa",
      "s04-execucao-sem-medo",
      "s05-progressao",
      "s06-caderno-de-vitorias",
      "s07-plano-de-retorno",
      "s08-seu-arco-comeca-agora",
      "s09-fechamento",
    ],
  ],
  [
    "dieta",
    "Dieta básica",
    "diet",
    [
      "s02-a-hierarquia-do-que-importa",
      "s03-seus-numeros-do-dia",
      "s04-o-prato-da-casa",
      "s05-cardapio-de-estagiario",
      "s06-suplementos-so-dois",
      "s07-o-sabado-e-o-dia-seguinte",
      "s08-seu-arco-passa-pela-cozinha",
      "s09-fechamento",
    ],
  ],
  [
    "sono",
    "Cuidado com o sono",
    "sleep",
    [
      "s02-a-vantagem-desleal",
      "s03-a-ancora",
      "s04-do-jogo-a-cama",
      "s05-os-sabotadores",
      "s06-o-fim-de-semana",
      "s07-o-diario-e-a-noite-seguinte",
      "s08-o-treino-de-olhos-fechados",
      "s09-fechamento",
    ],
  ],
];

async function completeSessionAt(pillar: string, id: string) {
  await goTo(`#/trilha/${pillar}/${id}`);
  await click(await screen.findByRole("button", { name: "Concluir sessão" }, SLOW));
  await findTitle("Sessão concluída.");
  expect(readStored()?.progress[`${pillar}:${id}`]?.completedAt).toBeTruthy();
}

describe("trails", () => {
  it.each(PILLARS)("%s: the protocol tabs link to the three trails", async (pillar, trackName) => {
    renderApp(`#/trilha/${pillar}`);
    await findTitle(/Trilha/);
    const tabs = within(screen.getByRole("navigation", { name: "Protocolos" }));
    expect(tabs.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "#/trilha/hipertrofia",
      "#/trilha/dieta",
      "#/trilha/sono",
    ]);
    const current = tabs.getByRole("link", { current: "page" });
    expect(current.getAttribute("href")).toBe(`#/trilha/${pillar}`);
    expect(screen.getByRole("region", { name: `Mapa de ${trackName}` })).toBeTruthy();
  });

  it.each(PILLARS)(
    "%s: 00 and 01 complete without prerequisite, then session 02 is offered",
    async (pillar, trackName, feature) => {
      const { track } = renderApp("");
      await findTitle(/^Projeto Lithium$/);

      // A 01 antes da 00: não há pré-requisito.
      await completeSessionAt(pillar, "s01-primeira-vitoria");
      await expectLock(screen.getByRole("button", { name: /Próxima sessão/ }), feature, track);
      await completeSessionAt(pillar, "s00-abertura");
      expect(getHref(/Próxima sessão/)).toBe(`#/trilha/${pillar}/s01-primeira-vitoria`);

      await goTo(`#/trilha/${pillar}`);
      await findTitle(/Trilha/);
      await expectLock(
        screen.getByRole("button", { name: /Desbloquear a sessão 02/ }),
        feature,
        track,
      );
      const map = within(screen.getByRole("region", { name: `Mapa de ${trackName}` }));
      const steps = map.getAllByRole("listitem");
      expect(steps).toHaveLength(10);
      expect(steps.slice(0, 2).map((step) => within(step).getByRole("link"))).toHaveLength(2);
      for (const step of steps.slice(2)) {
        expect(within(step).queryByRole("link")).toBeNull();
        // Número, estado, nome e o aviso: nada do conteúdo da sessão.
        expect(step.textContent).toMatch(
          /^0\dBloqueada( · você está aqui)?[^·]{1,40}No app completo$/,
        );
      }
    },
    30000,
  );

  it.each(PILLARS)(
    "%s: a locked session URL offers the paywall and renders no content",
    async (pillar, _trackName, feature, lockedIds) => {
      const { track } = renderApp("");
      await findTitle(/^Projeto Lithium$/);
      for (const id of lockedIds) {
        await goTo(`#/trilha/${pillar}/${id}`);
        expect(screen.getByText("Essa sessão faz parte do app completo.")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Concluir sessão" })).toBeNull();
        expect(screen.queryByRole("article")).toBeNull();
        const unlock = screen.getByRole("button", { name: "Desbloquear" });
        const expected = id === "s07-plano-de-retorno" ? "consistency" : feature;
        await expectLock(unlock, expected, track);
      }
    },
    20000,
  );
});

const EXERCISES: [name: string, load: string, guide: string][] = [
  ["Agachamento goblet", "12", "modulo-02-agachar"],
  ["Supino reto com halteres", "10", "modulo-03-empurrar"],
  ["Remada sentada na máquina", "25", "modulo-04-puxar"],
  ["Desenvolvimento de ombros com halteres (sentado)", "6", "modulo-06-empurrar-na-vertical"],
  ["Rosca direta com halteres", "6", "modulo-07-acessorios"],
  ["Prancha", "", "modulo-07-acessorios"],
];

const getHeading = (name: string) =>
  screen.getByRole("button", {
    name: (accessible) => accessible.includes(name) && /2 séries/.test(accessible),
  });

describe("workout A", () => {
  it("shows six two-set exercises with the example loads and their guides", async () => {
    renderApp("#/anotar/treino");
    await findTitle("Treino A");
    expect(screen.getByText("Cargas de exemplo: ajuste à sua força")).toBeTruthy();
    expect(screen.getByText("6 exercícios na sua ficha")).toBeTruthy();
    expect(screen.getByText("12 séries na ficha")).toBeTruthy();
    for (const [index, [name, load, guide]] of EXERCISES.entries()) {
      // O primeiro já abre sozinho.
      if (index > 0) await click(getHeading(name));
      expect(screen.getByRole("textbox", { name: "Carga (kg)" }), name).toHaveProperty(
        "value",
        load,
      );
      await click(screen.getByRole("button", { name: "Como executar" }));
      const guideDialog = screen.getByRole("dialog", { name });
      expect(guideDialog.hasAttribute("data-fullscreen")).toBe(true);
      const cue = within(guideDialog).getByRole("paragraph").textContent ?? "";
      expect(cue).toMatch(/^[^.!?]+\.$/);
      expect(cue.length).toBeLessThan(105);
      expect(
        within(guideDialog)
          .getByRole("link", { name: "Guia completo do movimento" })
          .getAttribute("href"),
      ).toBe(`#/kit/hipertrofia/${guide}`);
      await click(within(guideDialog).getByRole("button", { name: "Fechar" }));
    }
    expect(screen.getByRole("textbox", { name: "Carga (kg)" }).getAttribute("placeholder")).toBe(
      "sem carga",
    );
  }, 15000);

  it("moves Today from start to continue to review, and stays on A afterwards", async () => {
    renderApp("");
    await findTitle(/^Projeto Lithium$/);
    await goTo("#/anotar/treino");
    await logNextSet(1);
    const draftId = readStored()?.records[0].id;
    await goTo("#/hoje");
    expect(getHref("Retomar treino")).toBe(`#/anotar/treino/${draftId}`);

    await goTo(`#/anotar/treino/${draftId}`);
    for (let count = 2; count <= 12; count += 1) await logNextSet(count);
    expect(await screen.findByText("Está tudo guardado.")).toBeTruthy();
    const [workout] = readStored()?.records ?? [];
    expect(workout).toMatchObject({ state: "finished", workout: "A" });
    expect(workout.exercises?.map((entry) => entry.sets.length)).toEqual([2, 2, 2, 2, 2, 2]);
    expect(workout.exercises?.map((entry) => entry.sets[0].load)).toEqual([
      12,
      10,
      25,
      6,
      6,
      undefined,
    ]);
    // A prancha abre no piso da faixa, em segundos.
    expect(workout.exercises?.[5].sets).toEqual([{ reps: 20 }, { reps: 20 }]);

    await goTo("#/hoje");
    expect(getHref("Ver o treino de hoje")).toBe(`#/anotar/treino/${draftId}`);
    await goTo("#/anotar/treino");
    expect(await findTitle("Treino A")).toBeTruthy();
    expect(screen.getByText("6 exercícios na sua ficha")).toBeTruthy();
  }, 30000);

  it("offers to continue when there is a draft today beside a finished workout", async () => {
    const today = getLocalDate();
    seedRecords([buildWorkout("done-today", today, "finished", [{ load: 12, reps: 12 }])]);
    renderApp("");
    await findTitle(/^Projeto Lithium$/);
    expect(getHref("Ver o treino de hoje")).toBe("#/anotar/treino/done-today");

    // Segundo treino do dia, pelo cartão da Hoje, deixado em rascunho.
    await goTo("#/anotar/treino");
    await logNextSet(1);
    const draft = readStored()?.records.find((record) => record.state === "draft");
    expect(draft).toBeTruthy();

    await goTo("#/hoje");
    expect(screen.queryByRole("link", { name: "Ver o treino de hoje" })).toBeNull();
    expect(getHref("Retomar treino")).toBe(`#/anotar/treino/${draft?.id}`);
  }, 15000);

  it("substitutes a movement and keeps its guide", async () => {
    renderApp("#/anotar/treino");
    await findTitle("Treino A");
    await click(screen.getByRole("button", { name: "Aparelho ocupado?" }));
    const options = within(screen.getByRole("list", { name: "Substituir Agachamento goblet" }));
    await click(options.getByRole("button", { name: "Leg press 45°" }));
    // Sem histórico no substituto, não há carga de exemplo emprestada.
    expect(screen.getByRole("textbox", { name: "Carga (kg)" })).toHaveProperty("value", "");
    await click(screen.getByRole("button", { name: "Como executar" }));
    const guide = within(screen.getByRole("dialog", { name: "Leg press 45°" }));
    expect(guide.getByRole("img", { name: /posição início/ })).toBeTruthy();
    await click(guide.getByRole("button", { name: "Fim" }));
    expect(guide.getByRole("img", { name: /posição fim/ })).toBeTruthy();
    expect(guide.queryByRole("img", { name: /posição início/ })).toBeNull();
    await click(guide.getByRole("button", { name: "Fechar" }));
    expect(window.location.hash).toBe("#/anotar/treino");
    await logNextSet(1);
    expect(readStored()?.records[0].exercises?.[0]).toMatchObject({
      exerciseId: "leg-press-45",
      originId: "agachamento-goblet",
    });
  });

  it("asks the Rule of 12 practice question from the second workout on", async () => {
    seedRecords([
      buildWorkout("older", "2026-01-05", "finished", [
        { load: 14, reps: 12 },
        { load: 14, reps: 12 },
      ]),
    ]);
    renderApp("#/anotar/treino");
    await findTitle("Treino A");
    // A carga da última vez vale mais que a de exemplo.
    expect(screen.getByRole("textbox", { name: "Carga (kg)" })).toHaveProperty("value", "14");
    await logNextSet(1);
    await logNextSet(2);
    await click(screen.getByRole("button", { name: "Encerrar treino aqui" }));
    const panel = within(await screen.findByRole("region", { name: "Regra do 12 no registro" }));
    await click(panel.getByRole("checkbox", { name: /Anotei todas as séries previstas/ }));
    await click(panel.getByRole("radio", { name: "Sobe no menor salto da academia." }));
    await click(panel.getByRole("button", { name: "Conferir resposta" }));
    expect((await panel.findByRole("status")).textContent).toMatch(/^Isso mesmo\. /);
    const today = readStored()?.records.find((record) => record.id !== "older");
    expect(readStored()?.rule12Practice).toEqual([{ recordId: today?.id, correct: true }]);

    await click(screen.getByRole("button", { name: "Remover este treino" }));
    await click(screen.getByRole("button", { name: "Confirmar remoção" }));
    expect(readStored()?.records.map((record) => record.id)).toEqual(["older"]);
    expect(readStored()?.rule12Practice).toEqual([]);
  }, 15000);
});

describe("weight", () => {
  it("edits the same record, and removes it only after confirmation", async () => {
    renderApp("#/anotar/peso");
    await findTitle(/Seu peso/);
    const save = () => click(screen.getByRole("button", { name: "Salvar peso" }));
    fireEvent.change(screen.getByLabelText("Peso (kg)"), { target: { value: "72" } });
    await save();
    await screen.findByText("Peso anotado.");
    fireEvent.change(screen.getByLabelText("Peso (kg)"), { target: { value: "73" } });
    await save();
    expect(readStored()?.records).toMatchObject([{ type: "peso", kg: 73, revision: 2 }]);

    await click(screen.getByRole("button", { name: "Remover do histórico" }));
    await click(screen.getByRole("button", { name: "Manter" }));
    expect(readStored()?.records).toHaveLength(1);
    await click(screen.getByRole("button", { name: "Remover do histórico" }));
    await click(screen.getByRole("button", { name: "Confirmar remoção" }));
    expect(readStored()?.records).toEqual([]);
    expect(window.location.hash).toBe("#/registros");
  });
});

describe("records", () => {
  it("lists what was logged, hints only the last weight and filters by type", async () => {
    seedRecords([
      buildWorkout("older", "2026-01-05", "finished", [{ load: 14, reps: 12 }]),
      { id: "weight", type: "peso", date: "2026-01-06", kg: 72.4, revision: 1 },
    ]);
    renderApp("#/registros");
    await findTitle(/Registro/);
    const shortcuts = within(screen.getByRole("group", { name: "Anotar no seu dia" }));
    expect(
      shortcuts.getByRole("button", { name: "Peso", description: /^Último: 72,4 kg em / }),
    ).toBeTruthy();
    expect(
      shortcuts.getByRole("button", {
        name: "Dieta (bloqueado)",
        description: "Registre suas refeições.",
      }),
    ).toBeTruthy();
    expect(screen.getByText("2 registros")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Editar\s*Treino A/ })).toBeTruthy();

    const filters = within(screen.getByRole("group", { name: "Filtrar registros" }));
    await click(filters.getByRole("button", { name: "Peso" }));
    expect(screen.queryByRole("button", { name: /^Editar\s*Treino A/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Editar\s*Peso corporal/ })).toBeTruthy();
    await click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("2 registros")).toBeTruthy();
  });
});

describe("shared dialog", () => {
  // O jsdom não gera esses eventos sozinho: o Esc é o `cancel` que o navegador dispararia.
  it.each<[string, (dialog: HTMLDialogElement) => void]>([
    ["Esc", (dialog) => void fireEvent(dialog, new Event("cancel", { cancelable: true }))],
    ["a native close", (dialog) => dialog.close()],
  ])("closes on %s", async (_name, dismiss) => {
    renderApp("#/exercicios/agachar");
    await click(await screen.findByRole("button", { name: /Padrão de movimento/ }, SLOW));
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", { name: "Escolher padrão" });
    await act(async () => dismiss(dialog));
    expect(screen.queryByRole("dialog", { name: "Escolher padrão" })).toBeNull();
  });
});

describe("kit", () => {
  it.each([
    ["modulo-02-agachar", "Agachar"],
    ["modulo-03-empurrar", "Empurrar"],
    ["modulo-04-puxar", "Puxar"],
    ["modulo-06-empurrar-na-vertical", "Empurrar na vertical e ombros"],
    ["modulo-07-acessorios", "Acessórios"],
  ])("opens the Workout A guide %s", async (id, title) => {
    const { container } = renderApp(`#/kit/hipertrofia/${id}`);
    await findTitle(title);
    expect(getHref(/Voltar ao treino/)).toBe("#/anotar/treino");
    expect(screen.queryByRole("button", { name: "Desbloquear" })).toBeNull();
    // O texto do guia chegou: há conteúdo de leitura, não só o título.
    expect(container.querySelector("article")?.textContent?.length).toBeGreaterThan(300);
  });

  it.each([
    "#/kit",
    "#/kit/hipertrofia",
    "#/kit/hipertrofia/modulo-05-dobradica",
    "#/kit/hipertrofia/modulo-03-treino-a",
    "#/kit/hipertrofia/__proto__",
    "#/kit/dieta",
    "#/kit/dieta/modulo-02-agachar",
    "#/kit/sono/modulo-02-como-usar",
  ])("shows the locked Kit at %s", async (hash) => {
    const { track } = renderApp(hash);
    await findTitle("O Kit.");
    expect(screen.queryByRole("article")).toBeNull();
    await expectLock(screen.getByRole("button", { name: "Desbloquear" }), "kit", track);
  });
});

describe("copy never promises the visitor's data in EU", () => {
  it("says the weight stays in this tab and offers EU as an example", async () => {
    renderApp("#/anotar/peso");
    await findTitle(/Seu peso/);
    expect(screen.getByText("Na demo, o peso fica só nesta aba.")).toBeTruthy();
    expect(
      screen.getByText("No app completo, a aba EU acompanha a tendência do peso e das medidas."),
    ).toBeTruthy();
    expect(getHref("Ver um exemplo")).toBe("#/eu/corpo");
  });

  it("offers the evolution on Records as an example", async () => {
    renderApp("#/registros");
    await findTitle(/Registro/);
    expect(getHref("Ver um exemplo de evolução")).toBe("#/eu");
  });
});

describe("EU shows example data only", () => {
  const visitorRecords = () => [
    {
      ...buildWorkout("visitor-workout", getLocalDate(), "finished", [{ load: 999, reps: 7 }]),
      exercises: [{ name: "Movimento do visitante", unit: "reps", sets: [{ load: 999, reps: 7 }] }],
    },
    {
      id: "visitor-weight",
      type: "peso",
      date: getLocalDate(),
      kg: 213.7,
      medidas: { cintura: 187.3 },
      revision: 1,
    },
  ];

  it.each([
    ["#/eu", "Semana", "Quero meu placar"],
    ["#/eu/corpo", "Corpo", "Quero acompanhar"],
  ])("%s is labeled, read-only and never shows the visitor's data", async (hash, title, offer) => {
    seedRecords(visitorRecords());
    const stored = window.sessionStorage.getItem(DATA_KEY);
    const { container } = renderApp(hash);
    await findTitle(title);
    expect(screen.getByText("(exemplo ilustrativo)")).toBeTruthy();
    expect(screen.getByRole("button", { name: offer })).toBeTruthy();
    expect(screen.getByRole("main").textContent).not.toMatch(
      /999|213,7|187,3|Movimento do visitante/,
    );
    expect(container.querySelector("input, select, textarea, form")).toBeNull();
    expect(container.querySelector('main a[href^="#/anotar"]')).toBeNull();
    // O exemplo não é gravado por cima do que o visitante anotou.
    expect(window.sessionStorage.getItem(DATA_KEY)).toBe(stored);
  });

  it("Corpo shows the invented history, not an empty panel", async () => {
    renderApp("#/eu/corpo");
    await findTitle("Corpo");
    expect(screen.getByRole("img", { name: /Peso por semana: \d semanas/ })).toBeTruthy();
    expect(screen.getByText("Agachamento goblet")).toBeTruthy();
    expect(window.sessionStorage.getItem(DATA_KEY)).toBeNull();
  });

  it("Vibe shows a single real video", async () => {
    renderApp("#/eu/vibe");
    await findTitle("Social Vibe");
    const videos = within(screen.getByRole("main")).getAllByRole("link", {
      name: /abre fora do app/,
    });
    expect(videos).toHaveLength(1);
    // Nenhum outro link para o YouTube, com ou sem o aviso no nome.
    const youtube = within(screen.getByRole("main"))
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.includes("youtube.com"));
    expect(youtube).toEqual(videos);
    // A seção travada é um h2 sob o único h1 da tela.
    expect(screen.getByRole("heading", { level: 2, name: "Shorts, notícias e playlists" }));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("Ajustes has only the paid-plan notice, one unlock button and the member link", async () => {
    renderApp("#/eu/ajustes");
    await findTitle("Ajustes");
    const panel = within(screen.getByRole("region", { name: "ajustes" }));
    expect(panel.getByRole("heading").textContent).toBe(
      "Acesso exclusivo para quem tem o plano pago.",
    );
    expect(panel.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Desbloquear o app completo",
    ]);
    expect(panel.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "https://app.lithium.app.br",
    ]);
    expect(panel.getByRole("link").textContent).toBe("Já sou membro → Entrar");
  });
});

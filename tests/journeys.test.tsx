// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { closePaywall } from "../src/demo/paywall-store.ts";
import { getLocalDate } from "../src/domain/calendar.js";
import {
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
    expect(getHref("Treino")).toBe("#/anotar/treino");
    expect(container.querySelector("input, form")).toBeNull();
    expect(screen.queryByRole("button", { name: /instalar|entrar|cadastr/i })).toBeNull();
    // O mural compacto: os dois vídeos da landing, sem nenhum link para fora.
    const wall = within(screen.getByRole("region", { name: "Social Vibe" }));
    expect(wall.getAllByRole("button")).toHaveLength(2);
    expect(wall.queryAllByRole("link")).toHaveLength(0);
  });

  it("opens the terms inside Today and returns without navigating away", async () => {
    renderApp("#/hoje");
    await findTitle(/^Projeto Lithium$/);
    const copyright = screen.getByText(/^© \d{4} Lithium\. Todos os direitos reservados\.$/);
    const button = screen.getByRole("button", { name: "Termos de uso" });
    expect(button.previousElementSibling).toBe(copyright);
    await click(button);
    const terms = screen.getByRole("dialog", { name: "Termos de uso" });
    const document = within(terms);
    expect(document.getAllByRole("heading", { level: 2 })).toHaveLength(19);
    await click(within(document.getByRole("navigation")).getByRole("link", { name: "Reembolso" }));
    expect(window.location.hash).toBe("#/hoje");
    await click(document.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog", { name: "Termos de uso" })).toBeNull();

    await goTo("#/registros");
    await findTitle("Registro");
    expect(screen.queryByRole("button", { name: "Termos de uso" })).toBeNull();
  });

  it.each(["#/anotar/treino", "#/anotar/peso", "#/anotar/sono", "#/trilha/dieta/s00-abertura"])(
    "has no demo bar and no main navigation on the focus screen %s",
    async (hash) => {
      renderApp(hash);
      await findTitle(/./);
      expect(screen.queryByRole("complementary", { name: "Modo demonstração" })).toBeNull();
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
      "s01-primeira-vitoria",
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
      "s01-primeira-vitoria",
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
      "s01-primeira-vitoria",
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
    await findTitle(pillar === "sono" ? "Cuidados Sono" : trackName);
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
    "%s: the opening completes, then session 01 is offered",
    async (pillar, trackName, feature) => {
      const { track } = renderApp("");
      await findTitle(/^Projeto Lithium$/);

      await completeSessionAt(pillar, "s00-abertura");
      await expectLock(screen.getByRole("button", { name: /Próxima sessão/ }), feature, track);

      await goTo(`#/trilha/${pillar}`);
      await findTitle(pillar === "sono" ? "Cuidados Sono" : trackName);
      await expectLock(
        screen.getByRole("button", { name: /Desbloquear a sessão 01/ }),
        feature,
        track,
      );
      const map = within(screen.getByRole("region", { name: `Mapa de ${trackName}` }));
      const steps = map.getAllByRole("listitem");
      expect(steps).toHaveLength(10);
      expect(within(steps[0]).getByRole("link")).toBeTruthy();
      for (const step of steps.slice(1)) {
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

const EXERCISES = [
  "Agachamento goblet",
  "Supino reto com halteres",
  "Remada sentada na máquina",
  "Desenvolvimento de ombros com halteres (sentado)",
  "Rosca direta com halteres",
  "Prancha",
];

const getHeading = (name: string) =>
  screen.getByRole("button", {
    name: (accessible) => accessible.includes(name) && /2 séries/.test(accessible),
  });

describe("workout A", () => {
  it("opens the exercise poses in the workout card", async () => {
    const { container } = renderApp("#/anotar/treino");
    await findTitle("Treino A");
    expect(screen.getByText("12 séries na ficha")).toBeTruthy();
    for (const [index, name] of EXERCISES.entries()) {
      if (index > 0) await click(getHeading(name));
      expect(screen.getByRole("textbox", { name: "Carga (kg)" })).toHaveProperty("value", "");
      const poses = container.querySelectorAll(
        '.log-heading[aria-expanded="true"] .exercise-media img',
      );
      expect(poses).toHaveLength(name === "Prancha" ? 1 : 2);
      expect([...poses].every((img) => img.getAttribute("srcset")?.endsWith("-full.webp"))).toBe(
        true,
      );
      // A leve fica de fundo enquanto a nítida baixa; o jsdom pode tirar as aspas da url().
      for (const img of poses) {
        const background = (img as HTMLImageElement).style.backgroundImage.replace(/["']/g, "");
        expect(background).toBe(`url(${img.getAttribute("src")})`);
      }
      const closed = container.querySelectorAll(
        '.log-heading[aria-expanded="false"] .exercise-media img',
      );
      expect(closed.length).toBeGreaterThan(0);
      expect([...closed].every((img) => !(img as HTMLImageElement).style.backgroundImage)).toBe(
        true,
      );
    }
    expect(screen.queryByRole("button", { name: "Como executar" })).toBeNull();
  }, 15000);

  it("moves Today from start to continue to review, and keeps Workout A afterwards", async () => {
    renderApp("");
    await findTitle(/^Projeto Lithium$/);
    await goTo("#/anotar/treino");
    await logNextSet(1);
    const draftId = readStored()?.records[0].id;
    await goTo("#/hoje");
    expect(getHref("Retomar treino")).toBe(`#/anotar/treino/${draftId}`);

    await goTo(`#/anotar/treino/${draftId}`);
    for (let count = 2; count <= 12; count += 1) await logNextSet(count);
    expect(await screen.findByText("Treino registrado nesta visita.")).toBeTruthy();
    const [workout] = readStored()?.records ?? [];
    expect(workout).toMatchObject({ state: "finished", workout: "A" });
    expect(workout.exercises?.map((entry) => entry.sets.length)).toEqual([2, 2, 2, 2, 2, 2]);
    expect(workout.exercises?.every((entry) => entry.sets[0].load == null)).toBe(true);
    // A prancha abre no piso da faixa, em segundos.
    expect(workout.exercises?.[5].sets).toEqual([{ reps: 20 }, { reps: 20 }]);

    await goTo("#/hoje");
    expect(getHref("Ver o treino de hoje")).toBe(`#/anotar/treino/${draftId}`);
    await goTo("#/anotar/treino");
    expect(await findTitle("Treino A")).toBeTruthy();
  }, 30000);

  it("offers to continue when there is a draft today beside a finished workout", async () => {
    const today = getLocalDate();
    await seedRecords([buildWorkout("done-today", today, "finished", [{ load: 12, reps: 12 }])]);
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
    const images = document.querySelectorAll(
      '.log-heading[aria-expanded="true"] .exercise-media img',
    );
    expect([...images].map((image) => image.getAttribute("srcset"))).toEqual([
      "/execution/images/leg-press-45-1-full.webp",
      "/execution/images/leg-press-45-2-full.webp",
    ]);
    expect(window.location.hash).toBe("#/anotar/treino");
    await logNextSet(1);
    expect(readStored()?.records[0].exercises?.[0]).toMatchObject({
      exerciseId: "leg-press-45",
      originId: "agachamento-goblet",
    });
  });

  it("asks the Rule of 12 practice question from the second workout on", async () => {
    await seedRecords([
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
    await findTitle(/Peso/);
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
    await seedRecords([
      buildWorkout("older", "2026-01-05", "finished", [{ load: 14, reps: 12 }]),
      { id: "weight", type: "peso", date: "2026-01-06", kg: 72.4, revision: 1 },
    ]);
    renderApp("#/registros");
    await findTitle(/Registro/);
    const shortcuts = within(screen.getByRole("region", { name: "Anotar hoje" }));
    expect(
      shortcuts.getByRole("button", { name: "Peso", description: /^Último: 72,4 kg em / }),
    ).toBeTruthy();
    expect(
      shortcuts.getByRole("button", {
        name: "Dieta (bloqueado)",
        description: /Registre suas refeições.*No app completo/,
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
    await click(
      await screen.findByRole("button", { name: /Padrão de movimento|Trocar padrão/ }, SLOW),
    );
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

describe("EU", () => {
  it("shows sales copy in Corpo without exposing the visit's records or inputs", async () => {
    await seedRecords([
      buildWorkout("visit-workout", getLocalDate(), "finished", [{ load: 44, reps: 7 }]),
      {
        id: "visit-weight",
        type: "peso",
        date: getLocalDate(),
        kg: 73.4,
        medidas: { cintura: 83.5 },
      },
    ]);
    const { track } = renderApp("#/eu");
    await findTitle("Semana");
    expect(screen.getByRole("heading", { name: "Esta semana" })).toBeTruthy();
    await goTo("#/eu/corpo");
    await findTitle("Corpo");
    const main = screen.getByRole("main");
    expect(main.textContent).not.toMatch(/73,4|83,5|Agachamento goblet/);
    expect(main.querySelector("input, select, textarea, form")).toBeNull();
    expect(main.querySelector('a[href^="#/anotar"]')).toBeNull();
    expect(
      within(main).getByRole("heading", { name: "Veja o que o treino está mudando." }),
    ).toBeTruthy();
    await expectLock(
      within(main).getByRole("button", { name: "Desbloquear o app completo" }),
      "profile",
      track,
    );
    expect(window.sessionStorage.length).toBe(0);
  });

  it("keeps Settings and the landing artwork in Vibe", async () => {
    renderApp("#/eu/vibe");
    await findTitle("Social Vibe");
    expect(
      screen.getByText("Os canais de treino que você acompanha, reunidos num só lugar"),
    ).toBeTruthy();
    expect(document.querySelector('main img[src="/vibe/vibe-5.webp"]')).toBeTruthy();
    expect(document.querySelector('main a[href*="youtube"]')).toBeNull();
    await goTo("#/eu/ajustes");
    await findTitle("Ajustes");
    expect(screen.getByRole("button", { name: "Desbloquear o app completo" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Já sou membro/ })).toBeTruthy();
  });
});

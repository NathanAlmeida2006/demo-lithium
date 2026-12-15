// @vitest-environment jsdom
import "./setup-dom.ts";
import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { closePaywall } from "../src/demo/paywall-store.ts";
import { getLocalDate } from "../src/domain/calendar.js";
import {
  buildWorkout,
  click,
  findTitle,
  logNextSet,
  readStored,
  renderApp,
  seedRecords,
  goTo,
} from "./app-harness.tsx";

afterEach(closePaywall);

const eventNames = (track: ReturnType<typeof vi.fn>) => track.mock.calls.map(([event]) => event);

const getInteractions = (track: ReturnType<typeof vi.fn>) =>
  track.mock.calls.filter(([event]) => event === "Demo_FirstInteraction");

/** Um módulo novo equivale a recarregar a página e perder os dados da visita. */
async function reloadApp() {
  vi.resetModules();
  const { App } = await import("../src/app/App.jsx");
  const { start } = await import("../src/data/infra/repository.ts");
  start();
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

describe("ViewContent", () => {
  it("is sent once per page despite StrictMode, and again after a reload", async () => {
    const { track, unmount } = renderApp("");
    await findTitle(/^Projeto Lithium$/);
    expect(track.mock.calls).toEqual([["ViewContent", { content_name: "demo_app" }]]);
    unmount();
    await reloadApp();
    await findTitle(/^Projeto Lithium$/);
    expect(eventNames(track)).toEqual(["ViewContent", "ViewContent"]);
  });

  it("is not marked as sent in production while Zaraz is missing", async () => {
    vi.stubEnv("DEV", false);
    const first = await reloadApp();
    await findTitle(/^Projeto Lithium$/);
    first.unmount();
    const track = vi.fn();
    window.zaraz = { track };
    await reloadApp();
    await findTitle(/^Projeto Lithium$/);
    expect(eventNames(track)).toEqual(["ViewContent"]);
  });
});

const BROKEN_ZARAZ: [name: string, install: () => void][] = [
  ["missing", () => delete window.zaraz],
  ["without track", () => void (window.zaraz = {})],
  [
    "throwing",
    () =>
      void (window.zaraz = {
        track: () => {
          throw new Error("zaraz_down");
        },
      }),
  ],
  [
    "rejecting",
    () => void (window.zaraz = { track: () => Promise.reject(new Error("zaraz_down")) }),
  ],
];

describe.each([true, false])("a broken Zaraz (DEV=%s)", (isDev) => {
  it.each(BROKEN_ZARAZ)("%s: locks and set logging keep working", async (_name, install) => {
    vi.stubEnv("DEV", isDev);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    window.location.hash = "#/anotar/sono";
    install();
    await reloadApp();
    await click(await screen.findByRole("button", { name: "Desbloquear" }));
    await click(await screen.findByRole("button", { name: "Fechar" }));
    await goTo("#/anotar/treino");
    await findTitle("Treino A");
    await logNextSet(1);
    const { useUserData } = await import("../src/data/infra/repository.ts");
    expect(renderHook(useUserData).result.current.userData?.records).toHaveLength(1);
    // Toda tela de erro do app é um alerta.
    expect(screen.queryByRole("alert")).toBeNull();
    // Só o aviso de desenvolvimento do próprio envio; em produção, silêncio.
    const unexpected = errors.mock.calls.filter(
      ([message]) => message !== "[tracking] send_failed",
    );
    expect(unexpected).toEqual([]);
    if (!isDev) expect(errors).not.toHaveBeenCalled();
  });
});

describe("Demo_FirstInteraction", () => {
  it("ignores opening an exercise, substituting, undoing and a rejected set", async () => {
    // 150 repetições passam no registro salvo, mas a ficha as recusa numa série nova.
    await seedRecords([
      buildWorkout("draft-today", getLocalDate(), "draft", [{ load: 12, reps: 150 }]),
    ]);
    const { track } = renderApp("#/anotar/treino");
    await findTitle("Treino A");

    await click(screen.getByRole("button", { name: "Série 2 de 2 feita" }));
    expect(screen.getByRole("alert").textContent).toMatch(/As repetições vão de 1 a 100/);
    expect(readStored()?.records[0].exercises?.[0].sets).toHaveLength(1);

    await click(screen.getByRole("button", { name: /Supino reto com halteres/ }));
    await click(screen.getByRole("button", { name: "Aparelho ocupado?" }));
    await click(screen.getByRole("button", { name: "Supino na máquina" }));
    await click(screen.getByRole("button", { name: /Agachamento goblet/ }));
    await click(screen.getByRole("button", { name: "Desfazer a última série" }));
    expect(await screen.findByText("12 séries na ficha")).toBeTruthy();

    expect(getInteractions(track)).toEqual([]);
  }, 15000);

  const FIRST_ACTIONS: [name: string, act: () => unknown][] = [
    ["load button", () => click(screen.getByRole("button", { name: "Aumentar carga (kg)" }))],
    ["reps button", () => click(screen.getByRole("button", { name: "Diminuir repetições" }))],
    [
      "typed load",
      () =>
        fireEvent.change(screen.getByRole("textbox", { name: "Carga (kg)" }), {
          target: { value: "14" },
        }),
    ],
    ["logged set", () => logNextSet(1)],
  ];

  it.each(FIRST_ACTIONS)("is sent once when the first action is a %s", async (_name, first) => {
    window.location.hash = "#/anotar/treino";
    const track = vi.fn();
    window.zaraz = { track };
    const firstView = await reloadApp();
    await findTitle("Treino A");
    expect(getInteractions(track)).toEqual([]);
    await first();
    expect(getInteractions(track)).toHaveLength(1);
    await click(screen.getByRole("button", { name: "Aumentar repetições" }));
    firstView.unmount();
    await reloadApp();
    await findTitle("Treino A");
    await click(screen.getByRole("button", { name: "Aumentar carga (kg)" }));
    expect(getInteractions(track)).toHaveLength(2);
  });

  it.each([
    [767, "mobile"],
    [768, "desktop"],
  ])("reports a %i px window as %s", async (width, device) => {
    vi.stubGlobal("innerWidth", width);
    window.location.hash = "#/anotar/treino";
    const track = vi.fn();
    window.zaraz = { track };
    await reloadApp();
    await findTitle("Treino A");
    await click(screen.getByRole("button", { name: "Aumentar carga (kg)" }));
    expect(getInteractions(track)).toEqual([["Demo_FirstInteraction", { device }]]);
  });
});

// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { click, renderApp } from "./app-harness.tsx";

function renderAt(hash: string) {
  const errors = vi.spyOn(console, "error");
  return { ...renderApp(hash), errors };
}

/** O título principal da tela: prova que a rota montou. As telas sob demanda chegam depois. */
const findTitle = (name: RegExp) =>
  screen.findByRole("heading", { level: 1, name }, { timeout: 4000 });

const getLockEvents = (track: ReturnType<typeof vi.fn>) =>
  track.mock.calls
    .filter(([event]) => event === "Demo_LockedFeatureClick")
    .map(([, properties]) => (properties as { feature: string }).feature);

async function clickAndClose(element: HTMLElement) {
  await act(async () => void fireEvent.click(element));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByRole("link", { name: /Comprar acesso vitalício/ })).toBeTruthy();
  await act(
    async () => void fireEvent.click(within(dialog).getByRole("button", { name: "Fechar" })),
  );
}

describe("released screens render without errors", () => {
  it.each([
    ["", /^Projeto Lithium$/],
    ["#/trilha/hipertrofia", /Trilha/],
    ["#/trilha/dieta", /Trilha/],
    ["#/trilha/sono", /Trilha/],
    ["#/exercicios", /Exercícios/],
    ["#/exercicios/agachar", /Agachar/],
    ["#/exercicios/agachar/leg-press-45", /Leg press/],
    ["#/exercicios/dobradica", /Dobradiça/],
    ["#/registros", /Registro/],
    ["#/anotar/treino", /Treino A/],
    ["#/anotar/peso", /Seu peso/],
    ["#/eu", /Semana/],
    ["#/eu/corpo", /Corpo/],
    ["#/eu/vibe", /Social/],
    ["#/eu/ajustes", /Ajustes/],
    ["#/kit/hipertrofia/modulo-02-agachar", /./],
  ])("%s", async (hash, title) => {
    const { errors } = renderAt(hash);
    await findTitle(title);
    expect(errors.mock.calls).toEqual([]);
    // Toda tela de erro do app é um alerta.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("MODO DEMO")).toBeTruthy();
  });

  it.each([
    ["hipertrofia", "s00-abertura", 9],
    ["hipertrofia", "s01-primeira-vitoria", 14],
    ["dieta", "s00-abertura", 10],
    ["dieta", "s01-primeira-vitoria", 8],
    ["sono", "s00-abertura", 9],
    ["sono", "s01-primeira-vitoria", 7],
  ])("session %s %s opens with all of its %i pages", async (pillar, id, total) => {
    const { errors } = renderAt(`#/trilha/${pillar}/${id}`);
    await screen.findByRole("button", { name: "Concluir sessão" }, { timeout: 4000 });
    const pages = screen.getAllByRole("region", { name: /^Página \d+ de \d+$/ });
    expect(pages.map((page) => page.getAttribute("aria-label"))).toEqual(
      Array.from({ length: total }, (_, index) => `Página ${index + 1} de ${total}`),
    );
    expect(pages.filter((page) => !page.textContent?.trim())).toEqual([]);
    expect(screen.getByRole("region", { name: "Fim da sessão" })).toBeTruthy();
    expect(errors.mock.calls).toEqual([]);
  });
});

describe("locked areas", () => {
  it.each([
    ["#/trilha/hipertrofia/s02-como-o-musculo-cresce", "week_2"],
    ["#/trilha/hipertrofia/s07-plano-de-retorno", "consistency"],
    ["#/trilha/dieta/s02-a-hierarquia-do-que-importa", "diet"],
    ["#/trilha/sono/s03-a-ancora", "sleep"],
    ["#/kit/hipertrofia", "kit"],
    ["#/kit/dieta/modulo-02-agachar", "kit"],
    ["#/anotar/dieta", "diet"],
    ["#/anotar/sono", "sleep"],
  ])("%s shows the lock and tracks %s", async (hash, feature) => {
    const { track } = renderAt(hash);
    await clickAndClose(await screen.findByRole("button", { name: "Desbloquear" }));
    expect(getLockEvents(track)).toEqual([feature]);
  });

  it("locks workouts B to D and phases 2 and 3", async () => {
    const { track } = renderAt("#/anotar/treino");
    await findTitle(/Treino A/);
    for (const name of [/Treino B/, /Treino C/, /Treino D/, /2 · Construir/, /3 · Consolidar/])
      await clickAndClose(screen.getByRole("button", { name }));
    expect(getLockEvents(track)).toEqual(Array(5).fill("week_2"));
    expect(screen.getByText("Cargas de exemplo: ajuste à sua força")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Como executar" }));
    const execution = within(screen.getByRole("dialog", { name: "Agachamento goblet" }));
    expect(
      execution.getByRole("link", { name: "Guia completo do movimento" }).getAttribute("href"),
    ).toBe("#/kit/hipertrofia/modulo-02-agachar");
  });

  it("has no data entry on the EU tabs", async () => {
    for (const hash of ["#/eu", "#/eu/corpo", "#/eu/vibe", "#/eu/ajustes"]) {
      const { container, unmount } = renderAt(hash);
      await findTitle(/./);
      expect(container.querySelectorAll("input, select, textarea")).toHaveLength(0);
      expect(container.querySelector('a[href^="#/anotar"]')).toBeNull();
      unmount();
    }
  });
});

describe("workout and weight", () => {
  it("logs sets with the example load and opens the next exercise", async () => {
    const { track } = renderAt("#/anotar/treino");
    await findTitle(/Treino A/);
    expect(screen.getByRole("textbox", { name: "Carga (kg)" })).toHaveProperty("value", "12");
    await act(
      async () => void fireEvent.click(screen.getByRole("button", { name: "Série 1 de 2 feita" })),
    );
    expect(await screen.findByText("1 série anotada de 12")).toBeTruthy();
    await act(
      async () => void fireEvent.click(screen.getByRole("button", { name: "Série 2 de 2 feita" })),
    );
    expect(await screen.findByText("2 séries anotadas de 12")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Série 1 de 2 feita" })).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: /saíram com técnica/ })).toBeNull();
    expect(track.mock.calls.filter(([event]) => event === "Demo_FirstInteraction")).toHaveLength(1);
  }, 10000);

  it("saves a weight only in sessionStorage", async () => {
    renderAt("#/anotar/peso");
    await findTitle(/Seu peso/);
    fireEvent.change(screen.getByLabelText("Peso (kg)"), { target: { value: "72,4" } });
    await act(
      async () => void fireEvent.click(screen.getByRole("button", { name: "Salvar peso" })),
    );
    expect(await screen.findByText("Peso anotado.")).toBeTruthy();
    expect(window.sessionStorage.getItem("lithium-demo:data")).toContain('"kg":72.4');
    expect(window.localStorage.length).toBe(0);
  });
});

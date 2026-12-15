// @vitest-environment jsdom
import "./setup-dom.ts";
import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { findTitle, renderApp } from "./app-harness.tsx";

const isBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

it.each([
  ["hipertrofia", "Protocolo Hipertrofia", /Volume cirúrgico para naturais/, "image3"],
  ["dieta", "Protocolo Dieta", /Comida de verdade calculada/, "image4"],
  ["sono", "Protocolo Sono", /Quem é natural não tem hormônio sintético/, "image5"],
])(
  "shows the %s card between the opening action and session 00",
  async (pillar, name, copy, image) => {
    renderApp("#/trilha/" + pillar);
    const card = await screen.findByRole("article", { name });
    expect(within(card).getByText(copy)).toBeTruthy();
    expect(card.querySelector("img")?.getAttribute("src")).toBe(`/images/${image}.webp`);
    expect(isBefore(screen.getByRole("link", { name: /^Começar:/ }), card)).toBe(true);
    expect(isBefore(card, screen.getByRole("link", { name: /Abertura.*Próxima/ }))).toBe(true);
  },
);

it("shows the app card after the Exercises cover and before its index", async () => {
  renderApp("#/exercicios");
  const heading = await findTitle("GYM");
  const card = screen.getByRole("article", { name: "Seu Quartel-General no Bolso" });
  expect(within(card).getByText(/Instalado direto na tela inicial/)).toBeTruthy();
  expect(card.querySelector("img")?.getAttribute("src")).toBe("/images/image6.webp");
  expect(isBefore(heading, card)).toBe(true);
  expect(isBefore(card, screen.getByRole("region", { name: "Padrões de movimento" }))).toBe(true);
});

it("shows the checklist between today's entries and the calendar", async () => {
  renderApp("#/registros");
  const card = await screen.findByRole("article", { name: "Checklist de Execução" });
  expect(within(card).getByText(/O aplicativo cobra o que você prometeu/)).toBeTruthy();
  expect(card.querySelector("img")?.getAttribute("src")).toBe("/images/image8.webp");
  expect(isBefore(screen.getByRole("region", { name: "Anotar hoje" }), card)).toBe(true);
  expect(isBefore(card, screen.getByRole("region", { name: "Calendário" }))).toBe(true);
});

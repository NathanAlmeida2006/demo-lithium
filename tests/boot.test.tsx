// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { click, findTitle } from "./app-harness.tsx";

// Arquivo à parte: `main.tsx` monta a própria raiz, que o `cleanup` do Testing Library não desmonta.
it("saves the UTMs before the first render, so the paywall links carry them", async () => {
  window.history.replaceState(null, "", "/?utm_source=meta&utm_content=ad1&utm_campaign=launch");
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);

  await act(async () => void (await import("../src/main.tsx")));
  await findTitle(/^Projeto Lithium$/);
  await click(screen.getByRole("button", { name: /^Sono/ }));
  const dialog = within(screen.getByRole("dialog"));
  const getUrl = (name: RegExp) =>
    new URL(dialog.getByRole("link", { name }).getAttribute("href") ?? "");

  const checkout = getUrl(/Comprar acesso vitalício/);
  expect(checkout.origin + checkout.pathname).toBe("https://pay.hotmart.com/Y108171272A");
  expect(Object.fromEntries(checkout.searchParams)).toEqual({
    checkoutMode: "10",
    utm_source: "meta",
    utm_content: "ad1",
    utm_campaign: "launch",
    src: "meta",
    sck: "ad1",
  });
  // O método fica no código da demo: o link não sai dela, e o checkout dele lê as mesmas UTMs da sessão.
  expect(dialog.getByRole("link", { name: /Conhecer mais/ }).getAttribute("href")).toBe(
    "/metodo.html",
  );
  root.remove();
}, 15000);

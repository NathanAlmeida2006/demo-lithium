// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// A página do método (cópia da landing) precisa montar o conteúdo: tela preta é o sintoma de uma exceção na montagem.
it("mounts the method page and links to the public checkout with campaign attribution", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("VITE_HOTMART_CHECKOUT_URL", "https://pay.hotmart.com/X1");
  window.history.replaceState(null, "", "/metodo.html?utm_source=meta&utm_content=ad1");
  const root = document.createElement("div");
  root.id = "raiz";
  document.body.append(root);

  // O caminho vai numa variável: o `tsc` confere só `src/`, e `method/` fica de fora (é a cópia da landing).
  const entry = "../method/entry.jsx";
  await act(async () => void (await import(/* @vite-ignore */ entry)));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 300)));

  expect(errors.mock.calls.map((call) => String(call[0]).slice(0, 200))).toEqual([]);
  expect(root.querySelector("main#conteudo")).not.toBeNull();
  expect(root.textContent).toContain("Chega de");
  const checkout = within(root).getByRole("link", { name: /Comprar acesso vitalício/ });
  expect(checkout.getAttribute("href")).toBe(
    "https://pay.hotmart.com/Y108171272A?checkoutMode=10&utm_source=meta&utm_content=ad1&src=meta&sck=ad1",
  );
  root.remove();
}, 15000);

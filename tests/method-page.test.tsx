// @vitest-environment jsdom
import "./setup-dom.ts";
import { act } from "@testing-library/react";
import { expect, it, vi } from "vitest";

// A página do método (cópia da landing) precisa montar o conteúdo: tela preta é o sintoma de uma exceção na montagem.
it("mounts the method page with its sections", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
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
  root.remove();
}, 15000);

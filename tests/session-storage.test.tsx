// @vitest-environment jsdom
import "./setup-dom.ts";
import { expect, it, vi } from "vitest";
import { findTitle, goTo, logNextSet, readStored, renderApp } from "./app-harness.tsx";

it("runs the demo without reading or writing browser storage", async () => {
  const refuse = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  const temporary = vi.spyOn(window, "sessionStorage", "get").mockImplementation(refuse);
  const permanent = vi.spyOn(window, "localStorage", "get").mockImplementation(refuse);
  renderApp("#/anotar/treino");
  await findTitle("Treino A");
  await logNextSet(1);
  await goTo("#/registros");
  await findTitle("Registro");
  expect(readStored()?.records).toHaveLength(1);
  expect(temporary).not.toHaveBeenCalled();
  expect(permanent).not.toHaveBeenCalled();
});

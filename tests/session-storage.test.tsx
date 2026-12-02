// @vitest-environment jsdom
import "./setup-dom.ts";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { readSession, writeSession } from "../src/lib/session-storage.ts";

const refuse = (name: string) => () => {
  throw new DOMException("refused", name);
};

const STORAGE_FAILURES: [name: string, breakStorage: () => void][] = [
  ["null", () => vi.stubGlobal("sessionStorage", null)],
  [
    "blocked",
    () => vi.spyOn(window, "sessionStorage", "get").mockImplementation(refuse("SecurityError")),
  ],
  [
    "full",
    () => vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse("QuotaExceededError")),
  ],
];

/** Um módulo novo equivale a recarregar a página: a memória dele recomeça vazia. */
async function loadApp() {
  vi.resetModules();
  const { App } = await import("../src/app/App.jsx");
  return App;
}

describe("unavailable sessionStorage", () => {
  it.each(STORAGE_FAILURES)("holds values until a reload (%s)", async (_name, breakStorage) => {
    breakStorage();
    const track = vi.fn();
    window.zaraz = { track };
    window.location.hash = "#/anotar/treino";

    const App = await loadApp();
    const first = render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "Série 1 de 2 feita" }));
    await screen.findByText("1 série anotada de 12");
    first.unmount();
    const second = render(<App />);
    expect(await screen.findByText("1 série anotada de 12")).toBeTruthy();
    expect(track.mock.calls.map(([event]) => event)).toEqual([
      "ViewContent",
      "Demo_FirstInteraction",
    ]);
    second.unmount();

    const ReloadedApp = await loadApp();
    render(<ReloadedApp />);
    expect(await screen.findByText("6 exercícios na sua ficha")).toBeTruthy();
  });

  it("drops the in-memory value after a later write succeeds", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    setItem.mockImplementation(refuse("QuotaExceededError"));
    writeSession("key", "in memory");
    expect(readSession("key")).toBe("in memory");
    setItem.mockRestore();
    writeSession("key", "stored");
    expect(readSession("key")).toBe("stored");
  });

  it("rethrows any other error", () => {
    const failUnexpectedly = () => {
      throw new Error("unexpected");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(failUnexpectedly);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(failUnexpectedly);
    expect(() => readSession("other")).toThrow("unexpected");
    expect(() => writeSession("other", "value")).toThrow("unexpected");
  });
});

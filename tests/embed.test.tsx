// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { findTitle } from "./app-harness.tsx";

const LANDING = "https://lithium.app.br";
const landing = { postMessage: vi.fn() };
const track = vi.fn();

/** Entrega uma mensagem com a origem e a janela de quem a mandou. */
const send = (origin: string, source: unknown = landing, data = "lithium-demo-init") =>
  window.dispatchEvent(
    Object.defineProperty(new MessageEvent("message", { origin, data }), "source", {
      value: source,
    }),
  );

// Arquivo à parte, como o `boot.test.tsx`: `main.tsx` monta a própria raiz. O pai falso precisa existir antes do
// primeiro import dele, porque `isEmbedded` é decidido ao carregar.
const parentDescriptor = Object.getOwnPropertyDescriptor(window, "parent")!;
let showPhone = (_isIntersecting: boolean) => {};

beforeEach(async () => {
  Object.defineProperty(window, "parent", { configurable: true, value: landing });
  vi.resetModules();
  landing.postMessage.mockClear();
  track.mockClear();
  window.zaraz = { track };
  window.location.hash = "#/anotar/treino";
  // O celular começa fora da tela; `showPhone` faz o papel da rolagem da landing.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        showPhone = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  await act(async () => void (await import("../src/main.tsx")));
});

afterEach(() => {
  Object.defineProperty(window, "parent", parentDescriptor);
  document.getElementById("root")?.remove();
  document.querySelector(".autopilot-finger")?.remove();
});

it("answers only the landing, once, with its exact origin", () => {
  send("https://example.com");
  send(LANDING, window);
  send(LANDING, landing, "other");
  expect(landing.postMessage).not.toHaveBeenCalled();
  send(LANDING);
  send(LANDING);
  expect(landing.postMessage.mock.calls).toEqual([["lithium-demo-ready", LANDING]]);
});

it("answers the local landing during development", () => {
  send("http://localhost:5173");
  expect(landing.postMessage.mock.calls).toEqual([["lithium-demo-ready", "http://localhost:5173"]]);
});

it("uses itself in a loop while visible, without history, focus or tracking", async () => {
  await findTitle("Treino A");
  const historyLength = window.history.length;
  const focus = vi.spyOn(HTMLElement.prototype, "focus");
  vi.useFakeTimers();
  send(LANDING);
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const getProgress = () => screen.queryByText(/séries? anotadas? de 12/)?.textContent;

  await act(() => vi.dynamicImportSettled());
  await pass(10000);
  expect(getProgress()).toBeUndefined();

  showPhone(true);
  await pass(5000);
  expect(getProgress()).toBe("1 série anotada de 12");
  expect(document.querySelector(".log-sets [data-feita='true']")?.textContent).toContain("12 kg");
  expect(screen.getByText(/^Descanso · /)).toBeTruthy();

  // Uma volta inteira: dois exercícios, o treino encerrado, a Hoje e a ficha em branco de novo.
  const seen: string[] = [];
  for (let second = 0; second < 40; second += 1) {
    await pass(1000);
    seen.push(getProgress() ?? document.querySelector("h1")?.textContent ?? "");
  }
  expect(seen).toContain("4 séries anotadas de 12");
  const restart = seen.findIndex((text) => /Projeto\s*Lithium/.test(text));
  expect(restart).toBeGreaterThan(0);
  expect(seen.slice(restart)).toContain("1 série anotada de 12");

  expect(window.history.length).toBe(historyLength);
  expect(focus).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalled();
}, 20000);

it("does not start the autopilot before the landing says hello", async () => {
  await findTitle("Treino A");
  // `showPhone` só é trocado quando o piloto cria o observador de visibilidade.
  const before = showPhone;
  vi.useFakeTimers();
  await act(() => vi.advanceTimersByTimeAsync(20000));
  expect(showPhone).toBe(before);
  expect(screen.queryByText(/séries? anotadas? de 12/)).toBeNull();
});

it("pauses while the phone is off screen and resumes when it returns", async () => {
  await findTitle("Treino A");
  vi.useFakeTimers();
  send(LANDING);
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const getProgress = () => screen.queryByText(/séries? anotadas? de 12/)?.textContent;

  await act(() => vi.dynamicImportSettled());
  await pass(1000);
  showPhone(true);
  await pass(5000);
  expect(getProgress()).toBe("1 série anotada de 12");

  // O celular sai da tela: nada avança, por mais que o tempo passe.
  showPhone(false);
  await pass(30000);
  expect(getProgress()).toBe("1 série anotada de 12");

  showPhone(true);
  await pass(10000);
  expect(getProgress()).not.toBe("1 série anotada de 12");
}, 20000);

it("never requests the full-resolution photo of an open exercise", async () => {
  const { MovementMedia } = await import("../src/components/features/MovementMedia.jsx");
  const { EXERCISE_CATEGORIES } = await import("../src/content/exercises.js");
  const { container } = render(
    <MovementMedia guide={EXERCISE_CATEGORIES[0]!.guide} exerciseId="none" isOpen />,
  );
  const images = container.querySelectorAll("img");
  expect(images.length).toBeGreaterThan(0);
  images.forEach((img) => expect(img.hasAttribute("srcset")).toBe(false));
});

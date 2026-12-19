// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ConsentBanner, ManageCookies } from "../src/demo/ConsentBanner.tsx";

it("only loads Clarity after acceptance and clears cookies when reopening the choice", () => {
  vi.useFakeTimers();
  vi.stubEnv("VITE_ENABLE_PIXEL_DEV", "1");
  const tag = 'script[src="https://www.clarity.ms/tag/zvmnjpm528"]';
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  try {
    render(
      <>
        <ConsentBanner />
        <ManageCookies />
      </>,
    );
    expect(screen.queryByLabelText("Aviso de cookies")).toBeNull();
    act(() => vi.advanceTimersByTime(1500));
    click("Recusar");
    expect(localStorage.getItem("fluor:consent")).toBe("false");
    expect(document.querySelector(tag)).toBeNull();
    click("Gerenciar cookies");
    click("Aceitar");
    expect(localStorage.getItem("fluor:consent")).toBe("true");
    expect(document.querySelectorAll(tag)).toHaveLength(1);
    expect(window.clarity?.q?.at(-1)).toEqual([
      "consentv2",
      { ad_Storage: "denied", analytics_Storage: "granted" },
    ]);
    document.cookie = "_clck=sample; path=/";
    document.cookie = "_clsk=sample; path=/";
    click("Gerenciar cookies");
    expect(document.cookie).not.toMatch(/_clck|_clsk/);
    expect(window.clarity?.q?.at(-1)).toEqual([
      "consentv2",
      { ad_Storage: "denied", analytics_Storage: "denied" },
    ]);
    click("Aceitar");
    expect(document.querySelectorAll(tag)).toHaveLength(1);
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  }
});

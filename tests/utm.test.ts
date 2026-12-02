// @vitest-environment jsdom
import "./setup-dom.ts";
import { describe, expect, it, vi } from "vitest";
import { buildHotmartUrl, buildLpUrl, captureUtms } from "../src/lib/utm.ts";

const CHECKOUT = "https://pay.hotmart.com/Y108171272A";
const FULL_QUERY =
  "utm_source=meta&utm_medium=cpc&utm_campaign=c%26a&utm_content=ad+1&utm_term=t&fbclid=f";

function visit(query: string) {
  window.history.replaceState(null, "", `/?${query}`);
  captureUtms();
}

const getParams = (url: string) => Object.fromEntries(new URL(url).searchParams);

describe("UTMs", () => {
  it("sends every saved UTM to both links and maps src and sck only for Hotmart", () => {
    visit(`${FULL_QUERY}&other=x`);
    const utms = {
      utm_source: "meta",
      utm_medium: "cpc",
      utm_campaign: "c&a",
      utm_content: "ad 1",
      utm_term: "t",
      fbclid: "f",
    };
    expect(getParams(buildLpUrl("https://lithium.app.br"))).toEqual(utms);
    expect(getParams(buildHotmartUrl(`${CHECKOUT}?off=abc`))).toEqual({
      off: "abc",
      ...utms,
      src: "meta",
      sck: "ad 1",
    });
  });

  it("keeps the first set whole when the same tab visits again", () => {
    visit("utm_source=meta");
    visit("");
    visit("utm_source=google&utm_content=other");
    expect(getParams(buildHotmartUrl(CHECKOUT))).toEqual({ utm_source: "meta", src: "meta" });
  });

  it("ignores empty values, so a later valid set is still captured", () => {
    visit("utm_source=&utm_content=%20");
    expect(buildHotmartUrl(CHECKOUT)).toBe(CHECKOUT);
    visit("utm_source=meta");
    expect(getParams(buildHotmartUrl(CHECKOUT))).toEqual({ utm_source: "meta", src: "meta" });
  });

  it("caps every value at 512 characters, from the URL and from edited storage", () => {
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
    visit(keys.map((key) => `${key}=${"a".repeat(513)}`).join("&"));
    const capped = Object.fromEntries(keys.map((key) => [key, "a".repeat(512)]));
    const stored = new URLSearchParams(window.sessionStorage.getItem("lithium-demo:utms") ?? "");
    expect(Object.fromEntries(stored)).toEqual(capped);
    expect(getParams(buildHotmartUrl(CHECKOUT))).toEqual({
      ...capped,
      src: "a".repeat(512),
      sck: "a".repeat(512),
    });

    window.sessionStorage.setItem("lithium-demo:utms", `utm_campaign=${"c".repeat(5000)}`);
    expect(getParams(buildLpUrl("https://lithium.app.br"))).toEqual({
      utm_campaign: "c".repeat(512),
    });
  });

  it.each(["{broken", "other=x", "utm_source="])("replaces corrupted storage (%s)", (stored) => {
    window.sessionStorage.setItem("lithium-demo:utms", stored);
    visit("utm_source=meta");
    expect(getParams(buildHotmartUrl(CHECKOUT))).toEqual({ utm_source: "meta", src: "meta" });
  });

  it("still works in memory when sessionStorage is blocked", async () => {
    // Módulo novo: o que fica na memória dele não vaza para os outros testes.
    vi.resetModules();
    const utm = await import("../src/lib/utm.ts");
    const block = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(block);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(block);
    window.history.replaceState(null, "", "/?utm_source=meta");
    utm.captureUtms();
    expect(getParams(utm.buildHotmartUrl(CHECKOUT))).toEqual({ utm_source: "meta", src: "meta" });
  });
});

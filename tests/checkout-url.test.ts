import { afterEach, describe, expect, it, vi } from "vitest";
import { assertCheckoutUrl } from "../scripts/checkout-url.mjs";
import viteConfig from "../vite.config.ts";

describe("checkout URL guard", () => {
  it.each([
    undefined,
    "",
    "https://pay.hotmart.com/Y108171272A",
    "https://pay.hotmart.com/X1?off=abc&checkoutMode=10",
  ])("accepts %s", (value) => {
    expect(() => assertCheckoutUrl(value)).not.toThrow();
  });

  it.each([
    "https://evil.example/?r=https://pay.hotmart.com/X1",
    "https://evil.example/https://pay.hotmart.com/X1",
    "http://pay.hotmart.com/X1",
    "javascript:alert(1)",
    "//pay.hotmart.com/X1",
    "pay.hotmart.com/X1",
    "   ",
    "https://pay.hotmart.com.evil.example/X1",
    "https://evilpay.hotmart.com/X1",
    "https://sub.pay.hotmart.com/X1",
    "https://pay.hotmart.co/X1",
    // O "о" abaixo é cirílico.
    "https://pay.hоtmart.com/X1",
    "https://pay.hotmart.com./X1",
    "https://pay.hotmart.com:8443/X1",
    "https://pay.hotmart.com@evil.example/X1",
    "https://user@pay.hotmart.com/X1",
    "https://user:synthetic@pay.hotmart.com/X1",
    "https://:synthetic@pay.hotmart.com/X1",
    "https://pay.hotmart.com",
    "https://pay.hotmart.com/",
    "https://pay.hotmart.com/x1",
    "https://pay.hotmart.com/X1/",
    "https://pay.hotmart.com/X1/extra",
    "https://pay.hotmart.com\\@evil.example/X1",
  ])("rejects %s", (value) => {
    expect(() => assertCheckoutUrl(value)).toThrow("invalid_checkout_url");
  });
});

describe("build configuration", () => {
  afterEach(() => vi.unstubAllEnvs());

  const resolveWith = (value: string) => {
    vi.stubEnv("VITE_HOTMART_CHECKOUT_URL", value);
    return () => viteConfig({ command: "build", mode: "production" });
  };

  it("stops on a checkout URL from the environment that is not a Hotmart product", () => {
    expect(resolveWith("http://pay.hotmart.com/X1")).toThrow("invalid_checkout_url");
  });

  it.each(["", "https://pay.hotmart.com/X1?off=abc"])("continues with '%s'", (value) => {
    expect(resolveWith(value)).not.toThrow();
  });
});

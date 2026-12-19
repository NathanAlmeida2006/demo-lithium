// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, render, screen } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { FeatureHighlight, ProtocolHighlight } from "../src/components/features/DemoHighlights.jsx";
import { FEATURE_CARDS, PROTOCOL_CARDS } from "../src/content/marketingCards.js";
import { findTitle } from "./app-harness.tsx";

/** Lê o `_headers` do Cloudflare Pages como { caminho: cabeçalhos }. */
function readHeaderRules() {
  const rules: Record<string, string[]> = {};
  let path = "";
  for (const line of readFileSync("public/_headers", "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (/^\s/.test(line)) rules[path].push(line.trim());
    else rules[(path = line.trim())] = [];
  }
  return rules;
}

// Sem Function, este arquivo é a única fonte dos cabeçalhos de segurança e de cache.
it("sends security headers, revalidates the page, caches hashed assets a year and media a day", () => {
  const oneDay = ["Cache-Control: public, max-age=86400"];
  expect(readHeaderRules()).toEqual({
    "/*": [
      "Content-Security-Policy: default-src 'self'; script-src 'self' https://www.clarity.ms https://scripts.clarity.ms; style-src 'self'; img-src 'self' data: https://*.clarity.ms https://c.bing.com; font-src 'self'; connect-src 'self' https://*.clarity.ms https://c.bing.com; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors https://lithium.app.br https://www.lithium.app.br; upgrade-insecure-requests",
      "Strict-Transport-Security: max-age=31536000",
      "X-Content-Type-Options: nosniff",
      "Referrer-Policy: strict-origin-when-cross-origin",
      "Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()",
    ],
    "/": ["Cache-Control: no-cache"],
    "/assets/*": ["Cache-Control: public, max-age=31536000, immutable"],
    "/fonts/*": oneDay,
    "/images/*": oneDay,
    "/execution/*": oneDay,
    "/vibe/*": oneDay,
    "/cards/*": oneDay,
    "/models-3d/*": oneDay,
  });
});

it("preloads both latin fonts from the home page", () => {
  const html = readFileSync("index.html", "utf8");
  for (const font of ["big-shoulders-display-latin", "ibm-plex-sans-latin"]) {
    const flags =
      '(?=[^>]*rel="preload")(?=[^>]*as="font")(?=[^>]*type="font/woff2")(?=[^>]*crossorigin)';
    expect(html).toMatch(new RegExp(`<link${flags}[^>]*href="/fonts/${font}\\.woff2"`));
  }
});

it("ships no server code", () => {
  const serverEntries = ["functions", "public/_worker.js", "public/_routes.json"];
  expect(serverEntries.filter((path) => existsSync(path))).toEqual([]);
});

// `main.tsx` monta a própria raiz e só roda uma vez por arquivo.
it("shows the demo to a visitor who has cookies, without reading them or leaving", async () => {
  document.cookie = "synthetic_member=1; path=/";
  const readCookie = vi.spyOn(Document.prototype, "cookie", "get");
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  const startUrl = window.location.href;

  await act(async () => void (await import("../src/main.tsx")));
  await findTitle(/^Projeto Lithium$/);

  expect(screen.queryByText("MODO DEMO")).toBeNull();
  expect(window.location.href).toBe(startUrl);
  expect(readCookie).not.toHaveBeenCalled();
  root.remove();
}, 15000);

// A página do método saiu da demo: só os endereços dela vão para a landing. Os nomes com hash são os que o index.html
// pedia antes dos nomes fixos, e uma página guardada no aparelho ainda os pede.
it("redirects only the old method page and the old entry files", () => {
  const rules = readFileSync("public/_redirects", "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"));
  expect(rules.slice(0, 2)).toEqual([
    "/metodo https://lithium.app.br/ 302",
    "/metodo.html https://lithium.app.br/ 302",
  ]);
  // Script vai para script e estilo para estilo: trocados, o navegador recusa o arquivo pelo tipo.
  const entryRules = rules.slice(2);
  expect(entryRules).toHaveLength(8);
  for (const rule of entryRules)
    expect(rule).toMatch(/^\/assets\/(?:index|main)-[\w-]{8}\.(js|css) \/app\.\1 302$/);
});

// Sem a opção, um endereço errado no anúncio responde 404 de corpo vazio: uma tela branca.
it("answers an unknown address with the not-found page, which leads to the demo", () => {
  expect(readFileSync("wrangler.jsonc", "utf8")).toContain('"not_found_handling": "404-page"');
  expect(readFileSync("public/404.html", "utf8")).toContain('<a href="/">');
});

// Os cartões da demo usam as imagens do `public/`: todo arquivo do srcset tem de existir lá.
it("serves every highlight card image and srcset file from public", () => {
  const pillars = Object.keys(PROTOCOL_CARDS);
  const features = Object.keys(FEATURE_CARDS) as (keyof typeof FEATURE_CARDS)[];
  for (const pillar of pillars) render(<ProtocolHighlight pillar={pillar} />);
  for (const feature of features) render(<FeatureHighlight feature={feature} />);

  const images = [...document.querySelectorAll("img")];
  expect(images).toHaveLength(pillars.length + features.length);
  for (const image of images) {
    const srcset = image.getAttribute("srcset") ?? "";
    expect(srcset).not.toBe("");
    const candidates = srcset.split(",").map((candidate) => candidate.trim().split(" ")[0]);
    for (const url of [image.getAttribute("src"), ...candidates])
      expect(existsSync(`public${url}`), String(url)).toBe(true);
  }
});

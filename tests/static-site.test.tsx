// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, screen } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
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
      "Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors https://lithium.app.br https://www.lithium.app.br; upgrade-insecure-requests",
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

// O método é uma página estática da demo: sem script inline (a CSP só aceita 'self') e sem endereço de fora.
it("ships the method page as local code, with no inline script and no outside host", () => {
  const html = readFileSync("metodo.html", "utf8");
  expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
  expect(html).not.toMatch(/(?:src|href)="https?:/);
  expect(html).toContain('src="/method/entry.jsx"');
});

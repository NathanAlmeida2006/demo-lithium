import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";

const SCRIPT = resolve("scripts/check-dist.mjs");

const CLEAN_BUNDLE = [
  "window.zaraz",
  "ViewContent",
  "Demo_FirstInteraction",
  "Demo_LockedFeatureClick",
  "AddToCart",
  "Paywall_To_LP",
  "https://pay.hotmart.com/Y108171272A",
].join(" ");

const HOME =
  '<script type="module" crossorigin src="/app.js"></script>' +
  '<link rel="stylesheet" crossorigin href="/app.css">';

/** Roda o script real sobre um `dist/` sintético, com a página inicial certa se o teste não der outra. */
function check(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "check-dist-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "dist"));
  for (const [name, text] of Object.entries({ "index.html": HOME, ...files }))
    writeFileSync(join(root, "dist", name), text);
  const { status, stderr } = spawnSync(process.execPath, [SCRIPT], {
    cwd: root,
    encoding: "utf8",
  });
  return { status, stderr };
}

describe("check-dist", () => {
  it("passes a clean bundle", () => {
    expect(check({ "app.js": CLEAN_BUNDLE }).status).toBe(0);
  });

  it.each([
    ["a Meta pixel", 'fbq("track")'],
    ["a checkout start event", 'track("InitiateCheckout")'],
    ["a purchase event", 'track("Purchase")'],
    ["a lead event", 'track("Lead")'],
    ["persistent workout data", 'localStorage.setItem("records", data)'],
    ["IndexedDB", "indexedDB.open()"],
    ["a service worker", "navigator.serviceWorker.register()"],
    ["an editorial dossier name", '{"backing":"dossie-synthetic"}'],
    ["an internal source path", '{"source":"01-lithium/synthetic"}'],
  ])("fails on %s", (_name, text) => {
    const result = check({ "app.js": CLEAN_BUNDLE, "extra.js": text });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/forbidden_text: .+extra\.js/);
  });

  it.each(["sw.js", "manifest.json", "app.webmanifest", "app.js.map"])("fails on %s", (name) => {
    const result = check({ "app.js": CLEAN_BUNDLE, [name]: "{}" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("forbidden_file");
  });

  it.each(["Demo_FirstInteraction", "https://pay.hotmart.com/Y108171272A"])(
    "fails when the bundle loses %s",
    (term) => {
      const result = check({ "app.js": CLEAN_BUNDLE.replace(term, "") });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("missing_text");
    },
  );

  it.each([
    ["a hashed script", HOME.replace("/app.js", "/assets/index-B55r_6SK.js")],
    ["a hashed stylesheet", HOME.replace("/app.css", "/assets/index-D4Cn4vCe.css")],
    ["one more hashed file", HOME + '<link rel="modulepreload" href="/assets/lazy-6UstAddT.js">'],
    ["no script", HOME.replace(/<script.*<\/script>/, "")],
  ])("fails when the home page asks for %s", (_name, html) => {
    const result = check({ "app.js": CLEAN_BUNDLE, "index.html": html });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("unstable_entry");
  });
});

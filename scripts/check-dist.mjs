/** Última etapa do build: o `dist/` é público, então nada do que ficou fora da demo pode estar nele. */
import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

const DIST = "dist";
const TEXT_EXTENSIONS = new Set([".html", ".js", ".css", ".json", ".svg", ".map", ".txt", ""]);

const FORBIDDEN_TEXT = [
  "fbevents",
  "fbq(",
  "connect.facebook.net",
  "facebook.com/tr",
  "InitiateCheckout",
  "Purchase",
  "dossie-",
  "01-lithium/",
  "resend",
  "send-preview",
  "IndexedDB",
  "localStorage",
  "sessionStorage",
  "lithium-device",
  "lithium-photos",
  // Só o acesso real: o React DOM cita "serviceworker" entre os valores de `<link as>`.
  "navigator.serviceWorker",
];
const FORBIDDEN_FILE =
  /(^|\/)(sw\.js|workbox-[^/]*|registerSW\.js|manifest\.json)$|\.(webmanifest|map)$/i;

const REQUIRED_TEXT = [
  "zaraz",
  "ViewContent",
  "Demo_FirstInteraction",
  "Demo_LockedFeatureClick",
  "AddToCart",
  "Paywall_To_LP",
];
const CHECKOUT_URL = /https:\/\/pay\.hotmart\.com\/[A-Z0-9]+/;
const LEAD_EVENT = /["'`]Lead["'`]/;
/** O Instagram pode abrir um index.html guardado antes da última publicação: o que ele pede não pode mudar de nome. */
const STABLE_ENTRY = ["/app.css", "/app.js"];

const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));
const texts = files
  .filter((file) => TEXT_EXTENSIONS.has(extname(file)))
  .map((file) => ({ file, text: readFileSync(file, "utf8") }));
const bundle = texts.map(({ text }) => text).join("\n");

const problems = files
  .filter((file) => FORBIDDEN_FILE.test(file))
  .map((file) => `forbidden_file: ${file}`);

for (const { file, text } of texts) {
  // Só a preferência de cookies pode persistir entre visitas.
  const lowerText = text
    .replace(/localStorage\.(?:getItem|setItem)\((["'`])fluor:consent\1(?=[,)])/g, "")
    .toLowerCase();
  for (const term of FORBIDDEN_TEXT)
    if (lowerText.includes(term.toLowerCase()))
      problems.push(`forbidden_text: "${term}" in ${file}`);
  if (LEAD_EVENT.test(text)) problems.push(`forbidden_text: "Lead" in ${file}`);
}

for (const term of REQUIRED_TEXT)
  if (!bundle.includes(term)) problems.push(`missing_text: "${term}"`);
if (!CHECKOUT_URL.test(bundle)) problems.push("missing_text: Hotmart checkout URL");

const home = readFileSync(join(DIST, "index.html"), "utf8");
const entryFiles = [...home.matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g)]
  .map(([, url]) => url)
  .sort();
if (entryFiles.join() !== STABLE_ENTRY.join())
  problems.push(`unstable_entry: index.html asks for ${entryFiles.join(", ") || "nothing"}`);

if (problems.length > 0) {
  console.error(`check-dist: failed\n${problems.join("\n")}`);
  process.exit(1);
}
console.info(`check-dist: pass (${files.length} files)`);

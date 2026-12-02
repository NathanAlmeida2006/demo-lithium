import { readSession, writeSession } from "./session-storage.ts";

const STORAGE_KEY = "lithium-demo:utms";
const MAX_VALUE_LENGTH = 512;
const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;

/** Fica só com os parâmetros conhecidos e preenchidos, venham da URL ou do armazenamento. */
function pickUtms(query: string): URLSearchParams {
  const source = new URLSearchParams(query);
  const utms = new URLSearchParams();
  for (const key of UTM_KEYS) {
    // O teto evita que um link forjado gere endereços grandes demais para o checkout.
    const value = source.get(key)?.trim().slice(0, MAX_VALUE_LENGTH);
    if (value) utms.set(key, value);
  }
  return utms;
}

const readUtms = () => pickUtms(readSession(STORAGE_KEY) ?? "");

/** Salva o primeiro conjunto da sessão e o mantém inteiro: completar depois misturaria duas campanhas. */
export function captureUtms(): void {
  if (readUtms().toString()) return;
  const utms = pickUtms(window.location.search).toString();
  if (utms) writeSession(STORAGE_KEY, utms);
}

function appendUtms(baseUrl: string, utms: URLSearchParams): URL {
  const url = new URL(baseUrl);
  utms.forEach((value, key) => url.searchParams.set(key, value));
  return url;
}

/** Além das UTMs, preenche `src` e `sck`, os campos de origem da Hotmart. */
export function buildHotmartUrl(baseUrl: string): string {
  const utms = readUtms();
  const url = appendUtms(baseUrl, utms);
  const source = utms.get("utm_source");
  const content = utms.get("utm_content");
  if (source) url.searchParams.set("src", source);
  if (content) url.searchParams.set("sck", content);
  return url.toString();
}

export function buildLpUrl(baseUrl: string): string {
  return appendUtms(baseUrl, readUtms()).toString();
}

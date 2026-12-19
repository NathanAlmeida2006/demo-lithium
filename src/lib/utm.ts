const MAX_VALUE_LENGTH = 512;
const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;

/** Fica só com os parâmetros conhecidos e preenchidos, vindos da URL. */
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

let capturedUtms = new URLSearchParams();

/** Retém o primeiro conjunto da página e o mantém inteiro: completar depois misturaria duas campanhas. */
export function captureUtms(): void {
  if (!capturedUtms.size) capturedUtms = pickUtms(window.location.search);
}

function appendUtms(baseUrl: string, utms: URLSearchParams): URL {
  const url = new URL(baseUrl);
  utms.forEach((value, key) => url.searchParams.set(key, value));
  return url;
}

/** Além das UTMs, preenche `src` e `sck`, os campos de origem da Hotmart. */
export function buildHotmartUrl(baseUrl: string): string {
  const utms = capturedUtms;
  const url = appendUtms(baseUrl, utms);
  const source = utms.get("utm_source");
  const content = utms.get("utm_content");
  if (source) url.searchParams.set("src", source);
  if (content) url.searchParams.set("sck", content);
  return url.toString();
}

/** A landing recebe a campanha e a repassa ao checkout dela. */
export function buildLandingUrl(baseUrl: string): string {
  return appendUtms(baseUrl, capturedUtms).toString();
}

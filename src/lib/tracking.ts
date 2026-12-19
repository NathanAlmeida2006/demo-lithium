import type { PaywallFeature } from "../data/features.ts";
import { isEmbedded } from "./embed.ts";

type EventProperties = Record<string, string | number>;

declare global {
  interface Window {
    /** Injetado pela Cloudflare no domínio publicado; não existe em localhost. */
    zaraz?: { track?: (event: string, properties?: EventProperties) => unknown };
  }
}

/**
 * Medição nunca derruba a demo nem o checkout: falha do Zaraz só aparece em desenvolvimento.
 * Embutida na landing, quem aperta os botões é o piloto: nada é medido.
 */
async function send(event: string, properties?: EventProperties): Promise<void> {
  if (isEmbedded) return;
  if (import.meta.env.DEV) console.info("[tracking]", event, properties);
  try {
    await window.zaraz?.track?.(event, properties);
  } catch (error) {
    if (import.meta.env.DEV) console.error("[tracking] send_failed", event, error);
  }
}

const sentEvents = new Set<string>();

/** O efeito duplo do StrictMode não repete o evento na mesma página. */
function sendOncePerPage(event: string, properties: EventProperties): void {
  if (sentEvents.has(event)) return;
  // Sem Zaraz, a próxima oportunidade pode tentar novamente.
  if (window.zaraz?.track || import.meta.env.DEV) sentEvents.add(event);
  void send(event, properties);
}

export function trackDemoView(): void {
  sendOncePerPage("ViewContent", { content_name: "demo_app" });
}

export function trackFirstInteraction(): void {
  sendOncePerPage("Demo_FirstInteraction", {
    device: window.innerWidth < 768 ? "mobile" : "desktop",
  });
}

/** O botão da barra não é uma trava: só conta como `AddToCart`. */
export function trackPaywallOpen(feature: PaywallFeature): void {
  if (feature !== "topbar_unlock") void send("Demo_LockedFeatureClick", { feature });
  void send("AddToCart", {
    content_name: "lithium_pro_paywall",
    value: 79.99,
    currency: "BRL",
  });
}

export function trackLandingClick(): void {
  void send("Paywall_To_LP");
}

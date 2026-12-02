import type { PaywallFeature } from "../data/features.ts";
import { readSession, writeSession } from "./session-storage.ts";

type EventProperties = Record<string, string | number>;

declare global {
  interface Window {
    /** Injetado pela Cloudflare no domínio publicado; não existe em localhost. */
    zaraz?: { track?: (event: string, properties?: EventProperties) => unknown };
  }
}

/** Medição nunca derruba a demo nem o checkout: falha do Zaraz só aparece em desenvolvimento. */
async function send(event: string, properties?: EventProperties): Promise<void> {
  if (import.meta.env.DEV) console.info("[tracking]", event, properties);
  try {
    await window.zaraz?.track?.(event, properties);
  } catch (error) {
    if (import.meta.env.DEV) console.error("[tracking] send_failed", event, error);
  }
}

/** A marca fica no `sessionStorage`: nem o efeito duplo do StrictMode nem recarregar a página repetem o evento. */
function sendOncePerSession(event: string, properties: EventProperties): void {
  const key = `lithium-demo:sent:${event}`;
  if (readSession(key)) return;
  // Sem Zaraz nada foi enviado: não marca, e a próxima oportunidade tenta de novo.
  if (window.zaraz?.track || import.meta.env.DEV) writeSession(key, "1");
  void send(event, properties);
}

export function trackDemoView(): void {
  sendOncePerSession("ViewContent", { content_name: "demo_app" });
}

export function trackFirstInteraction(): void {
  sendOncePerSession("Demo_FirstInteraction", {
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

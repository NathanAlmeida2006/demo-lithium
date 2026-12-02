import { useSyncExternalStore } from "react";
import type { PaywallFeature } from "../data/features.ts";
import { trackPaywallOpen } from "../lib/tracking.ts";

/** Qualquer tela abre o Paywall por aqui, sem passar função de mão em mão. */
let current: PaywallFeature | null = null;
const listeners = new Set<() => void>();

function publish(next: PaywallFeature | null): void {
  current = next;
  listeners.forEach((notify) => notify());
}

export function openPaywall(feature: PaywallFeature): void {
  trackPaywallOpen(feature);
  publish(feature);
}

export const closePaywall = () => publish(null);

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export const usePaywallFeature = () => useSyncExternalStore(subscribe, () => current);

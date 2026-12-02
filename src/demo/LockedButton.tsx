import type { ReactNode } from "react";
import { Icon } from "../components/ui/Icon.jsx";
import type { PaywallFeature } from "../data/features.ts";
import { openPaywall } from "./paywall-store.ts";

interface LockedButtonProps {
  feature: PaywallFeature;
  className?: string;
  children: ReactNode;
}

/** Controle travado: cadeado à vista, "(bloqueado)" para o leitor de tela, e o toque abre o Paywall. */
export function LockedButton({ feature, className = "button-copy", children }: LockedButtonProps) {
  return (
    <button
      type="button"
      className={`${className} is-locked`}
      data-seta="nenhuma"
      onClick={() => openPaywall(feature)}
    >
      <Icon name="cadeado" size={16} />
      {children} <span className="sr-only">(bloqueado)</span>
    </button>
  );
}

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../components/ui/Icon.jsx";
import { APP_URL, HOTMART_CHECKOUT_URL, LP_URL } from "../config/env.ts";
import type { PaywallFeature } from "../data/features.ts";
import { trackLandingClick } from "../lib/tracking.ts";
import { buildHotmartUrl, buildLpUrl } from "../lib/utm.ts";
import { closePaywall, usePaywallFeature } from "./paywall-store.ts";

const DEFAULT_TITLE = "Chega de improviso. Desbloqueie o sistema completo.";

const TITLES: Record<PaywallFeature, string> = {
  week_2: "A Semana 1 é só o aquecimento. Desbloqueie a progressão real.",
  diet: "Bata sua proteína sem virar refém de marmita.",
  sleep: "Recupere de verdade para o treino render.",
  consistency: "Faltou um dia? O plano de retorno mostra como seguir sem perder o ritmo.",
  kit: DEFAULT_TITLE,
  vibe: DEFAULT_TITLE,
  settings: DEFAULT_TITLE,
  profile: DEFAULT_TITLE,
  topbar_unlock: DEFAULT_TITLE,
};

const BENEFITS = [
  "Treino completo (Fases 1 a 3) com progressão de carga estruturada",
  "Protocolos práticos de Dieta, Sono e Plano de Retorno integrados",
  "Acesso vitalício ao app sem mensalidade",
];

/**
 * O `<dialog>` fica sempre montado: ao fechar pelo X, pelo Esc ou pelo voltar do Android, o próprio
 * navegador devolve o foco a quem abriu e avisa pelo evento `close`.
 */
export function PaywallModal() {
  const feature = usePaywallFeature();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // As UTMs são capturadas antes da primeira renderização e não mudam: os links são montados uma vez.
  const [links] = useState(() => ({
    checkout: buildHotmartUrl(HOTMART_CHECKOUT_URL),
    landing: buildLpUrl(LP_URL),
  }));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (feature && dialog && !dialog.open) dialog.showModal();
  }, [feature]);

  return (
    <dialog
      ref={dialogRef}
      className="paywall"
      data-lenis-prevent
      aria-labelledby={titleId}
      onClose={closePaywall}
    >
      {feature && (
        <>
          <button
            type="button"
            className="button-icon paywall-close"
            aria-label="Fechar"
            onClick={() => dialogRef.current?.close()}
          >
            <Icon name="fechar" />
          </button>
          <h2 id={titleId} className="paywall-title">
            {TITLES[feature]}
          </h2>
          <ul className="paywall-benefits">
            {BENEFITS.map((benefit) => (
              <li key={benefit}>
                <Icon name="check" size={18} />
                {benefit}
              </li>
            ))}
          </ul>
          <a className="button primary paywall-cta" data-seta="nenhuma" href={links.checkout}>
            DESBLOQUEAR ACESSO COMPLETO — R$ 79,99
          </a>
          <p className="paywall-terms">
            Pagamento único via Pix (ou 3x de R$ 28,55) • Liberação na hora • Garantia de 7 dias
          </p>
          <footer className="paywall-links">
            <a href={links.landing} onClick={trackLandingClick}>
              Ver todos os detalhes do método
            </a>
            <a href={APP_URL}>Já sou membro → Entrar</a>
          </footer>
        </>
      )}
    </dialog>
  );
}

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../components/ui/Icon.jsx";
import { APP_URL, HOTMART_CHECKOUT_URL, LP_URL } from "../config/env.ts";
import type { PaywallFeature } from "../data/features.ts";
import { trackLandingClick } from "../lib/tracking.ts";
import { buildHotmartUrl, buildLpUrl } from "../lib/utm.ts";
import { closePaywall, usePaywallFeature } from "./paywall-store.ts";

const DEFAULT_TITLE = "Lithium completo";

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
  "Treino em 3 fases com progressão de carga",
  "Protocolos de dieta e sono",
  "Plano de retorno para retomar a rotina",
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
          <header className="paywall-header">
            <button
              type="button"
              className="button-icon paywall-close"
              aria-label="Fechar"
              onClick={() => dialogRef.current?.close()}
            >
              <Icon name="fechar" size={20} />
            </button>
            <p className="paywall-access">Acesso vitalício</p>
            <h2 id={titleId} className="paywall-title">
              {TITLES[feature]}
            </h2>
          </header>
          <div className="paywall-body">
            <ul className="paywall-benefits">
              {BENEFITS.map((benefit) => (
                <li key={benefit}>
                  <Icon name="check" size={16} />
                  {benefit}
                </li>
              ))}
            </ul>
            <div className="paywall-offer">
              <div>
                <p className="paywall-price">
                  <strong>R$ 79,99</strong> no Pix
                </p>
                <p className="paywall-installments">Ou 3x de R$ 28,55 no cartão</p>
              </div>
              <a className="button primary paywall-cta" href={links.checkout}>
                Comprar acesso vitalício <Icon name="seta" size={18} />
              </a>
              <p className="paywall-terms">Liberação na hora · Garantia de 7 dias</p>
            </div>
            <footer className="paywall-links">
              <a href={links.landing} onClick={trackLandingClick}>
                Conhecer o método
              </a>
              <a href={APP_URL}>Entrar como membro</a>
            </footer>
          </div>
        </>
      )}
    </dialog>
  );
}

import { Icon } from "../components/ui/Icon.jsx";
import { PosterPanel } from "../components/ui/PosterPanel.jsx";
import type { PaywallFeature } from "../data/features.ts";
import { openPaywall } from "./paywall-store.ts";

interface LockedPanelProps {
  kicker: string;
  titleLines: string[];
  text: string;
  feature: PaywallFeature;
  backHref: string;
  backLabel: string;
}

/** A tela de quem chega por endereço a uma área travada. Nada do conteúdo dela existe na demo. */
export function LockedPanel(props: LockedPanelProps) {
  const { kicker, titleLines, text, feature, backHref, backLabel } = props;
  return (
    <div className="today-screen locked-screen">
      <PosterPanel
        id="locked-title"
        titleAs="h1"
        kicker={kicker}
        titleLines={titleLines}
        action={
          <>
            <button
              type="button"
              className="button primary"
              data-seta="nenhuma"
              onClick={() => openPaywall(feature)}
            >
              <Icon name="cadeado" size={18} />
              Desbloquear
            </button>
            <a className="button secondary" data-seta="back" href={backHref}>
              {backLabel}
            </a>
          </>
        }
      >
        <p className="today-body">{text}</p>
      </PosterPanel>
    </div>
  );
}

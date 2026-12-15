import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../components/ui/Icon.jsx";
import { APP_URL, HOTMART_CHECKOUT_URL } from "../config/links.ts";
import { isMotionReduced } from "../sensory/tokens.js";
import { trackLandingClick } from "../lib/tracking.ts";
import { buildHotmartUrl } from "../lib/utm.ts";
import { closePaywall, usePaywallFeature } from "./paywall-store.ts";

/** O mesmo título (e os mesmos benefícios) em toda tela de oferta, qualquer que seja o recurso que a abriu. */
const TITLE = "Lithium completo";

/** O tempo da animação de saída (`paywall-out` em demo.css). */
const CLOSE_MS = 240;

/** O método fica no código da demo (`metodo.html`, a cópia da landing): "Conhecer mais" não sai dela. */
const METHOD_URL = "/metodo.html";

/** A ordem de entrada: cada bloco chega um pouco depois do anterior. */
const at = (order: number) => ({ "--i": order }) as CSSProperties;

/** O selo que quebra a linha depois de "Liberação" ("Liberação" e "na hora" em duas linhas). */
const LIBERACAO = "Liberação na hora";

/** Os selos da landing, com o desenho dela (traços de 24 por 24): a prova de que a compra é segura. */
const SEALS: [label: string, paths: string[]][] = [
  [
    "Pagamento via Hotmart",
    ["M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M2 10h20"],
  ],
  [
    "Compra protegida",
    [
      "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z",
      "M7 11V7a5 5 0 0 1 10 0v4",
    ],
  ],
  [LIBERACAO, ["M13 2 4 14h7l-1 8 9-12h-7z"]],
];

/** O escudo da garantia, o mesmo da landing. */
const SHIELD = [
  "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
  "m9 12 2 2 4-4",
];

/** O desenho de traço da landing: o mesmo para o escudo e para os selos. */
function Stroke({ paths }: { paths: string[] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** O que o app dá, uma linha cada: o ícone na cor do protocolo, e o que vende em destaque. */
const BENEFITS: {
  icons: [name: string, color: string][];
  before?: string;
  lead: string;
  after?: string;
}[] = [
  {
    icons: [["treino", "var(--crimson)"]],
    lead: "Treino em 3 fases",
    after: " com progressão de carga",
  },
  {
    icons: [
      ["dieta", "var(--pest)"],
      ["sono", "var(--vigil)"],
    ],
    before: "Protocolos de ",
    lead: "dieta e sono",
  },
  { icons: [["alvo", "var(--bone)"]], lead: "Plano de retorno", after: " para retomar a rotina" },
];

/**
 * O `<dialog>` fica sempre montado: ao fechar pelo X, pelo Esc ou pelo voltar do Android, o próprio
 * navegador devolve o foco a quem abriu e avisa pelo evento `close`.
 */
export function PaywallModal() {
  const feature = usePaywallFeature();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // As UTMs são capturadas antes da primeira renderização e não mudam: o link é montado uma vez.
  const [checkoutUrl] = useState(() => buildHotmartUrl(HOTMART_CHECKOUT_URL));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (feature && dialog && !dialog.open) dialog.showModal();
  }, [feature]);

  /** Fecha com a animação de saída; com movimento reduzido, fecha na hora. */
  const requestClose = () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.hasAttribute("data-closing")) return;
    if (isMotionReduced()) return dialog.close();
    dialog.setAttribute("data-closing", "");
    window.setTimeout(() => {
      dialog.removeAttribute("data-closing");
      dialog.close();
    }, CLOSE_MS);
  };

  return (
    <dialog
      ref={dialogRef}
      className="paywall"
      data-lenis-prevent
      aria-labelledby={titleId}
      onClose={closePaywall}
      onCancel={(event) => {
        // O Esc também passa pela animação de saída.
        event.preventDefault();
        requestClose();
      }}
    >
      {feature && (
        <>
          <button
            type="button"
            className="button-icon paywall-close"
            aria-label="Fechar"
            onClick={requestClose}
          >
            <Icon name="fechar" size={20} />
          </button>
          <div className="paywall-panel">
            <section className="paywall-pitch">
              <span className="paywall-word" aria-hidden="true">
                Lithium
              </span>
              <p className="paywall-access">Acesso vitalício</p>
              <h2 id={titleId} className="paywall-title" data-brand>
                {TITLE}
              </h2>
              <ul className="paywall-benefits">
                {BENEFITS.map(({ icons, before, lead, after }, index) => (
                  <li key={lead} style={at(index + 1)}>
                    <span className="paywall-benefit__tile" aria-hidden="true">
                      {icons.map(([name, color]) => (
                        <span key={name} style={{ color }}>
                          <Icon name={name} size={18} />
                        </span>
                      ))}
                    </span>
                    <span>
                      {before}
                      <b>{lead}</b>
                      {after}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <div className="paywall-buy" style={at(2)}>
              <div>
                <p className="paywall-price">
                  <strong>R$ 79,99</strong> <span>no Pix</span>
                </p>
                <p className="paywall-installments">Ou 3x de R$ 28,55 no cartão</p>
              </div>
              <a className="button primary paywall-cta" href={checkoutUrl}>
                Comprar acesso vitalício <Icon name="seta" size={18} />
              </a>
              <p className="paywall-guarantee">
                <span className="paywall-guarantee__shield">
                  <Stroke paths={SHIELD} />
                </span>
                <span>
                  <strong>Garantia de 7 dias.</strong>
                  <span className="paywall-guarantee__terms">
                    Não gostou? Receba 100% de volta na Hotmart, sem perguntas.
                  </span>
                </span>
              </p>
              <footer className="paywall-links">
                <a href={METHOD_URL} onClick={trackLandingClick}>
                  Conhecer mais
                </a>
                <a href={APP_URL}>Login</a>
              </footer>
            </div>
          </div>
          <div className="paywall-seals" style={at(4)}>
            {SEALS.map(([label, paths]) => (
              <span key={label}>
                <Stroke paths={paths} />
                {label === LIBERACAO ? (
                  <>
                    Liberação <br />
                    na hora
                  </>
                ) : (
                  label
                )}
              </span>
            ))}
          </div>
        </>
      )}
    </dialog>
  );
}

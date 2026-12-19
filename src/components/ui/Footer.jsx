import { ManageCookies } from "../../demo/ConsentBanner.tsx";
import { useState } from "react";
import { TermsDialog } from "../features/TermsDialog.jsx";

/**
 * @param {{showTerms?: boolean}} [props]
 * @returns {import("react").JSX.Element} O rodapé de Hoje, do Registro e das abas de EU.
 */
export function Footer({ showTerms = false } = {}) {
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  return (
    <>
      <footer className="today-footer">
        <div className="today-footer-base py-5 [border-top:var(--thread)]">
          <p className="record-small">
            &copy; {new Date().getFullYear()} Lithium. Todos os direitos reservados.
          </p>
          {showTerms && (
            <button
              type="button"
              className="today-footer-terms"
              aria-haspopup="dialog"
              onClick={() => setIsTermsOpen(true)}
            >
              Termos de uso
            </button>
          )}
          <ManageCookies />
        </div>
        <div className="today-footer-range">
          <img
            className="today-footer-wordmark"
            src="/lithium-wordmark.svg"
            alt="Lithium"
            width="142"
            height="38"
          />
          <p className="today-footer-tagline">O básico bem feito, provado, sem mágica.</p>
        </div>
      </footer>
      {isTermsOpen && <TermsDialog onClose={() => setIsTermsOpen(false)} />}
    </>
  );
}

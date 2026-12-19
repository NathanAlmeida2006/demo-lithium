import { useEffect, useState, useSyncExternalStore } from "react";
import { syncClarity } from "../lib/clarity.ts";
import { isEmbedded } from "../lib/embed.ts";

const listeners = new Set<() => void>();
let answer: boolean | null | undefined;

function readConsent() {
  if (isEmbedded) return null;
  if (answer === undefined) {
    try {
      const stored = localStorage.getItem("fluor:consent");
      answer = stored === "true" ? true : stored === "false" ? false : null;
    } catch {
      answer = null;
    }
  }
  return answer;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function answerConsent(value: boolean | null) {
  answer = value;
  try {
    localStorage.setItem("fluor:consent", JSON.stringify(value));
  } catch {
    // A escolha continua válida nesta página.
  }
  for (const listener of listeners) listener();
}

export function ManageCookies() {
  const consent = useSyncExternalStore(subscribe, readConsent);
  if (consent === null) return null;
  return (
    <button type="button" className="today-footer-terms" onClick={() => answerConsent(null)}>
      Gerenciar cookies
    </button>
  );
}

export function ConsentBanner() {
  const consent = useSyncExternalStore(subscribe, readConsent);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (import.meta.env.PROD || import.meta.env.VITE_ENABLE_PIXEL_DEV === "1")
      syncClarity(consent === true);
  }, [consent]);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready || consent !== null) return null;
  return (
    <aside className="demo-consent" aria-label="Aviso de cookies">
      <p>
        Aceitar uso de cookies para navegação?{" "}
        <a className="underline" href="https://lithium.app.br/privacy.html">
          Política de privacidade
        </a>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => answerConsent(false)}>
          Recusar
        </button>
        <button type="button" onClick={() => answerConsent(true)}>
          Aceitar
        </button>
      </div>
    </aside>
  );
}

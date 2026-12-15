/**
 * Entrada do método: a cópia da landing que o "Conhecer mais" do Paywall abre (`metodo.html`), sem sair do código da demo.
 * Segunda página do mesmo build, com o próprio CSS e fora do `tsc`. Ficaram de fora PostHog, Pixel, Clarity, o aviso de
 * consentimento, a seção do vídeo com áudio e o pré-render; o checkout e as UTMs são os da demo (`src/lib/utm.ts`).
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { captureUtms } from "../src/lib/utm.ts";
import { App } from "./app/App.jsx";

// A origem da visita (UTMs) é guardada antes de tudo, como na demo: o checkout deste método a repassa à Hotmart.
captureUtms();

// O relógio que a landing escrevia inline no HTML: a CSP da demo não aceita script inline, então ele mora aqui.
// Se o pacote não acordar em 8 s, a classe `js` sai e toda palavra apagada volta a aparecer.
const root = document.documentElement;
root.classList.add("js");
setTimeout(() => {
  if (!root.classList.contains("pronto")) root.classList.remove("js");
}, 8000);

// Aberta de um link, a página abre sempre no topo.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

createRoot(/** @type {HTMLElement} */ (document.getElementById("raiz"))).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

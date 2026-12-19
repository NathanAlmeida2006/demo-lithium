import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.jsx";
import { ScreenError } from "./app/ScreenError.jsx";
import { start } from "./data/infra/repository.ts";
import { isEmbedded } from "./lib/embed.ts";
import { captureUtms } from "./lib/utm.ts";
import "./styles/main.css";
import "./styles/page-transition.css";

// Antes da primeira renderização: o Paywall monta os links com as UTMs capturadas.
captureUtms();
start();

const root = document.getElementById("root");
if (!root) throw new Error("root_element_missing");

// A rede de fora pega o que a de dentro (em volta de cada tela, no App) não pega.
createRoot(root).render(
  <StrictMode>
    <ScreenError>
      <App />
    </ScreenError>
  </StrictMode>,
);

if (isEmbedded) {
  document.documentElement.dataset.embedded = "";
  const landingOrigins = ["https://lithium.app.br", "https://www.lithium.app.br"];
  // O `npm run dev` da landing, para ver as duas juntas antes de publicar.
  if (import.meta.env.DEV) landingOrigins.push("http://localhost:5173");

  const handleInit = (event: MessageEvent) => {
    if (event.source !== window.parent || event.data !== "lithium-demo-init") return;
    if (!landingOrigins.includes(event.origin)) return;
    window.removeEventListener("message", handleInit);
    window.parent.postMessage("lithium-demo-ready", event.origin);
    // Se o piloto não chegar ou parar, a landing fica com a tela da demo parada.
    import("./demo/autopilot.ts")
      .then(({ runAutopilot }) => runAutopilot())
      .catch((error: unknown) => console.error("autopilot_stopped", error));
  };
  window.addEventListener("message", handleInit);
}

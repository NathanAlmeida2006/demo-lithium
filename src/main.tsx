import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.jsx";
import { ScreenError } from "./app/ScreenError.jsx";
import { start } from "./data/infra/repository.ts";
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

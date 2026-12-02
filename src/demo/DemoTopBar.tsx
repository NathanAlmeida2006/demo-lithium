import { openPaywall } from "./paywall-store.ts";

/** Barra fixa da demo, acima das telas do app. */
export function DemoTopBar() {
  return (
    <aside className="demo-bar" aria-label="Modo demonstração">
      <span className="demo-badge">MODO DEMO</span>
      <button
        type="button"
        className="demo-unlock"
        data-seta="nenhuma"
        onClick={() => openPaywall("topbar_unlock")}
      >
        DESBLOQUEAR
      </button>
    </aside>
  );
}

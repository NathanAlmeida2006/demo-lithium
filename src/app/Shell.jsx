import { buildLink } from "../components/ui/format.js";
import { openPaywall } from "../demo/paywall-store.ts";
import { Icon } from "../components/ui/Icon.jsx";
import { TABS, ROUTES } from "./routes.js";

/**
 * A navegação principal: lateral no monitor, barra na base do celular (interface.css).
 * @param {object} props
 * @param {string} props.screen - Id da tela aberta; marca a aba correspondente.
 * @param {string} props.pillar - Protocolo ativo, que vai no endereço de cada aba.
 * @returns {import("react").JSX.Element} A navegação lateral.
 */
export function SideNavigation({ screen, pillar }) {
  const tab = ROUTES[screen]?.aba || screen;
  return (
    <aside className="navigation-side">
      <a className="subscription" href="#/hoje" aria-label="Lithium, início">
        <span className="wordmark-grupo">
          <img
            className="wordmark"
            src="/lithium-wordmark.svg"
            alt="Lithium"
            width="142"
            height="38"
          />
          <small>PROTOCOLOS</small>
        </span>
      </a>
      <nav className="nav-main" aria-label="Navegação principal">
        {TABS.map(([id, name]) => (
          <a
            key={id}
            href={buildLink(id, ROUTES[id].pillar && pillar)}
            aria-current={tab === id ? "page" : undefined}
            data-icon-motion={id === "exercicios" || id === "trilha" ? "settle" : undefined}
          >
            <Icon name={id} />
            <span>{name}</span>
            {id === tab && <span className="nav-mark" aria-hidden="true" />}
          </a>
        ))}
      </nav>
    </aside>
  );
}

/**
 * A barra de cima: a marca (só no celular, no monitor ela já está na lateral),
 * e o atalho pro Social Vibe.
 * @returns {import("react").JSX.Element} A barra superior.
 */
export function TopBar() {
  return (
    <header className="bar-top">
      <a className="mark-top" href="#/hoje" aria-label="Lithium, início">
        <img className="wordmark" src="/lithium-wordmark.svg" alt="" width="104" height="28" />
      </a>
      <div className="bar-actions flex items-center gap-4 ml-auto [@media(max-width:899px)]:gap-2">
        <a className="button-icon" href={buildLink("eu", "vibe")} aria-label="Social Vibe">
          <Icon name="raio" />
        </a>
        <button
          type="button"
          className="bar-unlock"
          data-seta="nenhuma"
          onClick={() => openPaywall("topbar_unlock")}
        >
          DESBLOQUEAR
        </button>
      </div>
    </header>
  );
}

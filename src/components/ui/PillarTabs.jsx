import { PILLARS } from "../../content/catalog.js";
import { buildLink } from "./format.js";
import { Icon } from "./Icon.jsx";

/**
 * A troca entre os três protocolos, na Trilha.
 * @param {object} props
 * @param {string} props.pillar - Id do protocolo aberto, marcado como página atual.
 * @returns {import("react").JSX.Element} A navegação entre os protocolos.
 */
export function PillarTabs({ pillar }) {
  return (
    <nav className="tabs-pillars" aria-label="Protocolos">
      {PILLARS.map((p) => (
        <a
          key={p.id}
          href={buildLink("trilha", p.id)}
          aria-current={pillar === p.id ? "page" : undefined}
        >
          <Icon name={p.icon} />
          {p.name}
        </a>
      ))}
    </nav>
  );
}

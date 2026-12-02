import { useContent } from "../../components/ui/useContent.js";
import { ContentState } from "../../components/ui/ModuleText.jsx";
import { LearningCard } from "../../components/features/LearningCard.jsx";
import { DotField } from "../../components/ui/DotField.jsx";
import { LockedPanel } from "../../demo/LockedPanel.tsx";

/** Os guias que o "Como executar" do Treino A abre: são a única parte do Kit liberada. */
const OPEN_GUIDES = [
  "modulo-02-agachar",
  "modulo-03-empurrar",
  "modulo-04-puxar",
  "modulo-06-empurrar-na-vertical",
  "modulo-07-acessorios",
];

/** @typedef {{id: string, title: string, text: string, format: string}} Guide */

/**
 * O Kit é travado. A exceção é o guia de movimento aberto a partir do Treino A.
 * @param {object} props
 * @param {string} props.pillar - Pilar do endereço.
 * @param {string} [props.destination] - Id do módulo pedido.
 * @param {string|null} [props.returnRoute] - Endereço de volta à atividade, se a viagem veio de uma.
 * @returns {import("react").JSX.Element} O guia liberado, ou a tela do Kit travado.
 */
export function GuideScreen({ pillar, destination, returnRoute }) {
  if (pillar !== "hipertrofia" || !destination || !OPEN_GUIDES.includes(destination))
    return (
      <LockedPanel
        kicker="o kit"
        titleLines={["O", "Kit."]}
        text="Anexos e fontes dos protocolos fazem parte do app completo."
        feature="kit"
        backHref="#/trilha"
        backLabel="Voltar à trilha"
      />
    );
  return <Guide destination={destination} returnRoute={returnRoute} />;
}

/** @param {{destination: string, returnRoute?: string|null}} props */
function Guide({ destination, returnRoute }) {
  const loadState = useContent("hipertrofia");
  const modules = /** @type {{sessions: {modules: Guide[]}[]}|null} */ (loadState.content)
    ?.sessions[0]?.modules;
  const guide = modules?.find((item) => item.id === destination);
  return (
    <div className="today-screen kit-screen">
      <header className="note-cover">
        <DotField variant="capa" />
        <div className="note-envelope">
          <nav className="note-navigation" aria-label="Voltar">
            <a className="back-app" href={returnRoute || "#/anotar/treino"}>
              ← Voltar ao treino
            </a>
          </nav>
          <div className="note-heading">
            <p className="overtitle">(como executar)</p>
            <h1 tabIndex={-1}>{guide?.title ?? "Guia"}</h1>
          </div>
        </div>
      </header>
      <section className="ruler-block kit-reading">
        <DotField variant="estelar" />
        <article className="reference">
          {guide && <LearningCard module={guide} pillar="hipertrofia" />}
          <ContentState loadState={loadState} />
        </article>
      </section>
    </div>
  );
}

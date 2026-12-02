import { Model3D } from "./Model3D.jsx";
import { useEffect, useRef } from "react";
import { ModuleText } from "../ui/ModuleText.jsx";
import { Icon } from "../ui/Icon.jsx";
import { getCareGroups } from "../../content/experiences.js";
import { animateCard } from "../../sensory/reveal.js";

/**
 * O rótulo diz o que o formato é, e não manda o leitor fazer nada (§9.5 do
 * mestre; RED-G14): "Mito", e não "Coloque a ideia à prova". A instrução que
 * ficava embaixo dele saiu, porque descrevia controle que nem sempre existia
 * ("Toque nos itens" acima de três parágrafos sem item).
 */
/** @type {Record<string, [string, string]>} */
const FORMATS = {
  care: ["Cuidados", "cadeado"],
  myth: ["Mito", "alvo"],
  explore: ["Tabela", "kit"],
  steps: ["Passo a passo", "trilha"],
  scenes: ["Cena", "sono"],
  concept: ["Conceito", "alvo"],
};

/**
 * Módulo do conteúdo de aprendizado, como vem do JSON de `src/content`.
 * @typedef {object} LearningModule
 * @property {string} id
 * @property {string} text - Texto do módulo, com marcas de markdown mínimo.
 * @property {string} format - Chave de `FORMATS` ou `reference`.
 * @property {string[]} [careLabels] - Títulos dos grupos, só no formato `care`.
 */

/**
 * Apresenta um módulo de aprendizado no formato dele: a consulta vai direto ao texto; os demais ganham o cartão com rótulo e ícone.
 * @param {object} props
 * @param {LearningModule} props.module - Módulo do conteúdo, com `id`, `text`, `format` e, no cuidado, `careLabels`.
 * @param {string} props.pillar - Pilar do protocolo; entra na chave do cartão, para remontar ao trocar de protocolo.
 * @returns {import("react").JSX.Element|null} O cartão, ou nada enquanto o texto do módulo não chegou.
 */
export function LearningCard({ module, pillar }) {
  // O catálogo chega antes do texto ao trocar de protocolo após uma recarga.
  if (typeof module.text !== "string") return null;
  const format = module.format;
  if (format === "reference") return <ModuleText text={module.text} />;
  return <Experience key={pillar + ":" + module.id} module={module} format={format} />;
}

/**
 * @param {object} props
 * @param {LearningModule} props.module
 * @param {string} props.format
 */
function Experience({ module, format }) {
  const [name, icon] = FORMATS[format] || FORMATS.concept;
  const root = useRef(/** @type {HTMLDivElement|null} */ (null));
  useEffect(() => animateCard(root.current), []);
  return (
    <div className={"learning learning--" + format} data-formato={format} ref={root}>
      <div className="learning-bar">
        <span>
          <Icon name={icon} size={20} />
          <span className="learning-label">{name}</span>
        </span>
      </div>
      <div className="learning-content">
        {format === "care" ? <Care module={module} /> : <ModuleText text={module.text} />}
      </div>
    </div>
  );
}

/**
 * @param {object} props
 * @param {LearningModule} props.module
 */
function Care({ module }) {
  const groups = getCareGroups(module.text);
  return (
    <div className="grid grid-cols-[132px_minmax(0,1fr)] items-start gap-6 [@media(max-width:1100px)]:grid-cols-[1fr] [@media(max-width:1100px)]:gap-5">
      <div
        className="care-seal grid justify-items-center gap-4 px-3 py-5 [border:var(--thread)] bg-surface-2 [@media(max-width:1100px)]:flex [@media(max-width:1100px)]:p-4"
        aria-hidden="true"
      >
        <Model3D
          file="/models-3d/cross-low-poly.glb"
          label="Cruz de aviso de saúde"
          className="h-[88px] w-[88px] [@media(max-width:1100px)]:h-[56px] [@media(max-width:1100px)]:w-[56px] [@media(max-width:1100px)]:flex-none"
          hasBackground={false}
        />
        <span>Aprender com cuidado</span>
      </div>
      <div className="cuidados-grupos">
        {groups.map((part, i) => (
          <section className="care-group" key={i}>
            <h3>{/** @type {string[]} */ (module.careLabels)[i]}</h3>
            <ModuleText text={part} />
          </section>
        ))}
      </div>
    </div>
  );
}

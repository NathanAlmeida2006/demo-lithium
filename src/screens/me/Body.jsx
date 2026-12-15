import { Icon } from "../../components/ui/Icon.jsx";
import { openPaywall } from "../../demo/paywall-store.ts";

const BENEFITS = [
  {
    title: "Peso com contexto",
    text: "A média semanal ajuda você a enxergar a tendência mesmo quando o peso oscila de um dia para o outro.",
  },
  {
    title: "Medidas lado a lado",
    text: "Compare cintura, braço e outras medidas com seus primeiros registros e veja o que mudou desde o início.",
  },
  {
    title: "Cargas e recordes",
    text: "Acompanhe a carga por exercício e encontre suas melhores marcas sem procurar treino por treino.",
  },
];

export function BodyOffer() {
  return (
    <section className="body-offer" aria-labelledby="body-offer-title">
      <header>
        <h2 id="body-offer-title">Veja o que o treino está mudando.</h2>
        <p className="copy-secondary">
          No app completo, peso, medidas e desempenho ficam lado a lado para você enxergar sua
          evolução semana após semana.
        </p>
      </header>

      <ul className="body-offer-benefits" role="list">
        {BENEFITS.map(({ title, text }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p className="copy-secondary">{text}</p>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="button primary"
        data-seta="nenhuma"
        onClick={() => openPaywall("profile")}
      >
        <Icon name="cadeado" size={18} />
        Desbloquear o app completo
      </button>
    </section>
  );
}

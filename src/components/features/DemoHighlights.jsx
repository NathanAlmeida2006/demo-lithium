import { CardImage } from "../../../method/components/ui/CardImage.jsx";
import { FEATURE_CARDS, PROTOCOL_CARDS } from "../../content/marketingCards.js";

/** @param {{pillar: string}} props */
export function ProtocolHighlight({ pillar }) {
  const card = PROTOCOL_CARDS[/** @type {keyof typeof PROTOCOL_CARDS} */ (pillar)];
  if (!card) return null;

  return (
    <article className="demo-protocol-card grain" aria-labelledby="demo-protocol-title">
      <div className="demo-protocol-card__media">
        <CardImage
          src={card.src}
          sizes="(min-width: 540px) 480px, 100vw"
          className={card.treatment ?? ""}
        />
      </div>
      <span className="demo-protocol-card__quote" aria-hidden="true">
        &ldquo;
      </span>
      <p className="demo-protocol-card__speech">{card.text}</p>
      <div className="demo-protocol-card__identity">
        <h2 id="demo-protocol-title">{card.name}</h2>
        <p>{card.focus}</p>
      </div>
      <span className="demo-protocol-card__index">
        [{card.index} · {card.scope}]
      </span>
    </article>
  );
}

/** @param {{feature: keyof typeof FEATURE_CARDS}} props */
export function FeatureHighlight({ feature }) {
  const card = FEATURE_CARDS[feature];
  const titleId = "demo-feature-" + feature;
  return (
    <article className="demo-feature-card" aria-labelledby={titleId}>
      <div className="demo-feature-card__label">
        <span>{card.label}</span>
        <span aria-hidden="true">{card.index}</span>
      </div>
      <h2 id={titleId}>{card.title}</h2>
      <p>{card.text}</p>
      <div className="demo-feature-card__media">
        <CardImage
          src={card.src}
          sizes="(min-width: 720px) 654px, calc(100vw - 66px)"
          className={card.position ?? ""}
        />
      </div>
    </article>
  );
}

import { useMemo, useState } from "react";
import { ThisWeek, TwelveWeeks, PerformanceStatus } from "./Week.jsx";
import { Body, PersonalRecords } from "./Body.jsx";
import { getProgramWeeks } from "../../domain/indicators.js";
import { DotField } from "../../components/ui/DotField.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import { buildLink } from "../../components/ui/format.js";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { VibeWall } from "../../components/features/VibeWall.jsx";
import { useVibe } from "../../components/ui/useVibe.js";
import { buildExampleData } from "../../data/example-data.ts";
import { APP_URL } from "../../config/env.ts";
import { openPaywall } from "../../demo/paywall-store.ts";

/** As partes da EU, cada uma com endereço próprio (`#/eu/corpo`): a Semana abre em `#/eu`. */
const TAB_LIST = [
  ["semana", "Semana"],
  ["corpo", "Corpo"],
  ["vibe", "Vibe"],
  ["ajustes", "Ajustes"],
];

/** O 3D atrás do cartaz de cada aba, um modelo por aba. */
const TAB_MODELS = {
  semana: "/models-3d/medal-low-poly.glb",
  corpo: "/models-3d/profile-low-poly.glb",
  ajustes: "/models-3d/gear-low-poly.glb",
};

/**
 * A aba EU da demo: vitrine do que o app completo acompanha. Semana e Corpo mostram um histórico inventado, sem
 * campo nenhum; Vibe mostra uma amostra do mural; Ajustes é só de quem tem o plano pago.
 * @param {object} props
 * @param {string} [props.tab] - Parte aberta da EU (`semana`, `corpo`, `vibe` ou `ajustes`); ausente abre a Semana.
 * @returns {import("react").JSX.Element} A régua de abas e o cartaz da parte escolhida.
 */
export function MeScreen({ tab }) {
  const current = TAB_LIST.some(([id]) => id === tab) ? tab : "semana";

  return (
    <div className="today-screen">
      <nav className="tabs-pillars tabs-self" aria-label="Partes da EU">
        {TAB_LIST.map(([id, name]) => (
          <a
            key={id}
            href={buildLink("eu", id === "semana" ? "" : id)}
            aria-current={current === id ? "page" : undefined}
          >
            {name}
          </a>
        ))}
      </nav>

      {current === "semana" && <WeekTab />}
      {current === "corpo" && <BodyTab />}
      {current === "vibe" && <VibeSection />}
      {current === "ajustes" && <SettingsTab />}
    </div>
  );
}

function WeekTab() {
  const [userData] = useState(() => buildExampleData());
  const program = useMemo(() => getProgramWeeks(userData.records), [userData.records]);
  return (
    <>
      <PosterPanel
        id="eu-titulo"
        kicker="semana"
        titleLines={["Semana"]}
        isTabEntry
        model={TAB_MODELS.semana}
      />
      <Block label="a semana">
        <Offer
          title="Seu placar, semana a semana."
          text="No app completo, o que você anota vira semana verde, régua das 12 semanas e comparação com os 7 dias de antes. Você contra você mesmo."
          action="Quero meu placar"
        />
        <ThisWeek userData={userData} />
        <TwelveWeeks program={program} />
        <PerformanceStatus userData={userData} />
      </Block>
    </>
  );
}

function BodyTab() {
  const [userData] = useState(() => buildExampleData());
  return (
    <>
      <PosterPanel id="eu-titulo" kicker="corpo" titleLines={["Corpo"]} model={TAB_MODELS.corpo} />
      <Block label="o corpo">
        <Offer
          title="Veja o corpo responder."
          text="Peso por semana, medidas e foto do mês no mesmo lugar, para acompanhar a tendência sem depender de um dia só."
          action="Quero acompanhar"
        />
        <Body userData={userData} />
      </Block>
      <Block label="os recordes">
        <PersonalRecords userData={userData} />
      </Block>
    </>
  );
}

/**
 * O convite do app completo, no topo de uma aba de exemplo.
 * @param {{title: string, text: string, action: string}} props
 */
function Offer({ title, text, action }) {
  return (
    <section className="panel offer">
      <p className="overtitle">(exemplo ilustrativo)</p>
      <h2>{title}</h2>
      <p className="copy-secondary">{text}</p>
      <button
        type="button"
        className="button primary"
        data-seta="nenhuma"
        onClick={() => openPaywall("profile")}
      >
        <Icon name="cadeado" size={18} />
        {action}
      </button>
    </section>
  );
}

function SettingsTab() {
  return (
    <>
      <PosterPanel
        id="eu-titulo"
        kicker="ajustes"
        titleLines={["Ajustes"]}
        model={TAB_MODELS.ajustes}
      />
      <Block label="ajustes">
        <section className="panel offer">
          <p className="overtitle">(plano pago)</p>
          <h2>Acesso exclusivo para quem tem o plano pago.</h2>
          <p className="copy-secondary">
            Suas escolhas, a cópia dos seus dados e os controles da conta ficam no app completo.
          </p>
          <button
            type="button"
            className="button primary"
            data-seta="nenhuma"
            onClick={() => openPaywall("settings")}
          >
            <Icon name="cadeado" size={18} />
            Desbloquear o app completo
          </button>
          <a className="button secondary" href={APP_URL}>
            Já sou membro → Entrar
          </a>
        </section>
      </Block>
    </>
  );
}

/** O mural do Social Vibe, no mesmo cartaz das outras abas. */
function VibeSection() {
  const vibe = useVibe();
  return <VibeWall vibe={vibe} titleAs="h1" />;
}

/**
 * Um bloco da aba, com a rede de pontos ao fundo.
 * @param {{label: string, children: import("react").ReactNode}} props
 */
function Block({ label, children }) {
  return (
    <section className="ruler-block" aria-label={label}>
      <DotField variant="estelar" />
      <div className="ruler-grid">
        <div className="self-deck">{children}</div>
      </div>
    </section>
  );
}

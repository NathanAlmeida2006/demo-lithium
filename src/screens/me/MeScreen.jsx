import { WeekOverview } from "./Week.jsx";
import { BodyOffer } from "./Body.jsx";
import { DotField } from "../../components/ui/DotField.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import { buildLink } from "../../components/ui/format.js";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { VibeWall } from "../../components/features/VibeWall.jsx";
import { useVibe } from "../../components/ui/useVibe.js";
import { Footer } from "../../components/ui/Footer.jsx";
import { APP_URL } from "../../config/links.ts";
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
 * A aba EU mostra as anotações da visita e o mural de exemplo da landing.
 * Os controles da conta ficam no app completo.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Dados temporários da visita.
 * @param {string} [props.tab] - Parte aberta da EU (`semana`, `corpo`, `vibe` ou `ajustes`); ausente abre a Semana.
 * @returns {import("react").JSX.Element} A régua de abas e o cartaz da parte escolhida.
 */
export function MeScreen({ tab, userData }) {
  const current = TAB_LIST.some(([id]) => id === tab) ? tab : "semana";

  return (
    <div className={current === "ajustes" ? "today-screen" : "today-screen me-screen"}>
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

      {current === "semana" && (
        <>
          <PosterPanel
            id="eu-titulo"
            kicker="semana"
            titleLines={["Semana"]}
            isTabEntry
            model={TAB_MODELS.semana}
          />
          <WeekOverview userData={userData} />
        </>
      )}
      {current === "corpo" && (
        <>
          <PosterPanel
            id="eu-titulo"
            kicker="corpo"
            titleLines={["Corpo"]}
            model={TAB_MODELS.corpo}
          />
          <BodyOffer />
        </>
      )}
      {current === "vibe" && <VibeSection />}
      {current === "ajustes" ? <SettingsTab /> : <Footer />}
    </div>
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

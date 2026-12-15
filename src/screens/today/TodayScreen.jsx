import { PILLAR_MODELS } from "../../content/catalog.js";
import { getTypesDoneOnDay } from "../../domain/indicators.js";
import { getLocalDate } from "../../domain/calendar.js";
import { DEMO_WORKOUT } from "../../domain/workout.js";
import { buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { VibeWall } from "../../components/features/VibeWall.jsx";
import { useVibe } from "../../components/ui/useVibe.js";
import { Model3D } from "../../components/features/Model3D.jsx";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { Footer } from "../../components/ui/Footer.jsx";
import { openPaywall } from "../../demo/paywall-store.ts";

const DATE_LABEL = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * A Home do app pago, na demo: o cartaz com a ação principal, os atalhos do treino e da Trilha, as anotações do dia e o
 * Social Vibe. Na demo só o treino abre: sono e dieta aparecem com cadeado e abrem o Paywall. Sem lembretes nem convite
 * de instalação.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {{target: string[], label: string, pillar: string, isDraft?: boolean}} props.action - Ação principal da Home, calculada pelo `App`.
 * @returns {import("react").JSX.Element} A Home: o cartaz com a ação principal e o resumo do dia.
 */
export function TodayScreen({ userData, action }) {
  const today = getLocalDate();
  const workoutHref = buildLink(...action.target);

  return (
    <div className="today-screen today-page">
      <PosterPanel
        isTabEntry
        hasDots={false}
        kicker={DATE_LABEL.format(new Date())}
        titleLines={["Projeto", "Lithium"]}
        action={
          <a className="button primary" href={workoutHref}>
            {action.label}
            <Icon name="seta" />
          </a>
        }
      />

      <div className="today-hub">
        <div className="today-shortcuts">
          <TodayShortcut
            className="today-workout"
            icon="treino"
            word="Treino"
            status={action.isDraft ? "Em andamento" : "A um toque"}
            title={`Treino ${DEMO_WORKOUT} hoje.`}
            support="A ficha abre pronta, com a carga da última vez em cada exercício."
            label={action.label}
            href={workoutHref}
          />
          <TodayShortcut
            className="today-reading"
            icon="trilha"
            word="Trilha"
            status="Leitura"
            title="Leitura da Trilha"
            support="Consulte as sessões do seu protocolo."
            label="Abrir a Trilha"
            href={buildLink("trilha", action.pillar)}
          />
        </div>
        <GuidedExecutionCard />
        <DailyRecords records={userData.records} today={today} action={action} />
        <TodayVibe />
      </div>
      <Model3D
        file={PILLAR_MODELS.hipertrofia}
        label=""
        className="today-dumbbell today-dumbbell-range"
      />
      <Footer showTerms />
    </div>
  );
}

const GUIDED_SRCSET = ["-480 480w", "-828 828w", "-1080 1080w", " 1440w"]
  .map((entry) => "/cards/guided-execution" + entry.replace(" ", ".webp "))
  .join(", ");

/**
 * O cartão "Da teoria inútil ao passo a passo no bolso", da seção "Mais 6 meses..." da landing, com a mesma imagem e o mesmo
 * texto. O cartão inteiro é um botão (o do título, esticado por CSS) que abre o Paywall do app completo, e o pulso
 * vermelho atrás dele diz que dá para tocar.
 */
function GuidedExecutionCard() {
  return (
    <article className="today-guided" aria-labelledby="hoje-execucao-guiada">
      <div className="today-guided__media">
        <img
          src="/cards/guided-execution-828.webp"
          srcSet={GUIDED_SRCSET}
          sizes="(min-width: 1440px) 718px, (min-width: 1024px) 550px, (min-width: 720px) 662px, calc(100vw - 58px)"
          width="1080"
          height="675"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span className="today-guided__index" aria-hidden="true">
          01
        </span>
        <span className="today-guided__badge">Execução guiada</span>
      </div>
      <h3 id="hoje-execucao-guiada">
        <button type="button" onClick={() => openPaywall("settings")}>
          Da teoria inútil ao passo a passo no bolso
        </button>
      </h3>
      <p>
        Chega de PDF perdido no celular: abra o app e execute 3 fases claras (Aprender, Construir e
        Consolidar), com propósito em cada série.
      </p>
    </article>
  );
}

/** @param {{className: string, icon: string, word: string, status: string, title: string, support: string, label: string, href: string}} props */
function TodayShortcut({ className, icon, word, status, title, support, label, href }) {
  return (
    <a className={`today-next ${className}`} href={href}>
      <span className="today-next__label">
        <span>{status}</span>
        <Icon name={icon} />
      </span>
      <h2>{title}</h2>
      <p className="today-next__support">{support}</p>
      <span className="today-next__word" aria-hidden="true">
        {word}
      </span>
      <span className="today-next__link">
        {label}
        <Icon name="seta" />
      </span>
    </a>
  );
}

/** @type {Array<{type: import("../../domain/records.js").RecordType, label: string, icon: string, lockedFeature?: import("../../data/features.ts").PaywallFeature}>} */
const DAY_RECORDS = [
  { type: "treino", label: "Treino", icon: "treino" },
  { type: "sono", label: "Sono", icon: "sono", lockedFeature: "sleep" },
  { type: "dieta", label: "Dieta", icon: "dieta", lockedFeature: "diet" },
];

/**
 * @param {object} props
 * @param {import("../../domain/records.js").UserRecord[]} props.records - Registros do leitor.
 * @param {string} props.today - Dia local.
 * @param {{target: string[], isDraft?: boolean}} props.action - Inclui o id do treino em andamento.
 */
function DailyRecords({ records, today, action }) {
  const loggedTypes = getTypesDoneOnDay(records, today);
  const shortcuts = DAY_RECORDS.map(({ type, label, icon, lockedFeature }) => {
    const inProgress = type === "treino" && action.isDraft;
    const isDone = !lockedFeature && !inProgress && loggedTypes.has(type);
    return {
      type,
      label,
      icon,
      lockedFeature,
      state: inProgress ? "active" : isDone ? "done" : undefined,
      status: lockedFeature
        ? "Bloqueado"
        : inProgress
          ? "Em andamento"
          : isDone
            ? "Anotado hoje"
            : null,
      href: inProgress ? buildLink(...action.target) : buildLink("anotar", type),
    };
  });
  const done = shortcuts.filter(({ state }) => state === "done").length;

  return (
    <section className="also-today" aria-labelledby="hoje-anotacoes">
      <div className="today-section-heading">
        <h2 id="hoje-anotacoes">Anotações do dia</h2>
        {done > 0 && (
          <span className="today-records__summary">
            <Icon name="check" size={14} />
            {done === 1 ? "1 tipo anotado" : `${done} tipos anotados`}
          </span>
        )}
      </div>
      <ul className="today-records" role="list">
        {shortcuts.map(({ type, label, icon, lockedFeature, state, status, href }) => {
          const content = (
            <>
              <span className="today-record__icon">
                <Icon name={icon} size={22} />
              </span>
              <strong>{label}</strong>
              {status && <span className="today-record__status">{status}</span>}
              <Icon
                name={lockedFeature ? "cadeado" : state === "done" ? "check" : "seta"}
                size={17}
              />
            </>
          );
          return (
            <li key={type}>
              {lockedFeature ? (
                <button
                  type="button"
                  className="today-record is-locked"
                  onClick={() => openPaywall(lockedFeature)}
                >
                  {content}
                </button>
              ) : (
                <a className="today-record" data-state={state} href={href}>
                  {content}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** O mural compacto abre o vídeo e dá acesso à aba Vibe completa. */
function TodayVibe() {
  const vibe = useVibe();
  return (
    <div className="today-feed">
      <div className="today-section-heading">
        <h2>Social Vibe</h2>
      </div>
      <VibeWall vibe={vibe} isCompact />
      <div className="today-section-action">
        <a className="today-feed__link" href="#/eu/vibe">
          Ver mural
          <Icon name="seta" size={16} />
        </a>
      </div>
    </div>
  );
}

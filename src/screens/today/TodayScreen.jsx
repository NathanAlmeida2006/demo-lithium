import { PILLAR_MODELS } from "../../content/catalog.js";
import { getTypesDoneOnDay } from "../../domain/indicators.js";
import { getLocalDate } from "../../domain/calendar.js";
import { buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { usePulse } from "../../sensory/usePulse.js";
import { DotField } from "../../components/ui/DotField.jsx";
import { VibeWall } from "../../components/features/VibeWall.jsx";
import { useVibe } from "../../components/ui/useVibe.js";
import { Model3D } from "../../components/features/Model3D.jsx";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { Footer } from "../../components/ui/Footer.jsx";
import { openPaywall } from "../../demo/paywall-store.ts";

/**
 * A Home responde a uma pergunta só: e agora? Uma ação principal, escolhida
 * pela regra de `domain/today.js`, com o gesto no terço de baixo da tela, onde
 * o polegar chega. Abaixo dela, "Também hoje": os três gestos do dia.
 *
 * Na demo só o treino abre: sono e dieta aparecem com cadeado. Sem lembretes nem convite de instalação.
 *
 * `action` chega pronta do `App` (MOV-S15): ele calcula uma vez e usa o
 * mesmo `action.pillar` para acentuar o shell inteiro, não só o botão.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {{target: string[], label: string, pillar: string, isDraft?: boolean}} props.action - Ação principal da Home, calculada pelo `App`.
 * @param {string} props.theme - Pilar que dá o tema e o modelo 3D da Home.
 * @returns {import("react").JSX.Element} A Home: o cartaz com a ação principal e os três gestos do dia.
 */
export function TodayScreen({ userData, action, theme }) {
  const todayLabel = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <div
      className="today-screen today-screen--start"
      data-treino-em-andamento={action.isDraft || undefined}
    >
      <PosterPanel
        isTabEntry
        kicker={todayLabel}
        titleLines={["Projeto", "Lithium"]}
        action={
          <a className="button primary" href={buildLink(...action.target)}>
            {action.label}
            <Icon name="seta" />
          </a>
        }
      />

      <AlsoToday userData={userData} action={action}>
        <TodayVibe />
      </AlsoToday>

      <Model3D
        file={
          /** @type {Record<string, string>} */ (PILLAR_MODELS)[theme] || PILLAR_MODELS.hipertrofia
        }
        label="Modelo 3D flutuando em gravidade zero"
        className="today-dumbbell today-dumbbell-range"
      />

      <Footer />
    </div>
  );
}

/** O Social Vibe na Hoje: o mural compacto, e o caminho para o inteiro na EU. Sem rede e sem cópia guardada, nada. */
function TodayVibe() {
  const vibe = useVibe();
  return (
    <VibeWall
      vibe={vibe}
      isCompact
      moreLink={
        <a className="button primary vibe-wall__more" href="#/eu/vibe">
          Ver o mural inteiro
          <Icon name="seta" />
        </a>
      }
    />
  );
}

/**
 * Uma carta do dia: o quadrado com a palavra gigante ao fundo, vazada como o
 * PROJETO do cartaz e cheia como o LITHIUM quando o gesto já foi feito hoje.
 * Travada, a carta vira um botão com cadeado que abre o Paywall.
 */
/** @param {{href: string, icon: string, status: string, title: string, text: string, word: string, isDone: boolean, lockedFeature?: import("../../data/features.ts").PaywallFeature}} props */
function DayCard({ href, icon, status, title, text, word, isDone, lockedFeature }) {
  const content = (
    <>
      <span className="card-day-top">
        <span className="card-day-state">
          {isDone && <Icon name="check" size={16} />}
          {lockedFeature && <Icon name="cadeado" size={16} />}
          {status}
        </span>
        <Icon name={icon} />
      </span>
      <strong className="card-day-heading">{title}</strong>
      <span className="card-day-copy">{text}</span>
      <span className="card-day-word" aria-hidden="true">
        {word}
      </span>
      <span className="card-day-arrow" aria-hidden="true">
        <Icon name={lockedFeature ? "cadeado" : "seta"} />
      </span>
    </>
  );
  if (lockedFeature)
    return (
      <button
        type="button"
        className="card-day is-locked"
        data-tipo={icon}
        onClick={() => openPaywall(lockedFeature)}
      >
        {content}
      </button>
    );
  return (
    <a className="card-day" href={href} data-tipo={icon} data-feito={isDone || undefined}>
      {content}
    </a>
  );
}

/**
 * Os três gestos do dia, sobre o campo de pontos. A carta diz se o gesto já foi
 * feito hoje; o que ainda não foi continua a um toque, sem cobrança.
 */
/** @type {{type: import("../../domain/records.js").RecordType, word: string, title: string, text: string, lockedFeature?: import("../../data/features.ts").PaywallFeature}[]} */
const DAY_GESTURES = [
  {
    type: "sono",
    word: "Sono",
    title: "Como foi a noite",
    text: "Um toque, a noite anotada.",
    lockedFeature: "sleep",
  },
  {
    type: "treino",
    word: "Treino",
    title: "Treino do dia",
    text: "A ficha já vem com a carga.",
  },
  {
    type: "dieta",
    word: "Dieta",
    title: "No prato hoje",
    text: "Toque no que comeu.",
    lockedFeature: "diet",
  },
];

/** @param {{userData: import("../../domain/records.js").UserData, children: import("react").ReactNode, action: ReturnType<typeof import("../../domain/today.js").getTodayAction>}} props */
function AlsoToday({ userData, children, action }) {
  const loggedTypes = getTypesDoneOnDay(userData.records, getLocalDate());
  const pulseRef = usePulse(".card-day-arrow");
  return (
    <section className="ruler-block also-today" aria-label="Também hoje">
      <DotField variant="estelar" />
      <div className="ruler-grid">
        <ol
          ref={/** @type {import("react").RefObject<HTMLOListElement|null>} */ (pulseRef)}
          className="list-none m-[0] p-[0] grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-4 lg:col-span-full"
        >
          {DAY_GESTURES.map(({ type, word, title, text, lockedFeature }) => (
            <li key={type}>
              <DayCard
                href={type === "treino" ? buildLink(...action.target) : buildLink("anotar", type)}
                icon={type}
                status={
                  lockedFeature
                    ? "Bloqueado"
                    : type === "treino" && action.isDraft
                      ? "Em andamento"
                      : loggedTypes.has(type)
                        ? "Concluído"
                        : "A um toque"
                }
                lockedFeature={lockedFeature}
                title={title}
                text={text}
                word={word}
                isDone={loggedTypes.has(type) && !action.isDraft}
              />
            </li>
          ))}
        </ol>
      </div>
      {children}
    </section>
  );
}

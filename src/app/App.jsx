import { ConsentBanner } from "../demo/ConsentBanner.tsx";
import { useEffect, useMemo, useRef } from "react";
import { CATALOG } from "../content/catalog.js";
import { useUserData } from "../data/infra/repository.ts";
import { getTodayAction } from "../domain/today.js";
import { PaywallModal } from "../demo/PaywallModal.tsx";
import { LockedPanel } from "../demo/LockedPanel.tsx";
import { OPEN_SESSION_COUNT, getSessionFeature } from "../data/features.ts";
import { openPaywall } from "../demo/paywall-store.ts";
import { isEmbedded } from "../lib/embed.ts";
import { trackDemoView } from "../lib/tracking.ts";
import { buildLink, padTwoDigits, splitInTwoLines } from "../components/ui/format.js";
import { animateScreen, pulse } from "../sensory/reveal.js";
import { startLenis, scrollToTop } from "../sensory/scroll.js";
import { WorkoutLogScreen } from "../screens/records/WorkoutLogScreen.jsx";
import { TodayScreen } from "../screens/today/TodayScreen.jsx";
import { SessionScreen } from "../screens/session/SessionScreen.jsx";
import { isPoster } from "../screens/posters/index.js";
import { TrackScreen } from "../screens/track/TrackScreen.jsx";
import { TopBar, SideNavigation } from "./Shell.jsx";
import { ScreenError } from "./ScreenError.jsx";
import { ErrorPanel } from "../components/ui/ErrorPanel.jsx";
import { ROUTES, getRecordDestination, useRoute } from "./routes.js";
import { DEFAULT_PILLAR, usePillarTheme } from "./usePillarTheme.js";
import { preloadModule, useLazyModule } from "../components/ui/useLazyModule.js";
import { RECORD_TYPES } from "../domain/records.js";
import { useTodayClock } from "./useTodayClock.js";

/** @type {Record<string, string>} */
const PILLAR_BY_RECORD = { treino: "hipertrofia", dieta: "dieta", sono: "sono", peso: "dieta" };

/**
 * A entrada da tela, para a animação: ela roda quando a tela muda, mesmo voltando a
 * uma já vista. A entrada é a tela, e não o endereço:
 * trocar de protocolo no mapa, ou de treino no Anotar, não é tela nova; abrir uma
 * sessão a partir do mapa é.
 */
/** @param {string[]} route */
const getEntryKey = ([screenId, segment, sessionId]) =>
  screenId === "anotar" ? "anotar/" + segment : screenId + (sessionId ? "/interna" : "");

/**
 * A composição do app: casca, tela da rota, aviso e diálogo. Regra de negócio
 * não mora aqui (ver `domain/`), nem acesso a dados (ver `data/`): este
 * arquivo só decide o que aparece e liga o movimento de cada troca de tela.
 * @returns {import("react").JSX.Element} A árvore inteira do app: casca, tela da rota, aviso e diálogo.
 */
export function App() {
  const { userData } = useUserData();
  const { route, returnTo: returnRoute } = useRoute();
  const [screenId, segment, sessionId] = route;
  const pillar = Object.hasOwn(CATALOG, segment || "") ? segment : DEFAULT_PILLAR;
  // Modo foco: os registros e a sessão da Trilha ocupam o aparelho inteiro, sem a barra de navegação por baixo e sem a
  // de cima (marca e Social Vibe): a primeira linha da tela é o voltar e o progresso.
  // Todo registro (treino, refeições, noite e peso) abre assim.
  const isFocusMode = screenId === "anotar" || (screenId === "trilha" && Boolean(sessionId));
  const isInvalid =
    (segment && !Object.hasOwn(CATALOG, segment) && ROUTES[screenId]?.pillar) ||
    !Object.hasOwn(ROUTES, screenId) ||
    (screenId === "anotar" &&
      !RECORD_TYPES.includes(/** @type {import("../domain/records.js").RecordType} */ (segment)));
  // A tela da rota que vem sob demanda (`carregar` em `ROUTES`); uma rota inválida nunca baixa nada, e o treino fica no pacote principal.
  const lazyName = screenId === "anotar" ? (segment === "treino" ? null : "anotar") : screenId;
  const lazyRoute = !isInvalid && lazyName && ROUTES[lazyName]?.carregar ? lazyName : null;
  const routeKey = route.join("/");
  const now = useTodayClock(screenId === "hoje");
  const hasUserData = Boolean(userData);
  const todayAction = useMemo(
    () => (screenId === "hoje" && userData ? getTodayAction(userData, now) : null),
    [screenId, userData, now],
  );
  // Registrar também é de um protocolo: o treino é da hipertrofia, a refeição e o peso da dieta, a noite do sono.
  const recordPillar = screenId === "anotar" ? PILLAR_BY_RECORD[segment] : null;
  const activePillar = usePillarTheme(
    !isInvalid && (recordPillar || (ROUTES[screenId]?.pillar ? pillar : null)),
  );
  const themePillar = !isInvalid && (recordPillar || (ROUTES[screenId]?.pillar ? pillar : null));

  useEffect(trackDemoView, []);
  useEffect(() => startLenis(), []);
  // O toque no botão responde com um degrau, em qualquer tela (o `pulse` da landing).
  useEffect(() => {
    /** @param {PointerEvent} event */
    const handlePointerDown = (event) =>
      pulse(
        /** @type {Element} */ (event.target).closest?.(
          ".button:not(:disabled), .learning button:not(:disabled)",
        ),
      );
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);
  // A última tela revelada (`getEntryKey`).
  const lastEntryRef = useRef(/** @type {string|null} */ (null));
  // Sob demanda: `Screen` sai no render em que chega; `screenError` é o import que não chegou nesta rota (`useLazyModule`).
  const {
    module: Screen,
    error: screenError,
    retry: retryScreen,
  } = useLazyModule(
    lazyRoute && "tela:" + lazyRoute,
    /** @type {() => Promise<unknown>} */ ((lazyRoute && ROUTES[lazyRoute].carregar) || null),
    routeKey,
  );
  const isReady = !lazyRoute || Screen !== null || screenError !== null;
  // Pré-carga no ocioso, depois da primeira tela pintada: as telas sob demanda, em silêncio.
  useEffect(() => {
    // Embutida, o piloto só passa pelo treino e pela Hoje: as outras telas não precisam descer.
    if (!hasUserData || isEmbedded) return;
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(preloadScreens);
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(preloadScreens, 2000);
    return () => clearTimeout(timer);
  }, [hasUserData]);
  useEffect(() => {
    if (!hasUserData || !isReady) return;
    document.title = getScreenTitle(route, pillar);
    scrollToTop();
    // Embutida, a demo é só uma animação: o foco do visitante fica na landing.
    if (!isEmbedded)
      document.querySelector("main")?.querySelector("h1")?.focus({ preventScroll: true });
    // A tela se revela a cada entrada, inclusive ao voltar a uma aba já vista.
    const entryKey = getEntryKey(route);
    const isFirstEntry = entryKey !== lastEntryRef.current;
    lastEntryRef.current = entryKey;
    if (isFirstEntry) animateScreen(document.getElementById("conteudo"), { delay: 0 });
  }, [route, hasUserData, pillar, screenId, sessionId, isReady]);

  // Nenhum registro é diálogo: os quatro abrem em tela com rota, que sobrevive ao voltar do aparelho.
  /**
   * @param {string} type
   * @param {string} [id]
   */
  const openRecord = (type, id) => {
    if (type === "dieta" || type === "sono") {
      openPaywall(type === "dieta" ? "diet" : "sleep");
      return;
    }
    window.location.hash = buildLink("anotar", type, id);
  };
  const editRecord = (/** @type {{type: string, id: string}} */ record) =>
    openRecord(record.type, record.id);
  const skipToContent = (/** @type {import("react").MouseEvent} */ event) => {
    event.preventDefault();
    document.getElementById("conteudo")?.focus();
  };
  function renderRouteContent() {
    if (!userData) return null;
    if (isInvalid) return <InvalidPath />;
    if (screenError !== null) return <ScreenLoadFailure error={screenError} />;
    if (screenId === "anotar" && segment === "treino")
      return (
        <WorkoutLogScreen
          key={sessionId}
          userData={userData}
          {...getRecordDestination(sessionId)}
        />
      );
    if (screenId === "hoje")
      return (
        <TodayScreen
          userData={userData}
          action={/** @type {NonNullable<typeof todayAction>} */ (todayAction)}
        />
      );
    if (screenId === "trilha") {
      const position = CATALOG[pillar].sessions.findIndex((item) => item.id === sessionId);
      if (position >= OPEN_SESSION_COUNT)
        return <LockedSession pillar={pillar} session={CATALOG[pillar].sessions[position]} />;
      return sessionId ? (
        isPoster(pillar, sessionId) ? (
          <SessionScreen
            key={pillar + sessionId}
            userData={userData}
            pillar={pillar}
            id={sessionId}
          />
        ) : (
          <ErrorPanel
            kicker="erro · trilha"
            titleLines={["Sessão", "não", "encontrada."]}
            action={
              <a className="button primary" data-seta="back" href={buildLink("trilha", pillar)}>
                Voltar ao mapa
              </a>
            }
          />
        )
      ) : (
        <TrackScreen userData={userData} pillar={pillar} />
      );
    }
    // Sem o módulo baixado, nada aparece: o efeito de `useLazyModule` o baixa. O registro (anotar) é a entrada que muda com o dia.
    if (!Screen || !lazyRoute) return null;
    const Loaded = /** @type {import("react").ComponentType<object>} */ (Screen);
    const context = {
      userData,
      segment,
      sessionId,
      pillar,
      returnRoute,
      onOpenRecord: openRecord,
      onEdit: editRecord,
    };
    return (
      <Loaded
        key={screenId === "anotar" ? routeKey : undefined}
        {...ROUTES[lazyRoute].props?.(context)}
      />
    );
  }

  return (
    <div className="app-shell" data-pilar={themePillar} data-foco={isFocusMode || undefined}>
      <a
        className="pular fixed top-3 left-[-9999px] z-[100] bg-accent-interface text-on-accent py-3 px-5 focus:left-3"
        href="#conteudo"
        onClick={skipToContent}
      >
        Pular para o conteúdo
      </a>
      {!isEmbedded && <ConsentBanner />}
      {!isFocusMode && <SideNavigation screen={screenId} pillar={activePillar ?? "hipertrofia"} />}
      <div className="app-body">
        {!isFocusMode && <TopBar />}
        <main id="conteudo" tabIndex={-1} data-route={route.join("/")}>
          {/* Uma tela que quebra vira aviso, e a navegação continua de pé; trocar de rota tenta de novo. */}
          <ScreenError route={route.join("/")} onRetry={retryScreen}>
            {renderRouteContent()}
          </ScreenError>
        </main>
      </div>
      <PaywallModal />
    </div>
  );
}

/**
 * A sessão travada, aberta por endereço: só o nome dela, que o mapa já mostra.
 * @param {{pillar: string, session: import("../domain/progress.js").Session}} props
 */
function LockedSession({ pillar, session }) {
  return (
    <LockedPanel
      kicker={CATALOG[pillar].name + " · sessão " + padTwoDigits(session.number)}
      titleLines={splitInTwoLines(session.name)}
      text="Essa sessão faz parte do app completo."
      feature={getSessionFeature(pillar, session.number)}
      backHref={buildLink("trilha", pillar)}
      backLabel="Voltar à trilha"
    />
  );
}

/** @type {Record<string, string>} */
const RECORD_NAMES = { treino: "treino", sono: "noite", dieta: "refeições", peso: "peso" };

/**
 * O nome da sessão só vale na trilha; no Kit, o recurso aberto não é sessão.
 * @param {string[]} route
 * @param {string} pillar
 */
function getScreenTitle([screenId, segment, sessionId], pillar) {
  if (screenId === "anotar")
    return "Anotar " + (RECORD_NAMES[segment] || "registro") + " · Lithium Demo";
  const name =
    screenId === "trilha" && sessionId
      ? CATALOG[pillar]?.sessions.find((session) => session.id === sessionId)?.name || "Trilha"
      : ROUTES[screenId]?.name || "Lithium";
  return name + " · Lithium Demo";
}

/** Pré-carga das telas sob demanda da tabela. Falha em silêncio: a navegação tenta de novo. */
function preloadScreens() {
  for (const [name, route] of Object.entries(ROUTES))
    if (route.carregar) preloadModule("tela:" + name, route.carregar);
}

/**
 * O import que não chegou, lançado no render: o ScreenError mostra o painel que já existe.
 * @param {object} props
 * @param {unknown} props.error - O erro do import que falhou.
 * @returns {import("react").JSX.Element} Nunca devolve: relança o erro para a rede da tela.
 */
function ScreenLoadFailure({ error }) {
  throw error;
}

function InvalidPath() {
  return (
    <ErrorPanel
      kicker="erro · 404"
      titleLines={["Caminho", "não", "encontrado."]}
      action={
        <a href="#/hoje" className="button primary" data-seta="back">
          Voltar para hoje
        </a>
      }
    />
  );
}

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CATALOG, PILLAR_MODELS } from "../../content/catalog.js";
import { completeReadSession } from "../../data/infra/repository.ts";
import { getSessionKey, getSessionStates, getSessionProgress } from "../../domain/progress.js";
import { padTwoDigits, splitInTwoLines, buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Model3D } from "../../components/features/Model3D.jsx";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { useOperation } from "../../components/ui/useOperation.js";
import { useLazyModule } from "../../components/ui/useLazyModule.js";
import { celebrate } from "../../sensory/reveal.js";
import { isMotionReduced } from "../../sensory/tokens.js";
import { PosterMeasurement, PosterSheets } from "./PosterSheets.jsx";
import { usePosterSheets } from "./usePosterSheets.js";
import { useReaderGestures } from "./useReaderGestures.js";
import { Celebration } from "./common.jsx";
import { POSTERS, POSTER_LOADERS } from "../posters/index.js";

/**
 * @typedef {{buildPages: (goTo: (index: number) => void, pillar: string) => import("react").JSX.Element[]}} PosterModule
 * @typedef {import("../../domain/progress.js").Session} Session
 */

/**
 * A sessão de um protocolo: a capa, as páginas do cartaz e o fim, que grava a leitura e fecha a sessão.
 * @param {{pillar: string, id: string, userData: import("../../domain/records.js").UserData}} props
 * @returns {import("react").JSX.Element}
 */
export function SessionScreen({ pillar, id, userData }) {
  const track = CATALOG[pillar];
  const session = track.sessions.find((item) => item.id === id);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    if (!isDone) return;
    const section = document.querySelector(".celebration");
    section?.querySelector("h1")?.focus();
    celebrate(section);
  }, [isDone]);

  if (!session) throw new Error("Sessão não encontrada.");

  const states = getSessionStates(track.sessions, userData.progress, pillar);
  const index = track.sessions.indexOf(session);

  // A sessão fechada nunca chega aqui: a rota mostra a oferta antes (`LockedSession`).
  if (isDone)
    return (
      <Celebration
        pillar={pillar}
        track={track}
        session={session}
        states={states}
        next={track.sessions[index + 1]}
      />
    );

  return (
    <SessionReader
      pillar={pillar}
      track={track}
      read={getSessionProgress(session, userData.progress[getSessionKey(pillar, id)])}
      session={session}
      onFinish={() => setIsDone(true)}
    />
  );
}

/**
 * @param {{pillar: string, track: import("../../domain/progress.js").Track, read: {total: number, feitas: number}, session: Session, onFinish: () => void}} props
 */
function SessionReader({ pillar, track, read, session, onFinish }) {
  const [current, setCurrent] = useState(0);
  const { isBusy, error, run } = useOperation();
  const [name, layouts] = POSTERS[getSessionKey(pillar, session.id)];
  const { module: modules, error: chunkError } = useLazyModule(
    "cartaz:" + pillar,
    /** @type {Record<string, () => Promise<unknown>>} */ (POSTER_LOADERS)[pillar],
  );
  const poster = /** @type {Record<string, PosterModule>|null} */ (modules)?.[name];

  const goToPage = useCallback(
    (
      /** @type {number} */ index,
      shouldFocus = true,
      /** @type {ScrollBehavior} */ behavior = isMotionReduced() ? "instant" : "smooth",
    ) => {
      const node = document.getElementById("reader-pages");
      const target = node?.querySelectorAll(":scope > .session-card")[index];
      if (!node || !(target instanceof HTMLElement)) return;
      setCurrent(index);
      node.scrollTo({
        top: target.offsetTop,
        behavior,
      });
      if (shouldFocus || index === 0) target.focus({ preventScroll: true });
    },
    [],
  );

  // Os atalhos do treino continuam apontando para o exercício, mesmo quando a paginação muda.
  const goToOrigin = useCallback(
    (/** @type {number} */ origin) => {
      const target = document.querySelector(`.session-page > [data-origin="${origin}"]`);
      if (target instanceof HTMLElement) goToPage(Number(target.dataset.pagina));
    },
    [goToPage],
  );

  const pages = useMemo(() => poster?.buildPages(goToOrigin, pillar), [poster, goToOrigin, pillar]);
  const { drafts, sheets } = usePosterSheets(pages, layouts);
  const parts = sheets?.length ?? layouts.length;

  useReaderGestures((direction) => goToPage(current + direction, false));

  const lastLayout = useRef(sheets);
  const restorePosition = useEffectEvent(
    (
      /** @type {NonNullable<typeof sheets>} */ previous,
      /** @type {NonNullable<typeof sheets>} */ next,
    ) => {
      if (!current) return;
      const oldPage = previous[current - 1];
      const index = oldPage
        ? next.reduce(
            (nearest, { origin, start }, position) =>
              origin === oldPage.origin && start <= oldPage.start ? position + 1 : nearest,
            1,
          )
        : next.length + 1;
      goToPage(index, false, "instant");
    },
  );
  useLayoutEffect(() => {
    const previous = lastLayout.current;
    lastLayout.current = sheets;
    if (previous && sheets) restorePosition(previous, sheets);
  }, [sheets]);

  /** @param {import("react").UIEvent<HTMLElement>} event */
  const updateCurrent = ({ currentTarget }) => {
    const index = Math.round(currentTarget.scrollTop / currentTarget.clientHeight);
    setCurrent(index);
  };

  if (chunkError) throw chunkError;

  const finish = () =>
    run(async () => {
      await completeReadSession(pillar, session.id);
      onFinish();
    });
  const trackLink = buildLink("trilha", pillar);

  return (
    <div className="today-screen session-screen">
      <header className="note-envelope session-range">
        <div className="note-navigation">
          <a className="back-app" href={trackLink}>
            ← Voltar à trilha
          </a>
          <span className="record-small">
            {current ? session.name : read.feitas + " / " + read.total + " leituras"}
          </span>
        </div>
      </header>

      <article
        className="session-page"
        data-sessao={session.id}
        id="reader-pages"
        onScrollEnd={updateCurrent}
        data-lenis-prevent=""
        tabIndex={0}
        aria-labelledby="reader-title"
      >
        <SessionCover
          pillar={pillar}
          track={track}
          session={session}
          total={read.total}
          isReady={Boolean(sheets)}
          start={() => goToPage(1)}
        />

        {sheets && (
          <>
            <PosterSheets sheets={sheets} />
            <section
              className="session-card cz-page"
              data-theme="sigilo"
              data-layout="article"
              aria-labelledby="reader-end-title"
              tabIndex={-1}
            >
              <div className="cz session-end">
                <div className="cz-in">
                  <div className="reader-end-mark">
                    <Icon name="check" size={28} />
                  </div>
                  <h2 id="reader-end-title">Fim da sessão</h2>
                  <p className="reader-end-copy">
                    Confirme a leitura para registrar seu progresso.
                  </p>
                  <div className="reader-end-actions">
                    {error && (
                      <p role="alert" className="error">
                        {error}
                      </p>
                    )}
                    <button
                      type="button"
                      className="button primary reader-action"
                      disabled={isBusy}
                      onClick={finish}
                    >
                      {isBusy ? "Salvando…" : "Concluir sessão"} <Icon name="check" size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
        <PosterMeasurement drafts={drafts} />
      </article>

      <ReaderControls
        parts={parts}
        current={current}
        isReady={Boolean(sheets)}
        goToPage={goToPage}
      />
    </div>
  );
}

/** O índice e os botões usam as mesmas posições da rolagem, inclusive na capa e no fecho. */
/** @param {{parts: number, current: number, isReady: boolean, goToPage: (index: number, shouldFocus?: boolean) => void}} props */
function ReaderControls({ parts, current, isReady, goToPage }) {
  const pages = Array.from({ length: parts }, (_, index) => `Página ${index + 1} de ${parts}`);
  const labels = ["Capa", ...pages, "Fim da sessão"];
  return (
    <nav className="reader-footer" aria-label="Navegação da leitura" hidden={current === 0}>
      <p role="status" className="sr-only">
        {labels[current]}
      </p>
      <div className="ruler-session" aria-hidden="true">
        {pages.map((label, index) => (
          <span
            key={label}
            data-reached={index < current || undefined}
            data-current={index + 1 === current || undefined}
          />
        ))}
      </div>
      <div className="reader-bar reader-controls">
        <button
          type="button"
          className="reader-turn reader-previous"
          aria-disabled={current === 0}
          aria-label="Página anterior"
          aria-controls="reader-pages"
          onClick={() => goToPage(current - 1, false)}
        >
          <Icon name="seta" size={20} />
          <span>Anterior</span>
        </button>
        <select
          aria-label="Ir para a página"
          aria-controls="reader-pages"
          value={current}
          disabled={!isReady}
          onChange={(event) => goToPage(Number(event.target.value), false)}
        >
          {labels.map((label, index) => (
            <option key={label} value={index}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="reader-turn"
          aria-disabled={!isReady || current > parts}
          aria-label="Próxima página"
          aria-controls="reader-pages"
          onClick={() => goToPage(current + 1, false)}
        >
          <span>Próxima</span>
          <Icon name="seta" size={20} />
        </button>
      </div>
    </nav>
  );
}

/** @param {{pillar: string, track: import("../../domain/progress.js").Track, session: Session, total: number, isReady: boolean, start: () => void}} props */
function SessionCover({ pillar, track, session, total, isReady, start }) {
  const model = /** @type {Record<string, string>} */ (PILLAR_MODELS)[pillar];
  return (
    <section
      className="session-card session-cover"
      aria-labelledby="reader-title"
      tabIndex={-1}
      style={
        /** @type {import("react").CSSProperties} */ ({
          "--letters": Math.max(...session.name.split(" ").map((word) => word.length)),
        })
      }
    >
      <PosterPanel
        id="reader-title"
        kicker={track.name + " · sessão " + padTwoDigits(session.number)}
        titleLines={splitInTwoLines(session.name)}
        action={
          <button type="button" className="button primary" onClick={start} disabled={!isReady}>
            {isReady ? "Começar a leitura" : "Preparando leitura…"}
            <Icon name="descer" />
          </button>
        }
        rawFigures={[
          [total, "leituras"],
          [track.sessions.length, "sessões"],
        ]}
      >
        <Model3D file={model} label="" className="session-dumbbell" hasBackground={false} />
      </PosterPanel>
    </section>
  );
}

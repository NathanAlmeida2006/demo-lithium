import { memo, useEffect, useMemo, useRef, useState } from "react";
import { CATALOG, PILLAR_MODELS } from "../../content/catalog.js";
import { completeReadSession } from "../../data/infra/repository.ts";
import { LockedButton } from "../../demo/LockedButton.tsx";
import { getSessionKey, getSessionStates, getSessionProgress } from "../../domain/progress.js";
import { padTwoDigits, splitInTwoLines, buildLink } from "../../components/ui/format.js";
import { DotField } from "../../components/ui/DotField.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import { Model3D } from "../../components/features/Model3D.jsx";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { useOperation } from "../../components/ui/useOperation.js";
import { useLazyModule } from "../../components/ui/useLazyModule.js";
import { lightUpOnArrival, celebrate } from "../../sensory/reveal.js";
import { isMotionReduced } from "../../sensory/tokens.js";
import { getSessionConsultations } from "../../content/experiences.js";
import { Celebration, SessionRuler } from "./common.jsx";
import { POSTERS, POSTER_LOADERS } from "../posters/index.js";

/**
 * O módulo de um cartaz, como a sessão o usa: as páginas (`buildPages`) e o fundo de cada uma (`BACKGROUNDS`).
 * @typedef {{buildPages: (goTo: (index: number) => void, pillar: string) => import("react").JSX.Element[], BACKGROUNDS: Record<number, "malha"|"capa"|"estelar"|undefined>}} PosterModule
 */

/**
 * Leva o carrossel à página `index` (a capa é a 0). Fora do componente, lendo o carrossel só no clique: a mesma função a cada
 * render, e as páginas que a recebem (`buildPages(goToPage, pillar)`) não precisam ser refeitas.
 */
/** @param {number} index */
const goToPage = (index) => {
  const node = /** @type {Element} */ (document.querySelector(".session-page"));
  node.scrollTo({
    top: index * node.clientHeight,
    behavior: isMotionReduced() ? "instant" : "smooth",
  });
};

/**
 * A sessão de um protocolo: a capa, as páginas do cartaz e o fim, que grava a leitura e fecha a sessão.
 * @param {object} props
 * @param {string} props.pillar - Protocolo da sessão (`hipertrofia`, `dieta` ou `sono`).
 * @param {string} props.id - Id da sessão na trilha.
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @returns {import("react").JSX.Element} A sessão ou a sessão concluída.
 */
export function SessionScreen({ pillar, id, userData }) {
  const track = /** @type {import("../../domain/progress.js").Catalog} */ (CATALOG)[pillar];
  // Cast: o id vem da rota; sem sessão com esse id, `session` é undefined e a tela quebra (não tratado aqui).
  const session = /** @type {import("../../domain/progress.js").Session} */ (
    track.sessions.find((item) => item.id === id)
  );
  const key = getSessionKey(pillar, id);
  const [isDone, setIsDone] = useState(false);
  const [current, setCurrent] = useState(0);
  const carousel = useRef(/** @type {HTMLElement|null} */ (null));
  const { isBusy, error, run } = useOperation();
  // A capa e a régua não dependem das páginas e saem na hora; as páginas e o fecho chegam com o chunk do protocolo.
  const [name, parts] = POSTERS[key];
  // Já baixado, o cartaz do protocolo sai na hora: a sessão seguinte do mesmo protocolo abre com as páginas no primeiro quadro.
  const { module: modules, error: chunkError } = useLazyModule(
    "cartaz:" + pillar,
    /** @type {Record<string, () => Promise<unknown>>} */ (POSTER_LOADERS)[pillar],
  );
  const poster = /** @type {Record<string, PosterModule>|null|undefined} */ (modules)?.[name];

  // As manchetes chegam com as páginas.
  useEffect(() => (poster ? lightUpOnArrival(carousel.current) : undefined), [poster]);

  useEffect(() => {
    if (!isDone) return;
    const section = document.querySelector(".celebration");
    section?.querySelector("h1")?.focus();
    celebrate(section);
  }, [isDone]);

  // Trocar de página na rolagem renderiza a sessão de novo; as páginas, não (`PosterPages`).
  const pages = useMemo(() => poster?.buildPages(goToPage, pillar), [poster, pillar]);
  const consultations = /** @type {{id: string, title: string, attachment?: {name: string}}[]} */ (
    getSessionConsultations(session)
  );

  const states = getSessionStates(track.sessions, userData.progress, pillar);
  const index = track.sessions.indexOf(session);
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
  // Sem o chunk (offline sem o pacote, ou a versão nova já apagou a antiga), a tela vira o aviso de `ScreenError`.
  if (chunkError) throw chunkError;

  /** O fim da sessão: grava as leituras que ainda faltavam e fecha a sessão. */
  const finish = () =>
    run(async () => {
      await completeReadSession(pillar, id);
      setIsDone(true);
    });

  const read = getSessionProgress(session, userData.progress[key] || { modules: [] });
  const handleScroll = () => {
    const node = /** @type {HTMLElement} */ (carousel.current);
    setCurrent(Math.round(node.scrollTop / node.clientHeight));
  };

  return (
    <div className="today-screen session-screen">
      <div className="note-envelope session-range">
        <div className="note-navigation">
          <a className="back-app" href={buildLink("trilha", pillar)}>
            ← Voltar à trilha
          </a>
          <span className="record-small">
            {current
              ? padTwoDigits(Math.min(current, parts)) + " / " + parts
              : read.feitas + " / " + read.total + " leituras"}
          </span>
        </div>
      </div>
      <article
        className="session-page"
        data-sessao={session.id}
        ref={carousel}
        onScroll={handleScroll}
        data-lenis-prevent=""
        tabIndex={0}
        aria-label={session.name}
      >
        {/* A capa é a de sempre: o cartaz da Home, com o modelo do protocolo girando ao fundo. */}
        <div
          className="session-card session-cover"
          style={
            /** @type {import("react").CSSProperties} */ ({
              "--letters": Math.max(...session.name.split(" ").map((word) => word.length)),
            })
          }
        >
          <PosterPanel
            kicker={track.name + " · sessão " + padTwoDigits(session.number)}
            titleLines={splitInTwoLines(session.name)}
            action={
              <button className="button primary" onClick={() => goToPage(1)}>
                Começar a leitura
                <Icon name="descer" />
              </button>
            }
            rawFigures={[
              [read.total, "leituras"],
              [track.sessions.length, "sessões"],
            ]}
          >
            {
              /** @type {Record<string, string>} */ (PILLAR_MODELS)[pillar] && (
                <Model3D
                  file={/** @type {Record<string, string>} */ (PILLAR_MODELS)[pillar]}
                  label="Modelo 3D flutuando em gravidade zero"
                  className="session-dumbbell"
                  hasBackground={false}
                />
              )
            }
            {consultations.length > 0 && (
              <p className="queries-session flex flex-wrap items-baseline gap-x-3 gap-y-2 m-[0] mt-5 text-small">
                <span className="overtitle">(no kit)</span>
                {consultations.map((consultation) => (
                  <LockedButton key={consultation.id} feature="kit">
                    {consultation.attachment ? consultation.attachment.name : consultation.title}
                  </LockedButton>
                ))}
              </p>
            )}
          </PosterPanel>
        </div>
        {poster && (
          <PosterPages
            pages={/** @type {import("react").JSX.Element[]} */ (pages)}
            backgrounds={poster.BACKGROUNDS}
            track={track}
            session={session}
          />
        )}
        {poster && (
          <section className="session-card cz-page" aria-label="Fim da sessão">
            <div className="cz">
              <DotField variant="estelar" />
              <header className="cz-head" aria-hidden="true">
                <span>{track.name}</span>
                <span>Sessão {padTwoDigits(session.number)}</span>
              </header>
              <div className="cz-in session-end">
                <div className="cz-fecho-topo">
                  <p className="cz-closing-kicker">Fim da sessão</p>
                  <p className="cz-closing-heading">{session.name}</p>
                </div>
                <div className="cz-closing-actions">
                  <LockedButton feature="kit" className="cz-closing-sources">
                    Fontes e referências
                  </LockedButton>
                  {error && (
                    <p role="alert" className="error">
                      {error}
                    </p>
                  )}
                  <button className="button primary" disabled={isBusy} onClick={finish}>
                    {isBusy ? "Salvando…" : "Concluir sessão"}
                    <Icon name="check" />
                  </button>
                  <a
                    className="button secondary"
                    data-seta="back"
                    href={buildLink("trilha", pillar)}
                  >
                    Voltar à trilha
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}
      </article>
      <SessionRuler parts={parts} current={current - 1} />
    </div>
  );
}

/** As páginas do cartaz. Não dependem da página atual: trocar de página na rolagem não as desenha de novo. */
const PosterPages = memo(
  /** @param {{pages: import("react").JSX.Element[], backgrounds: Record<number, "malha"|"capa"|"estelar"|undefined>, track: import("../../domain/progress.js").Track, session: import("../../domain/progress.js").Session}} props */
  function PosterPages({ pages, backgrounds, track, session }) {
    return pages.map((page, index) => (
      <section
        className="session-card cz-page"
        key={index}
        data-pagina={index + 1}
        aria-label={"Página " + (index + 1) + " de " + pages.length}
      >
        <div className="cz">
          {backgrounds[index + 1] && <DotField variant={backgrounds[index + 1]} />}
          <header className="cz-head" aria-hidden="true">
            <span>{track.name}</span>
            <span>Sessão {padTwoDigits(session.number)}</span>
          </header>
          <div className="cz-in">{page}</div>
          <footer className="cz-folio" aria-hidden="true">
            <span>{index + 1}</span>
          </footer>
        </div>
      </section>
    ));
  },
);

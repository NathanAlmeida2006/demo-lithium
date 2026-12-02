import { useState } from "react";
import { CATALOG } from "../../content/catalog.js";
import {
  getSessionKey,
  getSessionStates,
  getJourneyModules,
  getSessionProgress,
  getCurrentSession,
} from "../../domain/progress.js";
import { getSessionFeature } from "../../data/features.ts";
import { LockedButton } from "../../demo/LockedButton.tsx";
import { openPaywall } from "../../demo/paywall-store.ts";
import { PillarTabs } from "../../components/ui/PillarTabs.jsx";
import { padTwoDigits, buildLink } from "../../components/ui/format.js";
import { Model3D } from "../../components/features/Model3D.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import { DotField } from "../../components/ui/DotField.jsx";

/** Um destes abre o fim da Trilha, sorteado a cada vez que a aba monta. */
const TRACK_MODELS = ["sword", "letter-l", "lithium"];

const STATE_LABEL = {
  available: "Disponível",
  next: "Próxima",
  ongoing: "Em andamento",
  completed: "Concluída",
  blocked: "Bloqueada",
};

/**
 * O mapa de um protocolo: o próximo passo na capa, a um toque, as sessões num fio com um marco cada, na grade da troca de régua, e
 * o Kit na faixa do rodapé, como o da Home. O "você está aqui" do mapa e o botão da capa são a mesma sessão; quando
 * ela espera um treino (a Hipertrofia abre uma sessão por treino), o botão é o treino da vez.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {string} props.pillar - Protocolo da trilha (`hipertrofia`, `dieta` ou `sono`).
 * @returns {import("react").JSX.Element} A trilha do protocolo: a capa com o próximo passo, o mapa e o Kit.
 */
export function TrackScreen({ userData, pillar }) {
  const track = CATALOG[pillar];
  const states = getSessionStates(track.sessions, userData.progress, pillar);
  const current = getCurrentSession(track.sessions, states);
  const currentState = current && states[track.sessions.indexOf(current)];
  const isInProgress = currentState === "ongoing";
  const [model] = useState(() => TRACK_MODELS[Math.floor(Math.random() * TRACK_MODELS.length)]);
  return (
    <div className="today-screen track-screen">
      <header className="note-cover">
        <DotField variant="capa" />
        <div className="note-envelope">
          <div className="note-heading">
            <p className="overtitle">(protocolos)</p>
            <h1 tabIndex={-1}>Trilha.</h1>
            <p className="copy-secondary">Cada protocolo, passo a passo.</p>
          </div>
          <PillarTabs pillar={pillar} />
          {current &&
            (currentState === "blocked" ? (
              <LockedButton
                feature={getSessionFeature(pillar, current.number)}
                className="button primary track-continue w-full max-w-[560px] min-h-[60px] text-medium"
              >
                Desbloquear a sessão {padTwoDigits(current.number)}
              </LockedButton>
            ) : (
              <a
                className="button primary track-continue w-full max-w-[560px] min-h-[60px] text-medium"
                href={buildLink("trilha", pillar, current.id)}
              >
                <span>{(isInProgress ? "Continuar: " : "Começar: ") + current.name}</span>
                <Icon name="seta" />
              </a>
            ))}
        </div>
      </header>
      <section className="ruler-block map-panel" aria-label={"Mapa de " + track.name}>
        <DotField variant="estelar" />
        <div className="ruler-grid">
          <div className="min-w-0 lg:col-[5/-1]">
            <ol className="roadmap">
              {track.sessions.map((session, index) => (
                <RoadmapStep
                  key={session.id}
                  session={session}
                  index={index}
                  state={states[index]}
                  isCurrent={current?.id === session.id}
                  pillar={pillar}
                  confirmed={
                    getSessionProgress(
                      session,
                      userData.progress[getSessionKey(pillar, session.id)],
                    ).feitas
                  }
                />
              ))}
            </ol>
          </div>
        </div>
      </section>
      <Model3D
        file={"/models-3d/" + model + "-low-poly.glb"}
        label="Modelo 3D flutuando em gravidade zero"
        className="today-dumbbell today-dumbbell-range"
      />
      {/* O Kit fecha a Trilha como o rodapé fecha a Home: a mesma faixa no acento, com o nome em escala de cartaz. */}
      <footer className="today-footer">
        <button
          type="button"
          className="today-footer-range track-kit is-locked"
          data-seta="nenhuma"
          onClick={() => openPaywall("kit")}
        >
          <strong className="[font:var(--weight-black)_clamp(72px,24vw,200px)/.86_var(--font-secondary)] uppercase tracking-[.01em]">
            O Kit
          </strong>
          <span className="today-footer-tagline">
            <Icon name="cadeado" size={32} /> Anexos e fontes do protocolo.{" "}
            <span className="sr-only">(bloqueado)</span>
          </span>
        </button>
      </footer>
    </div>
  );
}

/**
 * Um nó do mapa: o marco no fio e o cartão. A sessão travada mostra só o nome, com cadeado, e abre o Paywall.
 * @param {object} props
 * @param {import("../../domain/progress.js").Session} props.session - Sessão da trilha.
 * @param {number} props.index - Posição da sessão na trilha, a partir de 0.
 * @param {import("../../domain/progress.js").SessionState} props.state - Estado da sessão: `available`, `next`, `ongoing`, `completed` ou `blocked`.
 * @param {boolean} props.isCurrent - Se esta é a sessão em que o leitor está.
 * @param {string} props.pillar - Protocolo da trilha.
 * @param {number} props.confirmed - Quantas atividades da sessão já foram confirmadas.
 * @returns {import("react").JSX.Element} O item do mapa.
 */
function RoadmapStep({ session, index, state, isCurrent, pillar, confirmed }) {
  const total = getJourneyModules(session).length;
  const isLocked = state === "blocked";
  const detail = isLocked
    ? "No app completo"
    : state === "ongoing"
      ? confirmed + " de " + total + " confirmadas"
      : index === 0
        ? "Seu ponto de partida"
        : total + (total === 1 ? " atividade" : " atividades");
  const content = (
    <>
      <span className="roadmap-index">{padTwoDigits(index)}</span>
      <span className="roadmap-state">
        {STATE_LABEL[state]}
        {isCurrent ? " · você está aqui" : ""}
      </span>
      <strong className="roadmap-name">{session.name}</strong>
      <span className="roadmap-detail">{detail}</span>
      {state === "ongoing" && (
        <span className="roadmap-ruler" aria-hidden="true">
          {Array.from({ length: total }, (_, step) => (
            <span key={step} data-feita={step < confirmed || undefined} />
          ))}
        </span>
      )}
      <Icon name={isLocked ? "cadeado" : "seta"} />
    </>
  );

  return (
    <li className={"roadmap-step " + state} id={"no-" + session.id}>
      <span className="map-milestone" data-estado={state} aria-hidden="true" />
      {isLocked ? (
        <button
          type="button"
          className="roadmap-node is-locked"
          onClick={() => openPaywall(getSessionFeature(pillar, session.number))}
        >
          {content}
        </button>
      ) : (
        <a
          className="roadmap-node"
          href={buildLink("trilha", pillar, session.id)}
          aria-label={session.name + ". " + STATE_LABEL[state]}
        >
          {content}
        </a>
      )}
    </li>
  );
}

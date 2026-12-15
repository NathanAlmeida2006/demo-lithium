import { getSessionFeature } from "../../data/features.ts";
import { LockedButton } from "../../demo/LockedButton.tsx";
import { padTwoDigits, buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Model3D } from "../../components/features/Model3D.jsx";

/**
 * A sessão concluída. Quando a seguinte é travada, o passo a um toque abre o Paywall.
 * @param {object} props
 * @param {string} props.pillar - Protocolo da sessão.
 * @param {import("../../domain/progress.js").Track} props.track - Trilha do protocolo, com as sessões.
 * @param {import("../../domain/progress.js").Session} props.session - Sessão que acabou de ser concluída.
 * @param {import("../../domain/progress.js").SessionState[]} props.states - Estado de cada sessão da trilha; a sessão que acabou de fechar conta como concluída.
 * @param {import("../../domain/progress.js").Session} [props.next] - Sessão seguinte na trilha, se houver.
 * @returns {import("react").JSX.Element} A tela de sessão concluída.
 */
export function Celebration({ pillar, track, session, states, next }) {
  const index = track.sessions.indexOf(session);
  const isNextLocked = Boolean(next) && states[index + 1] === "blocked";
  /** @param {number} i */
  const isDone = (i) => i === index || states[i] === "completed";
  const completed = track.sessions.filter((_, i) => isDone(i)).length;
  return (
    <div className="today-screen">
      <section className="note-cover celebration">
        <div className="note-envelope">
          <p className="overtitle">
            {track.name} · sessão {padTwoDigits(session.number)}
          </p>
          <figure className="celebration-seal">
            <Model3D
              file="/models-3d/medal-low-poly.glb"
              label="Medalha flutuando em gravidade zero"
              className="session-dumbbell"
              hasBackground={false}
            />
            <i />
            <i />
            <i />
            <i />
          </figure>
          <div className="note-heading">
            <h1 tabIndex={-1}>Sessão concluída.</h1>
            <h2>{session.name}</h2>
          </div>
          <div
            className="celebration-track"
            role="img"
            aria-label={
              completed + " de " + track.sessions.length + " sessões da trilha concluídas"
            }
          >
            <div className="celebration-ruler">
              {track.sessions.map((item, i) => (
                <span
                  key={item.id}
                  data-feita={isDone(i) ? "" : undefined}
                  data-atual={i === index ? "" : undefined}
                />
              ))}
            </div>
            <span className="record-small">
              {padTwoDigits(completed)} / {padTwoDigits(track.sessions.length)}
            </span>
          </div>
          {next && (
            <p className="copy-secondary">
              {(isNextLocked ? "A seguir no app completo: " : "Próxima sugestão: ") +
                next.name +
                "."}
            </p>
          )}
          <div className="actions-form">
            {next &&
              (isNextLocked ? (
                <LockedButton
                  feature={getSessionFeature(pillar, next.number)}
                  className="button primary"
                >
                  Próxima sessão
                </LockedButton>
              ) : (
                <a className="button primary" href={buildLink("trilha", pillar, next.id)}>
                  Próxima sessão <Icon name="seta" />
                </a>
              ))}
            <a className="button secondary" href={buildLink("trilha", pillar)}>
              Ver a trilha
            </a>
            <a className="button-copy" href="#/hoje">
              Voltar para hoje
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

import { getLocalDate } from "../../domain/calendar.js";
import { formatDate } from "./format.js";
import { PosterPanel } from "./PosterPanel.jsx";

/**
 * A capa das quatro tarefas de anotar, na língua do Registro: a volta e a data (ou o progresso do treino) numa linha, e o
 * cartaz baixo com título, sobretítulo e o modelo 3D do protocolo. No treino (modo foco, sem a barra de cima) o voltar
 * vai para a Hoje e a data sobe para o sobretítulo.
 * @param {object} props
 * @param {string} props.type - Nome do tipo de registro, impresso no sobretítulo.
 * @param {string[]} props.titleLines - Linhas do título do cartaz, em `h1`; a maior define o corpo da letra.
 * @param {string} [props.date] - Dia do registro, `AAAA-MM-DD`; padrão é hoje.
 * @param {boolean} [props.isWorkout=false] - Treino em modo foco: o voltar vai para a Hoje.
 * @param {string} [props.progress] - Progresso do treino (ex.: "2 de 5"); quando há, a data sobe para o sobretítulo.
 * @param {string} props.model - Caminho do `.glb` que flutua atrás do título.
 * @returns {import("react").JSX.Element} O cabeçalho da tela de registro.
 */
export function LogHeader({
  type,
  titleLines,
  date = getLocalDate(),
  isWorkout = false,
  progress,
  model,
}) {
  return (
    <header
      className="log-head"
      style={
        /** @type {import("react").CSSProperties} */ ({
          "--letters": Math.max(...titleLines.map((line) => line.length)),
        })
      }
    >
      <div className="note-envelope">
        <nav className="note-navigation" aria-label="Voltar">
          <a className="back-app" href={isWorkout ? "#/hoje" : "#/registros"}>
            {isWorkout ? "← Sair do treino" : "← Voltar ao Registro"}
          </a>
          {progress ? (
            <span className="record-small">{progress}</span>
          ) : (
            <time dateTime={date}>{formatDate(date)}</time>
          )}
        </nav>
      </div>
      <PosterPanel
        id="log-title"
        kicker={progress ? type + " · " + formatDate(date) : type}
        titleLines={titleLines}
        isTabEntry
        model={model}
      />
    </header>
  );
}

import { getLocalDate } from "../../domain/calendar.js";
import { formatDate } from "./format.js";
import { DotField } from "./DotField.jsx";

/**
 * A mesma capa curta para as quatro tarefas de registro. Com `progress` (o treino, em modo foco, sem a barra de
 * cima), a primeira linha é o voltar e o progresso, e a data sobe para o sobretítulo.
 * @param {object} props
 * @param {string} props.type - Nome do tipo de registro, impresso no sobretítulo.
 * @param {string} props.title - Título da tela, em `h1`.
 * @param {string} [props.description] - Texto de apoio abaixo do título.
 * @param {string} [props.date] - Dia do registro, `AAAA-MM-DD`; padrão é hoje.
 * @param {boolean} [props.isWorkout=false] - Treino em modo foco: o voltar vai para a Hoje e o layout ganha duas colunas.
 * @param {string} [props.progress] - Progresso do treino (ex.: "2 de 5"); quando há, a data sai da primeira linha.
 * @param {import("react").ReactNode} [props.children] - Conteúdo que vai ao lado do título no monitor.
 * @returns {import("react").JSX.Element} O cabeçalho da tela de registro.
 */
export function LogHeader({
  type,
  title,
  description,
  date = getLocalDate(),
  isWorkout = false,
  progress,
  children,
}) {
  const when = <time dateTime={date}>{formatDate(date)}</time>;
  return (
    <header className="log-head note-cover">
      {!isWorkout && <DotField variant="capa" />}
      <div className="note-envelope">
        <div className="note-navigation">
          <a className="back-app" href={isWorkout ? "#/hoje" : "#/registros"}>
            {isWorkout ? "← Sair do treino" : "← Voltar ao Registro"}
          </a>
          {progress ? <span className="record-small">{progress}</span> : when}
        </div>
        <div
          className={
            isWorkout
              ? "grid gap-6 min-[1000px]:grid-cols-[1fr_1fr] min-[1000px]:gap-7"
              : "grid gap-6"
          }
        >
          <div className="note-heading">
            <p className="overtitle">
              ({type}
              {progress && <> · {when}</>})
            </p>
            <h1 tabIndex={-1}>{title}</h1>
            {description && <p className="copy-secondary">{description}</p>}
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}

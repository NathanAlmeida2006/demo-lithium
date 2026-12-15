import {
  getBlocksOfRecord,
  getLoggedSets,
  getTimeInBed,
  getDietTotals,
} from "../../domain/indicators.js";
import { getLocalDate, getNoon } from "../../domain/calendar.js";
import { formatDate, formatNumber, getTypeIcon } from "../ui/format.js";
import { Icon } from "../ui/Icon.jsx";

/** @param {import("../../domain/records.js").WorkoutRecord} record */
const countSets = (record) =>
  record.exercises.reduce((total, exercise) => total + getLoggedSets(exercise).length, 0);

// Cada tipo tem o seu registro; quem chama passa o registro inteiro, e o `type` escolhe a função (ver os casts).
const TITLES = {
  /** @type {(record: import("../../domain/records.js").WorkoutRecord) => string} */
  treino: (record) => "Treino " + record.workout,
  /** @type {(record: import("../../domain/records.js").DietRecord) => string} */
  dieta: (record) =>
    /** @type {import("../../domain/records.js").StrokeDietRecord} */ (record).meal ||
    (record.items ? "Refeições do dia" : "Blocos do dia"),
  sono: () => "Diário de sono",
  peso: () => "Peso corporal",
};

const DETAILS = {
  /** @type {(record: import("../../domain/records.js").WorkoutRecord, sets?: number) => string} */
  treino: (record, sets = countSets(record)) =>
    sets +
    (sets === 1 ? " série" : " séries") +
    " em " +
    record.exercises.length +
    (record.exercises.length === 1 ? " exercício" : " exercícios") +
    (record.state === "draft" ? " · em andamento" : ""),
  /** @type {(record: import("../../domain/records.js").DietRecord) => string} */
  dieta: (record) =>
    record.items
      ? formatNumber(getDietTotals([record]).kcal) +
        " kcal · " +
        formatNumber(getBlocksOfRecord(record), 1) +
        " blocos · " +
        record.items.length +
        (record.items.length === 1 ? " alimento" : " alimentos")
      : formatNumber(record.blocks, 1) + " blocos",
  /** @type {(record: import("../../domain/records.js").SleepRecord) => string} */
  sono: (record) =>
    formatNumber(getTimeInBed(record), 1) + " h na cama · sensação " + record.feeling + "/5",
  /** @type {(record: import("../../domain/records.js").WeightRecord, measures?: number) => string} */
  peso: (record, measures = Object.keys(record.medidas || {}).length) =>
    formatNumber(record.kg, 1) +
    " kg" +
    (measures ? " · " + measures + (measures === 1 ? " medida" : " medidas") : ""),
};

/**
 * Mais recentes primeiro; na mesma data, o último editado primeiro.
 * @param {import("../../domain/records.js").UserRecord} a
 * @param {import("../../domain/records.js").UserRecord} b
 */
const mostRecentFirst = (a, b) =>
  b.date.localeCompare(a.date) || (b.updatedAt || "").localeCompare(a.updatedAt || "");

/**
 * Uma marca por tipo anotado no dia, com a mesma cor do calendário, e a contagem.
 * @param {{items: import("../../domain/records.js").UserRecord[]}} props
 */
function DaySummary({ items }) {
  const types = [...new Set(items.map((item) => item.type))];
  return (
    <span className="record-day-summary">
      <span className="record-day-marks" aria-hidden="true">
        {types.map((type) => (
          <i key={type} data-type={type} />
        ))}
      </span>
      {items.length} {items.length === 1 ? "registro" : "registros"}
    </span>
  );
}

/**
 * Lista vazia diz o que vai aparecer ali e qual gesto faz aparecer, com um
 * botão só. Nunca a mesma frase de ausência duas vezes na tela (REF-19).
 * @param {object} props
 * @param {import("../../domain/records.js").UserRecord[]} props.records - Registros a listar, de qualquer dia.
 * @param {(record: import("../../domain/records.js").UserRecord) => void} props.onEdit - Chamado com o registro tocado em "Editar".
 * @param {number} [props.limit] - Quantos registros mostrar, os mais recentes primeiro; sem ele, todos.
 * @param {string} [props.emptyText] - Texto da lista vazia.
 * @param {import("react").ReactNode} [props.emptyAction] - Ação da lista vazia; padrão é o link para anotar um treino.
 * @returns {import("react").JSX.Element} A lista, ou o estado vazio.
 */
export function RecordList({
  records,
  onEdit,
  limit,
  emptyText = "O que você anotar neste período aparece aqui.",
  emptyAction,
}) {
  const list = [...records].sort(mostRecentFirst).slice(0, limit);
  const today = getLocalDate();
  if (!list.length) {
    return (
      <div className="state-empty">
        <Icon name="registros" />
        <p>{emptyText}</p>
        {emptyAction || (
          <a className="button secondary" href="#/anotar/treino">
            Anotar um treino
            <Icon name="seta" />
          </a>
        )}
      </div>
    );
  }
  // Os registros de cada dia, separados uma vez: filtrar a lista inteira em cada cabeçalho crescia com dias × registros.
  const recordsByDay = new Map();
  for (const record of list) {
    if (!recordsByDay.has(record.date)) recordsByDay.set(record.date, []);
    recordsByDay.get(record.date).push(record);
  }
  return (
    <ul className="list-records" role="list">
      {list.map((record, i) => (
        <li key={record.id}>
          {(i === 0 || list[i - 1].date !== record.date) && (
            <h3 className="record-day">
              <time dateTime={record.date}>
                {record.date === today
                  ? "Hoje"
                  : getNoon(record.date).toLocaleDateString("pt-BR", { weekday: "long" })}
                <span>{formatDate(record.date)}</span>
              </time>
              <DaySummary items={recordsByDay.get(record.date)} />
            </h3>
          )}
          <div className="record-line" data-type={record.type}>
            <span className="record-icon">
              <Icon name={getTypeIcon(record.type)} />
            </span>
            <div className="record-description">
              <strong>
                {
                  /** @type {(record: import("../../domain/records.js").UserRecord) => string} */ (
                    TITLES[record.type]
                  )(record)
                }
              </strong>
              <span className="copy-secondary">
                {
                  /** @type {(record: import("../../domain/records.js").UserRecord) => string} */ (
                    DETAILS[record.type]
                  )(record)
                }
              </span>
            </div>
            <button className="button-copy" onClick={() => onEdit(record)}>
              Editar
              <span className="sr-only">
                {" "}
                {
                  /** @type {(record: import("../../domain/records.js").UserRecord) => string} */ (
                    TITLES[record.type]
                  )(record)
                }{" "}
                de {formatDate(record.date)}
              </span>
              <Icon name="seta" size={16} />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

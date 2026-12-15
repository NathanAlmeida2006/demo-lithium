import { useState } from "react";
import { getBlocksOfRecord, getTimeInBed, isSessionClosed } from "../../domain/indicators.js";
import { getLocalDate, getPeriodDays } from "../../domain/calendar.js";
import { formatNumber } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";

/** @typedef {import("../../domain/records.js").UserRecord} UserRecord */
/** @typedef {{date: string, value: number|null}} ChartPoint */
/** @typedef {"treino"|"sono"|"dieta"} ActivityType */

const ACTIVITY = /** @type {const} */ ([
  ["treino", "Treino"],
  ["sono", "Sono"],
  ["dieta", "Dieta"],
]);
const ACTIVITY_DAYS = 7;

/** @param {string} date */
const shortDate = (date) => date.slice(8) + "/" + date.slice(5, 7);

/** @param {number|null} value @param {string} unit */
const withUnit = (value, unit) => formatNumber(value, 1) + (unit ? " " + unit : "");

/** @param {{label: string, points: ChartPoint[], unit?: string}} props */
function BarChart({ label, points, unit = "" }) {
  const scale = Math.max(1, ...points.map(({ value }) => value ?? 0));
  const first = points[0].date;
  const last = points[points.length - 1].date;
  return (
    <figure className="me-chart">
      <div
        className="me-chart-bars"
        role="img"
        aria-label={
          label +
          ": " +
          points
            .filter(({ value }) => value !== null)
            .map(({ date, value }) => shortDate(date) + ", " + withUnit(value, unit))
            .join("; ")
        }
      >
        {points.map(({ date, value }, index) => (
          <span
            key={date + "/" + index}
            aria-hidden="true"
            data-value={value ?? undefined}
            style={
              /** @type {import("react").CSSProperties} */ ({
                "--part": (value ?? 0) / scale,
                "--point-index": index,
              })
            }
          />
        ))}
      </div>
      <figcaption aria-hidden="true">
        <time dateTime={first}>{shortDate(first)}</time>
        <span>{withUnit(scale, unit)} no topo</span>
        {last !== first && <time dateTime={last}>{shortDate(last)}</time>}
      </figcaption>
    </figure>
  );
}

const ACTIVITY_LABELS = {
  treino: { title: "Treinos concluídos", unit: "" },
  sono: { title: "Tempo na cama por noite", unit: "h" },
  dieta: { title: "Blocos de proteína por dia", unit: "blocos" },
};

/** @param {{records: UserRecord[]}} props */
export function ActivityHistory({ records }) {
  const [type, setType] = useState(/** @type {ActivityType} */ ("treino"));
  const today = getLocalDate();
  const days = getPeriodDays(ACTIVITY_DAYS, today);
  /** @type {Map<string, number>} */
  const daily = new Map();
  for (const record of records) {
    const { date } = record;
    if (record.type !== type || date < days[0] || date > today || !isSessionClosed(record))
      continue;
    const value =
      record.type === "treino"
        ? 1
        : record.type === "dieta"
          ? getBlocksOfRecord(record)
          : getTimeInBed(record);
    if (value !== null) daily.set(date, (daily.get(date) ?? 0) + value);
  }
  const points = days.map((date) => ({ date, value: daily.get(date) ?? null }));
  const { title, unit } = ACTIVITY_LABELS[type];
  const hasActivity = records.some((record) => record.type !== "peso" && isSessionClosed(record));

  return (
    <section className="week-activity" aria-labelledby="eu-atividade">
      <header className="today-section-heading week-section-head">
        <h2 id="eu-atividade">Histórico de atividade</h2>
        <p className="copy-secondary">Últimos {ACTIVITY_DAYS} dias</p>
      </header>
      {hasActivity ? (
        <>
          <div className="me-chart-options">
            <div className="me-segments" role="group" aria-label="Tipo de atividade">
              {ACTIVITY.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === type}
                  onClick={() => setType(id)}
                >
                  <Icon name={id} size={16} />
                  {label}
                </button>
              ))}
            </div>
          </div>
          {daily.size > 0 ? (
            <div className="week-activity-plot" key={type}>
              <h3>{title}</h3>
              <BarChart label={title} points={points} unit={unit} />
            </div>
          ) : (
            <p className="copy-secondary" role="status">
              Nenhum valor para exibir neste período.
            </p>
          )}
        </>
      ) : (
        <p className="copy-secondary">Anote um treino, uma noite ou uma refeição para começar.</p>
      )}
    </section>
  );
}

import { useMemo } from "react";
import { useContent } from "../../components/ui/useContent.js";
import {
  DEFAULT_MILESTONES,
  PROGRAM_WEEKS,
  GREEN_WEEK_WORKOUTS,
  getPerformance,
  getProgramWeeks,
  getAnchorRegularity,
  getDietWeek,
  getWorkoutWeek,
  getTypesDoneOnDay,
} from "../../domain/indicators.js";
import { getLocalDate, getWeekStart, getNoon } from "../../domain/calendar.js";
import { SLEEP_SCALE } from "../../domain/night.js";
import {
  buildLink,
  formatDifference,
  padTwoDigits,
  formatDate,
  formatNumber,
  pluralize,
} from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { ActivityHistory } from "./History.jsx";

/** @typedef {import("../../domain/records.js").UserData} UserData */
/** @typedef {import("../../domain/records.js").UserRecord} UserRecord */

/** @type {Record<string, string>} */
const COLOR_NAMES = { green: "Semana verde", yellow: "Semana amarela" };
const DAYS_IN_WEEK = 7;

/** A régua de uma semana: marca cheia é dia feito, e nenhum número mora dentro dela. */
/** @param {{label: string, done: number, total: number}} props */
function WeekRuler({ label, done, total }) {
  return (
    <span className="ruler-week" role="img" aria-label={label + ": " + done + " de " + total}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} data-cheia={i < done ? "" : undefined} />
      ))}
    </span>
  );
}

/** @param {{userData: UserData}} props */
export function WeekOverview({ userData }) {
  const { records } = userData;
  const program = useMemo(() => getProgramWeeks(records), [records]);
  return (
    <div className="week-overview">
      <ThisWeek userData={userData} />
      <ActivityHistory records={records} />
      {program && <TwelveWeeks program={program} />}
      <PerformanceStatus userData={userData} />
    </div>
  );
}

const WEEK_ACTIVITIES = /** @type {const} */ ([
  ["treino", "Treino"],
  ["dieta", "Dieta"],
  ["sono", "Sono"],
]);

/** @param {{records: UserRecord[], days: string[], today: string, draftDate?: string}} props */
function WeekCalendar({ records, days, today, draftDate }) {
  const activitiesByDay = days.map((day) => getTypesDoneOnDay(records, day));
  return (
    <table className="week-calendar">
      <caption className="sr-only">Registros nos sete dias da semana</caption>
      <thead>
        <tr>
          <td />
          {days.map((day) => {
            const name = getNoon(day).toLocaleDateString("pt-BR", { weekday: "short" });
            return (
              <th key={day} scope="col" data-current={day === today || undefined}>
                <time dateTime={day} aria-current={day === today ? "date" : undefined}>
                  <span>{name.replace(".", "")}</span>
                  <strong>{day.slice(8)}</strong>
                </time>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {WEEK_ACTIVITIES.map(([type, label]) => (
          <tr key={type}>
            <th scope="row">
              <Icon name={type} size={16} />
              {label}
            </th>
            {days.map((day, index) => {
              const done = activitiesByDay[index].has(type);
              const inProgress = type === "treino" && day === draftDate;
              const status = done
                ? "Anotado"
                : inProgress
                  ? "Em andamento"
                  : day > today
                    ? "Dia futuro"
                    : "Sem anotação";
              return (
                <td key={day} data-current={day === today || undefined}>
                  <span className="sr-only">
                    {done && inProgress ? "Anotado e em andamento" : status}
                  </span>
                  <span
                    className="week-calendar-mark"
                    data-done={done || undefined}
                    data-draft={inProgress || undefined}
                    data-future={day > today || undefined}
                    aria-hidden="true"
                  >
                    {done && <Icon name="check" size={14} />}
                  </span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** @param {{userData: UserData}} props */
function ThisWeek({ userData }) {
  const { records, choices } = userData;
  const hasRecords = records.length > 0;
  const workout = getWorkoutWeek(records);
  const diet = getDietWeek(records);
  const anchor = getAnchorRegularity(records, choices?.anchor);
  const weekStart = getWeekStart();
  const today = getLocalDate();
  const draft = records.find((record) => record.type === "treino" && record.state === "draft");
  const days = Array.from({ length: DAYS_IN_WEEK }, (_, i) => {
    const date = getNoon(weekStart);
    date.setDate(date.getDate() + i);
    return getLocalDate(date);
  });
  const nights = new Set(
    records
      .filter((record) => record.type === "sono" && record.date >= weekStart)
      .map((record) => record.date),
  ).size;

  /** @type {Array<[string, string, number, number, string, string|null]>} */
  const pillars = [
    [
      "Treino",
      "treino",
      workout.done,
      GREEN_WEEK_WORKOUTS,
      workout.done > 0 ? "sessões fechadas" : "a semana começa aqui",
      workout.color,
    ],
    [
      "Blocos",
      "dieta",
      diet.days,
      DAYS_IN_WEEK,
      diet.days > 0 ? (diet.days === 1 ? "dia na meta" : "dias na meta") : "proteína em blocos",
      diet.color,
    ],
    [
      "Noite",
      "sono",
      nights,
      DAYS_IN_WEEK,
      anchor.atAnchor == null
        ? "Âncora a escolher"
        : anchor.atAnchor > 0
          ? "Âncora " + anchor.atAnchor + " de " + anchor.useful
          : "noites anotadas",
      null,
    ],
  ];

  return (
    <>
      <section className="week-protocol" aria-labelledby="eu-esta-semana">
        <header className="today-section-heading week-section-head">
          <h2 id="eu-esta-semana">Esta semana</h2>
          {hasRecords && (
            <p className="week-date-range">
              <time dateTime={days[0]}>{formatDate(days[0]).slice(0, 5)}</time>
              <span aria-hidden="true">—</span>
              <span className="sr-only">a</span>
              <time dateTime={days[6]}>{formatDate(days[6]).slice(0, 5)}</time>
            </p>
          )}
        </header>
        {hasRecords ? (
          <>
            <WeekCalendar records={records} days={days} today={today} draftDate={draft?.date} />
            {draft && (
              <div className="week-action">
                <a
                  className="button primary week-train"
                  href={buildLink("anotar", "treino", draft.id)}
                >
                  Retomar treino <Icon name="seta" size={18} />
                </a>
              </div>
            )}
          </>
        ) : (
          <div className="week-start">
            <div className="week-start-info">
              <Icon name="treino" size={24} />
              <p>Sua semana começa no primeiro treino anotado.</p>
            </div>
          </div>
        )}
      </section>

      {hasRecords && (
        <section className="week-target-section" aria-labelledby="eu-metas">
          <header className="today-section-heading week-section-head">
            <h2 id="eu-metas">Progresso da semana</h2>
          </header>
          <div className="week-targets">
            {pillars.map(([name, type, done, total, caption, color]) => (
              <div className="week-pillar" key={type} data-tipo={type}>
                <span className="week-pillar-name">{name}</span>
                <strong className="week-pillar-number">
                  {done > 0 ? (
                    <>
                      {done}
                      <small>/{total}</small>
                    </>
                  ) : (
                    <span aria-hidden="true">—</span>
                  )}
                </strong>
                <WeekRuler label={name} done={done} total={total} />
                <span className="week-pillar-legend">{caption}</span>
                {color && (
                  <span className="week-color" data-cor={color}>
                    {COLOR_NAMES[color]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/**
 * As doze semanas, por protocolo, com os marcos que a sessão 06 nomeia. Semana
 * que ainda não chegou fica em branco: é promessa, não cobrança.
 * @param {object} props
 * @param {import("../../domain/indicators.js").ProgramWeeks} props.program - Programa calculado por `getProgramWeeks`.
 * @returns {import("react").JSX.Element} As doze semanas.
 */
function TwelveWeeks({ program }) {
  const loaded = useContent("hipertrofia");
  const milestones = /** @type {typeof import("../../content/hipertrofia.json")|null} */ (
    loaded.content
  )?.plan?.milestones;
  const milestoneWeeks = milestones
    ? milestones.map((milestone) => milestone.week)
    : DEFAULT_MILESTONES;
  /** @type {Array<[string, (week: import("../../domain/indicators.js").ProgramWeek) => string|null]>} */
  const rulers = [
    ["Treino", (week) => week.workout.color],
    ["Blocos", (week) => week.dieta.color],
  ];
  const livedWeeks = program.weeks.length;
  const current = program.weeks.findIndex((week) => week.current) + 1;
  const weeks = Array.from({ length: PROGRAM_WEEKS }, (_, index) => ({
    number: index + 1,
    week: program.weeks[index],
    current: index + 1 === current,
    milestone: milestoneWeeks.includes(index + 1),
  }));

  return (
    <section className="twelve-weeks" aria-labelledby="eu-programa">
      <header className="week-program-intro">
        <div>
          <h2 id="eu-programa">Doze semanas</h2>
          <p className="copy-secondary">
            {current
              ? "Você está na semana " + current + "."
              : livedWeeks + " de " + PROGRAM_WEEKS + " semanas vividas."}
          </p>
        </div>
        <p className="week-program-number" aria-hidden="true">
          {padTwoDigits(current || livedWeeks)}
          <small>/{PROGRAM_WEEKS}</small>
        </p>
      </header>
      <table className="week-program-table">
        <caption className="sr-only">Treino e blocos por semana</caption>
        <thead>
          <tr>
            <td />
            {weeks.map(({ number, current, milestone }) => (
              <th
                key={number}
                scope="col"
                data-current={current || undefined}
                data-marco={milestone || undefined}
              >
                <span aria-current={current ? "step" : undefined}>{number}</span>
                {milestone && <span className="sr-only">, marco</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rulers.map(([name, color]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {weeks.map(({ number, week, current }) => {
                const state = week ? (color(week) ?? "neutral") : "future";
                const label = COLOR_NAMES[state] ?? (week ? "Sem classificação" : "Semana futura");
                return (
                  <td key={number} data-current={current || undefined}>
                    <span className="sr-only">{label}</span>
                    <span className="week-program-mark" data-state={state} aria-hidden="true" />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="week-program-legend" role="list">
        <li>
          <span className="week-program-mark" data-state="green" aria-hidden="true" /> Semana verde
        </li>
        <li>
          <span className="week-program-mark" data-state="yellow" aria-hidden="true" /> Semana
          amarela
        </li>
        <li>
          <span className="week-program-mark" data-state="neutral" aria-hidden="true" /> Sem
          classificação
        </li>
        <li>
          <span className="week-program-mark" data-state="future" aria-hidden="true" /> Futura
        </li>
      </ul>
      {milestones && (
        <ul className="week-milestones" role="list" aria-label="Marcos do programa">
          {milestones.map(({ week, name }) => (
            <li key={week}>
              <strong>{padTwoDigits(week)}</strong>
              <span>{name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * O número de antes, ao lado do de agora: sem ele (semana sem registro), nada se escreve.
 * @param {number|null|undefined} value - Valor da semana anterior.
 * @param {number} decimals - Casas decimais.
 * @param {string} [unit] - Unidade colada no número.
 */
const before = (value, decimals, unit = "") =>
  value == null ? "" : " · antes, " + formatNumber(value, decimals) + unit;
/** A régua do número: uma casa por unidade da meta, cheia até onde ele chegou. Só enfeita, o número já diz tudo. */
/** @param {{done: number, total: number}} props */
const ValueMeter = ({ done, total }) => (
  <span className="meter flex gap-[3px] w-full" aria-hidden="true">
    {Array.from({ length: total }, (_, i) => (
      <span key={i} data-cheia={i < done ? "" : undefined} />
    ))}
  </span>
);
/** Um número do status: o valor grande, o que ele mede e a seta contra a semana anterior. */
/**
 * @param {{title: string, value: string|number, detail: string, delta: {sign: string, text: string}|null, suffix?: string, meter?: [number, number]|null}} props
 */
function Measure({ title, value, detail, delta, suffix, meter }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2">
        <strong className="[font:600_14px/1.3_var(--font-tertiary)] text-silver">{title}</strong>
        {delta && (
          <span className="measure-delta" data-sinal={delta.sign}>
            <span aria-hidden="true">{delta.sign} </span>
            {delta.text}
          </span>
        )}
      </div>
      <span className="value-number">
        {value}
        {suffix && <small>{suffix}</small>}
      </span>
      {meter && <ValueMeter done={meter[0]} total={meter[1]} />}
      <p className="copy-secondary">{detail}</p>
    </li>
  );
}
/** @param {number} average */
const getWakeWord = (average) => SLEEP_SCALE.find(([score]) => score === Math.round(average))?.[1];
/**
 * As médias e os totais de dieta e sono dos últimos 7 dias, ao lado dos 7 anteriores.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor; os registros dos últimos 14 dias vêm dele.
 * @returns {import("react").JSX.Element|null} O status de performance, ou nada se não há dados.
 */
function PerformanceStatus({ userData }) {
  const { current, previous } = useMemo(() => getPerformance(userData.records), [userData.records]);
  const blockTarget = userData.choices?.blockTarget;
  const hasDietNumbers = current.dieta.days > 0 || current.dieta.onTarget > 0;
  if (!hasDietNumbers && !current.sono.nights) return null;

  return (
    <section className="status-performance" aria-labelledby="eu-performance">
      <header className="today-section-heading week-section-head">
        <h2 id="eu-performance">Performance</h2>
        <p className="copy-secondary">Últimos 7 dias em relação aos 7 anteriores.</p>
      </header>
      {hasDietNumbers && (
        <div className="performance-group" data-tipo="dieta">
          <h3>Dieta</h3>
          <ul className="list-numbers">
            {current.dieta.days > 0 && (
              <Measure
                title="Blocos por dia anotado"
                value={formatNumber(current.dieta.blocks, 1)}
                suffix={blockTarget ? " de " + blockTarget : ""}
                meter={
                  blockTarget
                    ? [Math.round(/** @type {number} */ (current.dieta.blocks)), blockTarget]
                    : null
                }
                detail={
                  pluralize(current.dieta.days, "dia anotado", "dias anotados") +
                  before(previous.dieta.blocks, 1)
                }
                delta={formatDifference(
                  /** @type {number} */ (current.dieta.blocks),
                  /** @type {number} */ (previous.dieta.blocks),
                  1,
                )}
              />
            )}
            {current.dieta.onTarget > 0 && (
              <Measure
                title="Dias na meta de blocos"
                value={current.dieta.onTarget}
                suffix={" de " + DAYS_IN_WEEK}
                meter={[current.dieta.onTarget, DAYS_IN_WEEK]}
                detail={
                  "A proteína do dia, contada em blocos." +
                  before(previous.dieta.onTarget || null, 0)
                }
                delta={formatDifference(current.dieta.onTarget, previous.dieta.onTarget || null, 0)}
              />
            )}
          </ul>
        </div>
      )}
      {current.sono.nights > 0 && (
        <div className="performance-group" data-tipo="sono">
          <h3>Sono</h3>
          <ul className="list-numbers">
            {current.sono.timeInBed != null && (
              <Measure
                title="Tempo na cama"
                value={formatNumber(current.sono.timeInBed, 1)}
                suffix=" h"
                detail={
                  "Média por noite, que não é o mesmo que horas dormidas." +
                  before(previous.sono.timeInBed, 1, " h")
                }
                delta={formatDifference(current.sono.timeInBed, previous.sono.timeInBed, 1)}
              />
            )}
            <Measure
              title="Como você acordou"
              value={formatNumber(current.sono.feeling, 1)}
              suffix={", " + getWakeWord(/** @type {number} */ (current.sono.feeling))}
              meter={[Math.round(/** @type {number} */ (current.sono.feeling)), 5]}
              detail={
                pluralize(current.sono.nights, "noite anotada", "noites anotadas") +
                ", de 1 a 5." +
                before(previous.sono.feeling, 1)
              }
              delta={formatDifference(
                /** @type {number} */ (current.sono.feeling),
                /** @type {number} */ (previous.sono.feeling),
                1,
              )}
            />
          </ul>
        </div>
      )}
    </section>
  );
}

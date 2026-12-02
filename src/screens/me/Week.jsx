import { useMemo } from "react";
import {
  DEFAULT_MILESTONES,
  PROGRAM_WEEKS,
  GREEN_WEEK_WORKOUTS,
  getPerformance,
  getAnchorRegularity,
  getDietWeek,
  getWorkoutWeek,
  getTypesDoneOnDay,
} from "../../domain/indicators.js";
import { getLocalDate, getWeekStart, getNoon } from "../../domain/calendar.js";
import { SLEEP_SCALE } from "../../domain/night.js";
import {
  formatDifference,
  padTwoDigits,
  formatDate,
  formatNumber,
  pluralize,
} from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";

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

/**
 * A semana como o protocolo a conta: três sessões fecham a verde e duas fazem a
 * amarela; cinco dos sete dias com os blocos na meta é semana verde de dieta. A
 * noite mostra a regularidade da Âncora, que é a regra-mãe do protocolo do sono.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor; os registros da semana e a escolha da Âncora vêm dele.
 * @returns {import("react").JSX.Element} A semana: os sete dias e as três réguas.
 */
export function ThisWeek({ userData }) {
  const workout = getWorkoutWeek(userData.records);
  const diet = getDietWeek(userData.records);
  const anchor = getAnchorRegularity(userData.records, userData.choices?.anchor);
  const weekStart = getWeekStart();
  const nights = new Set(
    userData.records
      .filter((record) => record.type === "sono" && record.date >= weekStart)
      .map((record) => record.date),
  ).size;

  // Régua vazia já diz que a semana está começando: zero não vira placar (REF-19).
  const today = getLocalDate();
  const days = Array.from({ length: DAYS_IN_WEEK }, (_, i) => {
    const date = getNoon(weekStart);
    date.setDate(date.getDate() + i);
    return getLocalDate(date);
  });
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
    <section className="panel week-protocol">
      <div className="section-head">
        <h2>Esta semana</h2>
        <Icon name="alvo" />
      </div>
      <p className="copy-secondary">A semana conta. Uma pausa não apaga o caminho.</p>
      <ol
        className="week-days list-none mt-5 mb-0 p-0 grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1"
        aria-label="Os sete dias da semana"
      >
        {days.map((day) => {
          const doneTypes = getTypesDoneOnDay(userData.records, day);
          const name = getNoon(day)
            .toLocaleDateString("pt-BR", { weekday: "short" })
            .replace(".", "");
          return (
            <li
              key={day}
              data-hoje={day === today || undefined}
              data-futuro={day > today || undefined}
              aria-label={
                formatDate(day) + (doneTypes.size ? ": " + [...doneTypes].join(", ") : "")
              }
            >
              <span className="week-day-name" aria-hidden="true">
                {name}
              </span>
              <span className="week-day-number" aria-hidden="true">
                {Number(day.slice(8))}
              </span>
              <span className="week-day-marks" aria-hidden="true">
                {
                  /** @type {import("../../domain/records.js").RecordType[]} */ ([
                    "treino",
                    "dieta",
                    "sono",
                  ]).map((kind) => (
                    <i key={kind} data-tipo={kind} data-feito={doneTypes.has(kind) || undefined} />
                  ))
                }
              </span>
            </li>
          );
        })}
      </ol>
      <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-3 mt-4 [@media(max-width:599px)]:grid-cols-[1fr]">
        {pillars.map(([name, type, done, total, caption, color]) => (
          <div
            className="week-pillar"
            key={name}
            data-tipo={type}
            data-completo={done >= total || undefined}
          >
            <span className="week-pillar-name">{name}</span>
            {done > 0 && (
              <strong className="week-pillar-number">
                {done}
                <small>/{total}</small>
              </strong>
            )}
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
  );
}

/**
 * As doze semanas, por protocolo, com os marcos que a sessão 06 nomeia. Semana
 * que ainda não chegou fica em branco: é promessa, não cobrança.
 * @param {object} props
 * @param {import("../../domain/indicators.js").ProgramWeeks|null} props.program - Programa calculado por `getProgramWeeks`; `null` sem treino fechado.
 * @returns {import("react").JSX.Element|null} As doze semanas, ou nada enquanto o programa não existe.
 */
export function TwelveWeeks({ program }) {
  if (!program) return null;
  /** @type {Array<[string, string, (week: import("../../domain/indicators.js").ProgramWeek) => string|null]>} */
  const rulers = [
    ["Treino", "treino", (week) => week.workout.color],
    ["Blocos", "dieta", (week) => week.dieta.color],
  ];
  const livedWeeks = program.weeks.length;
  const current = program.weeks.findIndex((week) => week.current) + 1;

  return (
    <section className="panel twelve-weeks">
      <div className="section-head">
        <h2>Doze semanas</h2>
        <Icon name="medalha" />
      </div>
      <div className="flex items-end gap-4 mt-2">
        <b
          className="flex items-baseline gap-1 text-bone [font:var(--weight-black)_clamp(72px,22vw,104px)/.82_var(--font-secondary)] tracking-[.01em]"
          aria-hidden="true"
        >
          {padTwoDigits(current || livedWeeks)}
          <small className="text-silver [font:700_clamp(24px,7vw,32px)/1_var(--font-secondary)]">
            /{PROGRAM_WEEKS}
          </small>
        </b>
        <p className="copy-secondary mb-1 max-w-[18ch]">
          {current
            ? "Você está na semana " + current + " de " + PROGRAM_WEEKS + "."
            : livedWeeks + " de " + PROGRAM_WEEKS + " semanas vividas."}
        </p>
      </div>
      <span
        className="twelve-progress block h-[3px] mt-4 bg-line"
        aria-hidden="true"
        style={
          /** @type {import("react").CSSProperties} */ ({
            "--done": (current || livedWeeks) / PROGRAM_WEEKS,
          })
        }
      />
      <div className="twelve-rail" aria-hidden="true">
        {Array.from({ length: PROGRAM_WEEKS }, (_, i) => (
          <span
            key={i}
            data-marco={DEFAULT_MILESTONES.includes(i + 1) ? "" : undefined}
            data-atual={i + 1 === current ? "" : undefined}
          >
            {i + 1}
          </span>
        ))}
      </div>
      {rulers.map(([name, type, color]) => {
        const withColor = program.weeks.filter((week) => color(week)).length;
        return (
          <div className="twelve-line" key={name} data-tipo={type}>
            <div className="flex items-baseline justify-between gap-3 mt-4 mb-2">
              <strong className="[border-left:3px_solid_var(--color)] pl-2 [font:700_20px/1_var(--font-secondary)] uppercase">
                {name}
              </strong>
              <span className="text-silver text-[13px]">
                <b className="text-bone [font:800_24px/1_var(--font-secondary)]">{withColor}</b>{" "}
                {withColor === 1 ? "semana com cor" : "semanas com cor"}
              </span>
            </div>
            <span
              className="ruler-program grid [align-items:end] grid-cols-[repeat(12,minmax(0,1fr))] gap-[3px]"
              role="img"
              aria-label={
                name +
                ": " +
                withColor +
                " semanas com cor, de " +
                livedWeeks +
                " vividas. Marcos nas semanas " +
                DEFAULT_MILESTONES.join(", ") +
                "."
              }
            >
              {Array.from({ length: PROGRAM_WEEKS }, (_, i) => {
                const week = program.weeks[i];
                return (
                  <span
                    key={i}
                    data-cor={week ? color(week) || "" : undefined}
                    data-marco={DEFAULT_MILESTONES.includes(i + 1) ? "" : undefined}
                    data-atual={week?.current ? "" : undefined}
                  />
                );
              })}
            </span>
          </div>
        );
      })}
      <ul
        className="twelve-legend flex flex-wrap gap-x-4 gap-y-2 list-none mt-5 mb-0 p-0 text-silver text-[13px]"
        aria-hidden="true"
      >
        <li className="flex items-center gap-2">
          <i data-cor="green" />
          Semana verde
        </li>
        <li className="flex items-center gap-2">
          <i data-cor="yellow" />
          Semana amarela
        </li>
        <li className="flex items-center gap-2">
          <i data-marco />
          Marco do protocolo
        </li>
      </ul>
      {/* A régua já mostra onde os marcos caem: repetir a semana deles em número só encheria a tela de placar. */}
      <p className="copy-secondary mt-4 text-small">Os marcos do protocolo vêm no app completo.</p>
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
      <span className="copy-secondary">{detail}</span>
    </li>
  );
}
/** @param {number} average */
const getWakeWord = (average) => SLEEP_SCALE.find(([score]) => score === Math.round(average))?.[1];
/**
 * Os últimos 7 dias de dieta e de noite, ao lado dos 7 de antes. Só números: a
 * dieta não tem curva (RF-I12), e o que não foi anotado não ganha linha nem zero (REF-19).
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor; os registros dos últimos 14 dias vêm dele.
 * @returns {import("react").JSX.Element|null} O status de performance, ou nada se não há número.
 */
export function PerformanceStatus({ userData }) {
  const { current, previous } = useMemo(() => getPerformance(userData.records), [userData.records]);
  const blockTarget = userData.choices?.blockTarget;
  const hasDietNumbers = current.dieta.days > 0 || current.dieta.onTarget > 0;
  if (!hasDietNumbers && !current.sono.nights) return null;

  return (
    <section className="panel status-performance">
      <div className="section-head">
        <h2>PERFORMANCE</h2>
        <Icon name="raio" />
      </div>
      <p className="copy-secondary">Os últimos 7 dias, e o número dos 7 de antes ao lado.</p>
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
                detail={"Média por noite." + before(previous.sono.timeInBed, 1, " h")}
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

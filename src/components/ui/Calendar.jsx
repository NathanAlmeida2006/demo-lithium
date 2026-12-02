import { useState } from "react";
import { getLocalDate, getMonthGrid, getNoon, addMonths } from "../../domain/calendar.js";
import { RECORD_TYPES } from "../../domain/records.js";

const RECORD_TYPE_NAMES = { treino: "Treino", sono: "Sono", dieta: "Dieta", peso: "Peso" };
const WEEKDAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"];

/**
 * O mês em casas de segunda a domingo, com uma marca por tipo anotado em cada
 * dia. Só leitura desde 21/10/2026: anotar é sempre no dia, pela Home.
 * @param {object} props
 * @param {{records: import("../../domain/records.js").UserRecord[]}} props.userData - Dados do usuário; cada registro traz `date` (`AAAA-MM-DD`) e `type`.
 * @returns {import("react").JSX.Element} O calendário do mês mostrado, com o mês navegável.
 */
export function Calendar({ userData }) {
  const today = getLocalDate();
  const [month, setMonth] = useState(today.slice(0, 7));
  /** @type {Map<string, Set<string>>} */
  const typesByDay = new Map();
  for (const record of userData.records) {
    if (!record.date.startsWith(month)) continue;
    typesByDay.set(record.date, (typesByDay.get(record.date) || new Set()).add(record.type));
  }
  const grid = getMonthGrid(month);
  // O filtro tira as casas vazias do início e do fim do mês.
  const cells = /** @type {string[]} */ (grid.filter(Boolean));
  const elapsedDays = cells.filter((day) => day <= today).length;
  const loggedDays = typesByDay.size;
  /** @param {string} type */
  const daysOfType = (type) => [...typesByDay.values()].filter((set) => set.has(type)).length;
  const monthName = getNoon(month + "-01").toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="calendar">
      <div className="calendar-head flex items-center justify-between gap-3 mb-4">
        <button
          className="button-icon"
          onClick={() => setMonth(addMonths(month, -1))}
          aria-label="Mês anterior"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <h3 aria-live="polite">{monthName}</h3>
        <button
          className="button-icon"
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={month >= today.slice(0, 7)}
          aria-label="Próximo mês"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <div className="calendar-summary flex items-center gap-4 mb-5 text-silver text-[14px]">
        <p>
          <strong>{loggedDays}</strong> de {elapsedDays} {elapsedDays === 1 ? "dia" : "dias"} com
          anotação
        </p>
        <div
          className="calendar-bar [flex:1] h-[4px] bg-surface-2"
          role="img"
          aria-label={`${loggedDays} de ${elapsedDays} dias anotados`}
        >
          <i
            style={{
              width: (elapsedDays ? Math.round((loggedDays / elapsedDays) * 100) : 0) + "%",
            }}
          />
        </div>
      </div>
      <ol
        className="calendar-grid m-0 p-0 list-none grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1"
        aria-label={"Dias de " + monthName}
      >
        {WEEKDAY_LETTERS.map((letter, i) => (
          <li
            key={"s" + i}
            className="calendar-week pb-2 text-silver text-[12px] text-center"
            aria-hidden="true"
          >
            {letter}
          </li>
        ))}
        {grid.map((day, i) => {
          if (!day) return <li key={"v" + i} aria-hidden="true" />;
          const types = RECORD_TYPES.filter((type) => typesByDay.get(day)?.has(type));
          const label =
            getNoon(day).toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) +
            (types.length
              ? ": " +
                types.map((type) => RECORD_TYPE_NAMES[type].toLocaleLowerCase("pt-BR")).join(", ")
              : "");
          return (
            <li
              key={day}
              className="calendar-cell"
              role="img"
              aria-label={label}
              data-hoje={day === today || undefined}
              data-futuro={day > today || undefined}
              data-nivel={types.length}
            >
              <span>{Number(day.slice(8))}</span>
              <span className="calendar-marks flex gap-[3px] min-h-[6px]" aria-hidden="true">
                {types.map((type) => (
                  <i key={type} data-tipo={type} />
                ))}
              </span>
            </li>
          );
        })}
      </ol>
      <ul
        className="calendar-legend flex flex-wrap [gap:var(--space-2)_var(--space-4)] [margin:var(--space-4)_0_0] p-0 list-none text-silver text-[13px]"
        aria-label="Dias por tipo neste mês"
      >
        {RECORD_TYPES.map((type) => (
          <li key={type}>
            <i data-tipo={type} />
            {RECORD_TYPE_NAMES[type]}
            <b>{daysOfType(type)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

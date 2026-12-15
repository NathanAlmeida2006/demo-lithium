import { FeatureHighlight } from "../../components/features/DemoHighlights.jsx";
import { useState } from "react";
import { getTypesDoneOnDay, getLastWeight } from "../../domain/indicators.js";
import { getLocalDate, getPeriodDays, getNoon } from "../../domain/calendar.js";
import { formatDate, formatNumber, getTypeIcon, buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Footer } from "../../components/ui/Footer.jsx";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { SegmentedControl } from "../../components/ui/SegmentedControl.jsx";
import { RecordList } from "../../components/features/RecordList.jsx";
import { Calendar } from "../../components/ui/Calendar.jsx";
import { PeriodSelector } from "../../components/ui/PeriodSelector.jsx";

/** @type {[import("../../domain/records.js").RecordType, string, string, string][]} */
const SHORTCUTS = [
  ["treino", "Treino", "Sua ficha, séries e cargas.", "Concluído"],
  ["sono", "Sono", "Horários e sensação ao acordar.", "Anotado hoje"],
  ["dieta", "Dieta", "Registre suas refeições.", "Anotado hoje"],
  ["peso", "Peso", "Anote seu peso corporal.", "Anotado hoje"],
];
/** @type {[string, string][]} */
const FILTERS = [
  ["todos", "Todos"],
  ["treino", "Treino"],
  ["dieta", "Dieta"],
  ["sono", "Sono"],
  ["peso", "Peso"],
];
/** @type {[string, string][]} */
const PERIODS = [
  ["todos", "Todo o histórico"],
  ["7", "Últimos 7 dias"],
  ["30", "Últimos 30 dias"],
];
const PAGE_SIZE = 20;

/**
 * O gesto vem primeiro e o histórico em seguida, na mesma língua de Hoje (cartaz, títulos de seção e listas de fios)
 * e da Semana da EU (a chave deslizante de filtro).
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {(type: string, id?: string) => void} props.onOpenRecord - Abre a anotação do tipo pedido.
 * @param {(record: import("../../domain/records.js").UserRecord) => void} props.onEdit - Abre um registro existente para editar.
 * @returns {import("react").JSX.Element} A tela Registro: o cartaz, as anotações do dia, o calendário e o histórico.
 */
export function RecordsScreen({ userData, onOpenRecord, onEdit }) {
  const [typeFilter, setTypeFilter] = useState("todos");
  const [days, setDays] = useState("todos");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const period = days === "todos" ? null : new Set(getPeriodDays(Number(days)));
  const records = userData.records.filter(
    (entry) =>
      (typeFilter === "todos" || entry.type === typeFilter) && (!period || period.has(entry.date)),
  );
  const isFiltered = typeFilter !== "todos" || days !== "todos";
  const clearFilters = () => {
    setTypeFilter("todos");
    setDays("todos");
    setLimit(PAGE_SIZE);
  };

  return (
    <div className="today-screen record-screen">
      <PosterPanel
        id="record-title"
        kicker={getNoon(getLocalDate()).toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        titleLines={["Registro"]}
        isTabEntry
        model="/models-3d/cross-low-poly.glb"
      />

      <div className="record-overview">
        <RecordShortcuts userData={userData} onOpenRecord={onOpenRecord} />

        <FeatureHighlight feature="checklist" />

        <section className="record-calendar" aria-labelledby="record-calendar-title">
          <header className="today-section-heading">
            <h2 id="record-calendar-title">Calendário</h2>
          </header>
          <Calendar userData={userData} />
        </section>

        <section className="record-history" aria-labelledby="record-history-title">
          <header className="today-section-heading">
            <h2 id="record-history-title">Histórico</h2>
            <p className="record-count" role="status">
              {`${records.length} ${records.length === 1 ? "registro" : "registros"}${limit < records.length ? ` · mostrando ${limit}` : ""}`}
            </p>
          </header>
          <p className="copy-secondary">Anotações não ficam salvas nessa demo.</p>
          <div className="record-controls">
            <SegmentedControl
              label="Filtrar registros"
              options={FILTERS}
              value={typeFilter}
              onChange={(value) => {
                setTypeFilter(value);
                setLimit(PAGE_SIZE);
              }}
            />
            <div className="record-toolbar">
              <PeriodSelector
                label="Período"
                value={days}
                onChange={(value) => {
                  setDays(value);
                  setLimit(PAGE_SIZE);
                }}
                options={PERIODS}
              />
              {isFiltered && (
                <button type="button" className="today-feed__link" onClick={clearFilters}>
                  Limpar filtros
                </button>
              )}
            </div>
          </div>
          <RecordList
            records={records}
            onEdit={onEdit}
            limit={limit}
            emptyText={
              userData.records.length
                ? "Nenhum registro com esses filtros."
                : "O seu histórico começa no primeiro registro."
            }
            emptyAction={
              isFiltered ? (
                <button type="button" className="button secondary" onClick={clearFilters}>
                  Ver todo o histórico
                  <Icon name="seta" />
                </button>
              ) : (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => onOpenRecord("treino")}
                >
                  Anotar um treino
                  <Icon name="seta" />
                </button>
              )
            }
          />
          <div className="today-section-action record-more">
            {records.length > limit && (
              <button
                type="button"
                className="today-feed__link"
                onClick={() => setLimit((value) => value + PAGE_SIZE)}
              >
                Mostrar mais registros
                <Icon name="mais" size={16} />
              </button>
            )}
            <a className="today-feed__link" href={buildLink("eu")}>
              Ver evolução em EU
              <Icon name="seta" size={16} />
            </a>
          </div>
        </section>
      </div>
      <Footer />
    </div>
  );
}

/**
 * Os quatro tipos que se anotam hoje, no formato das "Anotações do dia" da Hoje, com a dica do tipo embaixo do nome.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {(type: string, id?: string) => void} props.onOpenRecord - Abre a anotação do tipo pedido.
 * @returns {import("react").JSX.Element} A seção "Anotar hoje".
 */
function RecordShortcuts({ userData, onOpenRecord }) {
  const { records } = userData;
  const today = getLocalDate();
  const doneToday = getTypesDoneOnDay(records, today);
  const lastWeight = getLastWeight(records);
  const draft = records.find((entry) => entry.type === "treino" && entry.state === "draft");
  /**
   * @param {import("../../domain/records.js").RecordType} type
   * @param {string} description
   */
  const getHint = (type, description) => {
    if (type === "peso" && lastWeight)
      return "Último: " + formatNumber(lastWeight.kg, 1) + " kg em " + formatDate(lastWeight.date);
    return description;
  };
  // O treino aberto vem antes do "feito": quem tem rascunho retoma o treino em vez de abrir outro.
  const shortcuts = SHORTCUTS.map(([type, name, description, doneLabel]) => {
    const isInProgress = type === "treino" && Boolean(draft);
    const isDone = !isInProgress && doneToday.has(type);
    return {
      type,
      name,
      isInProgress,
      isLocked: type === "dieta" || type === "sono",
      isDone,
      openId: isInProgress ? draft?.id : undefined,
      hint: isInProgress ? "Retomar treino" : getHint(type, description),
      status:
        type === "dieta" || type === "sono"
          ? "No app completo"
          : isInProgress
            ? "Em andamento"
            : isDone
              ? doneLabel
              : "",
    };
  });
  const doneCount = shortcuts.filter(({ isDone }) => isDone).length;

  return (
    <section className="record-today" aria-labelledby="record-today-title">
      <header className="today-section-heading">
        <h2 id="record-today-title">Anotar hoje</h2>
        {doneCount > 0 && (
          <span className="today-records__summary">
            <Icon name="check" size={14} />
            {doneCount === 1 ? "1 tipo anotado" : `${doneCount} tipos anotados`}
          </span>
        )}
      </header>
      <ul className="today-records" role="list">
        {shortcuts.map((shortcut) => (
          <ShortcutRow key={shortcut.type} shortcut={shortcut} onOpenRecord={onOpenRecord} />
        ))}
      </ul>
    </section>
  );
}

/**
 * Uma linha de "Anotar hoje". O nome acessível é só o tipo; a dica e o estado entram como descrição.
 * @param {object} props
 * @param {{type: import("../../domain/records.js").RecordType, name: string, hint: string, status: string, isInProgress: boolean, isLocked: boolean, isDone: boolean, openId?: string}} props.shortcut - O tipo, a dica, o estado do dia e o treino a retomar.
 * @param {(type: string, id?: string) => void} props.onOpenRecord - Abre a anotação do tipo pedido.
 * @returns {import("react").JSX.Element} O item da lista com o botão do tipo.
 */
function ShortcutRow({
  shortcut: { type, name, hint, status, isInProgress, isLocked, isDone, openId },
  onOpenRecord,
}) {
  return (
    <li>
      <button
        type="button"
        className="today-record record-shortcut"
        data-state={isInProgress ? "active" : isDone ? "done" : undefined}
        aria-label={isLocked ? name + " (bloqueado)" : name}
        aria-describedby={"record-hint-" + type + (status ? " record-status-" + type : "")}
        onClick={() => onOpenRecord(type, openId)}
      >
        <span className="today-record__icon">
          <Icon name={getTypeIcon(type)} size={22} />
        </span>
        <span className="record-shortcut-copy">
          <span className="record-shortcut-line">
            <strong>{name}</strong>
            {status && (
              <span className="today-record__status" id={"record-status-" + type}>
                {status}
              </span>
            )}
          </span>
          <span className="record-shortcut-hint" id={"record-hint-" + type}>
            {hint}
          </span>
        </span>
        <Icon name={isLocked ? "cadeado" : isDone ? "check" : "seta"} size={17} />
      </button>
    </li>
  );
}

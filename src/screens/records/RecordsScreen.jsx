import { useState } from "react";
import { getTypesDoneOnDay, getLastWeight } from "../../domain/indicators.js";
import { getLocalDate, getPeriodDays, getNoon } from "../../domain/calendar.js";
import { formatDate, formatNumber, getTypeIcon, buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { RecordList } from "../../components/features/RecordList.jsx";
import { Calendar } from "../../components/ui/Calendar.jsx";
import { PeriodSelector } from "../../components/ui/PeriodSelector.jsx";
import { DotField } from "../../components/ui/DotField.jsx";
import { openPaywall } from "../../demo/paywall-store.ts";

/** @type {[import("../../domain/records.js").RecordType, string, string][]} */
const SHORTCUTS = [
  ["treino", "Treino", "Sua ficha, séries e cargas."],
  ["sono", "Noite", "Como foi o seu sono."],
  ["peso", "Peso", "Uma medida de cada vez."],
  ["dieta", "Dieta", "Registre suas refeições."],
];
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

/** O que é do app completo, com o que a trava abre.
 * @type {Record<string, "sleep"|"diet"|undefined>} */
const LOCKED_TYPES = { sono: "sleep", dieta: "diet" };

/**
 * O gesto vem primeiro e o histórico em seguida.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {(type: string) => void} props.onOpenRecord - Abre a anotação do tipo pedido.
 * @param {(record: object) => void} props.onEdit - Abre um registro existente para editar.
 * @returns {import("react").JSX.Element} A tela Registro: os atalhos do dia, o calendário e o histórico.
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
  const lastWeight = getLastWeight(userData.records);
  const today = getLocalDate();
  const doneToday = getTypesDoneOnDay(userData.records, today);
  const hasDraft = userData.records.some(
    (entry) => entry.type === "treino" && entry.state === "draft" && entry.date === today,
  );
  const isFiltered = typeFilter !== "todos" || days !== "todos";
  const clearFilters = () => {
    setTypeFilter("todos");
    setDays("todos");
    setLimit(PAGE_SIZE);
  };
  /**
   * @param {import("../../domain/records.js").RecordType} type
   * @param {string} description
   */
  const shortcutHint = (type, description) => {
    if (type === "peso" && lastWeight)
      return "Último: " + formatNumber(lastWeight.kg, 1) + " kg em " + formatDate(lastWeight.date);
    return description;
  };

  return (
    <div className="today-screen record-screen">
      <section className="record-startup" aria-labelledby="registro-titulo">
        <DotField variant="estelar" />
        <div className="record-envelope tab-entry">
          <header className="note-heading">
            <p className="overtitle">
              {getNoon(today).toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <h1 id="registro-titulo" tabIndex={-1}>
              Registro.
            </h1>
            <p className="copy-secondary">Nunca esqueça de anotar</p>
          </header>
          <div
            className="grid grid-cols-4 gap-3 mt-6 [@media(max-width:767px)]:grid-cols-2"
            role="group"
            aria-label="Anotar no seu dia"
          >
            {SHORTCUTS.map(([type, name, description]) => {
              const inProgress = type === "treino" && hasDraft;
              const lockedFeature = LOCKED_TYPES[type];
              return (
                <button
                  type="button"
                  className="record-action"
                  key={type}
                  data-tipo={type}
                  data-estado={inProgress ? "ongoing" : doneToday.has(type) ? "feito" : "vazio"}
                  data-travado={Boolean(lockedFeature) || undefined}
                  aria-label={lockedFeature ? name + " (bloqueado)" : name}
                  aria-describedby={"registro-dica-" + type}
                  onClick={() => (lockedFeature ? openPaywall(lockedFeature) : onOpenRecord(type))}
                >
                  <span className="record-action-top flex flex-wrap items-center justify-between gap-2 text-[12px] leading-[1.4] text-silver [@media(max-width:767px)]:[align-items:start]">
                    {lockedFeature ? (
                      <>
                        <span className="record-lock-state">Bloqueado</span>
                        <span className="record-lock-emblem">
                          <Icon name="cadeado" size={24} />
                        </span>
                      </>
                    ) : (
                      <>
                        <Icon name={getTypeIcon(type)} />
                        <span className="record-action-state">
                          {inProgress
                            ? "Em andamento"
                            : doneToday.has(type)
                              ? "Anotado hoje"
                              : "Anotar"}
                        </span>
                      </>
                    )}
                  </span>
                  <strong className="mt-5 uppercase [font:700_40px/1_var(--font-secondary)] [@media(max-width:767px)]:mt-3 [@media(max-width:767px)]:text-[30px]">
                    {name}
                  </strong>
                  <span
                    className="mt-3 mb-5 text-[11.55px] leading-[1.6] text-silver [@media(max-width:767px)]:mb-3 [@media(max-width:767px)]:text-[10.7px] [@media(max-width:767px)]:leading-[1.45]"
                    id={"registro-dica-" + type}
                  >
                    {shortcutHint(type, description)}
                  </span>
                  <span className="record-action-footer">
                    {lockedFeature
                      ? "Desbloquear"
                      : inProgress
                        ? "Continuar treino"
                        : "Anotar " + name.toLocaleLowerCase("pt-BR")}
                    <Icon name="seta" size={18} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="ruler-block record-calendar" aria-labelledby="registro-calendario-titulo">
        <DotField variant="estelar" />
        <div className="ruler-grid">
          <header className="ruler-head">
            <p className="overtitle">(mês a mês)</p>
            <h2 id="registro-calendario-titulo">Calendário</h2>
            <p className="record-intro">
              Cada marca é um registro, um por tipo anotado em cada dia.
            </p>
          </header>
          <div className="record-core">
            <Calendar userData={userData} />
          </div>
        </div>
      </section>

      <section className="ruler-block record-history" aria-labelledby="registro-historico-titulo">
        <DotField variant="estelar" />
        <div className="ruler-grid">
          <header className="ruler-head">
            <p className="overtitle">(dia após dia)</p>
            <h2 id="registro-historico-titulo">Histórico</h2>
            <p className="record-intro">
              O que aconteceu, do mais recente ao mais antigo. Você pode editar cada registro.
            </p>
            <a className="button-copy" href={buildLink("eu")}>
              Ver um exemplo de evolução
              <Icon name="seta" size={18} />
            </a>
          </header>
          <div className="record-core">
            <div className="record-tools grid gap-4">
              <PeriodSelector
                label="Período"
                value={days}
                onChange={(value) => {
                  setDays(value);
                  setLimit(PAGE_SIZE);
                }}
                options={PERIODS}
              />
              <div className="tabs-data" role="group" aria-label="Filtrar registros">
                {FILTERS.map(([id, name]) => (
                  <button
                    type="button"
                    data-travado={Boolean(LOCKED_TYPES[id]) || undefined}
                    aria-pressed={LOCKED_TYPES[id] ? undefined : typeFilter === id}
                    onClick={() => {
                      const lockedFeature = LOCKED_TYPES[id];
                      if (lockedFeature) return openPaywall(lockedFeature);
                      setTypeFilter(id);
                      setLimit(PAGE_SIZE);
                    }}
                    key={id}
                  >
                    {LOCKED_TYPES[id] && <Icon name="cadeado" size={14} />}
                    {name}
                    {LOCKED_TYPES[id] && <span className="sr-only"> (bloqueado)</span>}
                  </button>
                ))}
              </div>
              <div className="record-result flex items-center justify-between gap-3 min-h-target text-[13px] text-silver">
                <p role="status">
                  {records.length
                    ? `${records.length} ${records.length === 1 ? "registro" : "registros"}${limit < records.length ? ` · mostrando ${limit}` : ""}`
                    : "Seu histórico"}
                </p>
                {isFiltered && (
                  <button className="button-copy" onClick={clearFilters}>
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
                  <button className="button secondary" onClick={clearFilters}>
                    Ver todo o histórico
                    <Icon name="seta" />
                  </button>
                ) : (
                  <button className="button secondary" onClick={() => onOpenRecord("treino")}>
                    Anotar um treino
                    <Icon name="seta" />
                  </button>
                )
              }
            />
            {records.length > limit && (
              <button
                className="button secondary w-full mt-5"
                onClick={() => setLimit((value) => value + PAGE_SIZE)}
              >
                Mostrar mais registros
                <Icon name="mais" size={18} />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

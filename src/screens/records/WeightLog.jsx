import { parseDecimal } from "../../domain/numbers.js";
import { useState } from "react";
import { saveRecord } from "../../data/infra/repository.ts";
import { BODY_MEASURES, getLastWeight } from "../../domain/indicators.js";
import { getLocalDate, getLocalTimeZone } from "../../domain/calendar.js";
import { MIN_WEIGHT } from "../../domain/records.js";
import { NumberStepper } from "../../components/ui/NumberStepper.jsx";
import { FormField } from "../../components/ui/Dialog.jsx";
import { formatDate, formatNumber } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { useOperation } from "../../components/ui/useOperation.js";
import { LogHeader } from "../../components/ui/LogHeader.jsx";
import { DotField } from "../../components/ui/DotField.jsx";

import { Closing } from "./Closing.jsx";

const WEIGHT_STEP = 0.1;

/** @typedef {import("../../domain/records.js").BodyMeasures} BodyMeasures */
/** @typedef {import("../../domain/records.js").WeightRecord} WeightRecord */
/** @typedef {import("../../domain/records.js").UserRecord} UserRecord */
/** @typedef {import("../../domain/records.js").UserRecord & {revision: number}} StoredRecord */

/**
 * As medidas como o campo as mostra: número com vírgula, e vazio na que não foi medida.
 * @param {BodyMeasures|undefined} measures - Medidas gravadas no peso, quando há.
 */
const measuresText = (measures) =>
  Object.fromEntries(
    BODY_MEASURES.map(([field]) => [
      field,
      measures?.[field] != null ? String(measures[field]).replace(".", ",") : "",
    ]),
  );

/**
 * O peso com o último valor já no campo: teclado numérico para quem digita, `+` e `-` para quem não quer digitar. As
 * medidas do corpo vêm junto, recolhidas: opcionais, e gravadas no mesmo registro do peso.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor.
 * @param {string} [props.recordId] - Id do peso a editar; sem ele, um peso novo.
 * @param {string} props.day - Dia (AAAA-MM-DD) do peso novo.
 * @returns {import("react").JSX.Element} A tela de anotar o peso.
 */
export function WeightLog({ userData, recordId, day }) {
  const [newId] = useState(() => crypto.randomUUID());
  const record = /** @type {WeightRecord|undefined} */ (
    userData.records.find((entry) => entry.id === (recordId || newId))
  );
  // O registro que os campos estão editando: depois de salvar, os próximos toques seguem nele.
  const [base, setBase] = useState(/** @type {StoredRecord|undefined} */ (record));
  const previous = getLastWeight(userData.records);
  const [kg, setKg] = useState(() => (recordId ? record?.kg : previous?.kg) ?? null);
  const [measures, setMeasures] = useState(() => measuresText(record?.medidas));
  const [withMeasures, setWithMeasures] = useState(() => Boolean(record?.medidas));
  const { isBusy, error, setError, run } = useOperation();

  function handleSave() {
    // Medida em branco não foi medida; letra no campo não vira zero calado.
    const measurements = Object.fromEntries(
      BODY_MEASURES.map(([field]) => [field, parseDecimal(measures[field], null)]).filter(
        ([, value]) => value != null,
      ),
    );
    if (!Object.values(measurements).every(Number.isFinite)) {
      setError("As medidas vão em número, como 82 ou 36,5.");
      return;
    }
    run(async () => {
      const target = /** @type {WeightRecord} */ ({
        id: base?.id || newId,
        type: "peso",
        date: base?.date || day,
        note: base?.note || "",
        kg,
        timeZone: getLocalTimeZone(),
        ...(Object.keys(measurements).length && { medidas: measurements }),
      });
      const saved = await saveRecord(target);
      // O registro salvo vem do documento gravado, então traz a revisão.
      setBase(
        /** @type {StoredRecord|undefined} */ (
          saved.records.find((entry) => entry.id === target.id)
        ),
      );
    });
  }

  return (
    <section className="log register record-internal weight-internal">
      <LogHeader
        type="peso corporal"
        title={
          (record?.date || day) !== getLocalDate()
            ? "Seu peso de " + formatDate(record?.date || day) + "."
            : "Seu peso de hoje."
        }
        date={record?.date || day}
        description={
          previous
            ? "O campo abre no último peso que você anotou, de " +
              formatDate(previous.date) +
              ". Corrija o que mudou."
            : "Na demo, o peso fica só nesta aba."
        }
      />
      <DotField variant="estelar" />
      <div className="note-envelope note-grid">
        <aside className="note-context min-w-[0] [@media(max-width:999px)]:order-2 [@media(max-width:999px)]:[border-top:var(--thread)] [@media(max-width:999px)]:pt-5">
          <Icon name="alvo" size={28} />
          <h2>Uma medida de cada vez</h2>
          {previous && (
            <dl className="weight-previous [margin:var(--space-5)_0_0] py-5 [border-block:var(--thread)] [@media(max-width:639px)]:mt-4 [@media(max-width:639px)]:flex [@media(max-width:639px)]:flex-wrap [@media(max-width:639px)]:items-baseline [@media(max-width:639px)]:gap-x-3 [@media(max-width:639px)]:gap-y-2 [@media(max-width:639px)]:py-4">
              <dt>Último peso anotado</dt>
              <dd>
                {formatNumber(previous.kg, 1)} <span>kg</span>
              </dd>
              <dd className="copy-secondary">{formatDate(previous.date)}</dd>
            </dl>
          )}
          <p>No app completo, a aba EU acompanha a tendência do peso e das medidas.</p>
          <a className="button-copy" href="#/eu/corpo">
            Ver um exemplo
            <Icon name="seta" size={16} />
          </a>
        </aside>
        <div className="note-work min-w-[0]">
          <section className="note-role weight-measure" aria-label="Anotar peso corporal">
            <div className="log-settings register-weight">
              <NumberStepper
                label="Peso (kg)"
                value={kg}
                step={WEIGHT_STEP}
                min={MIN_WEIGHT}
                emptyText="kg"
                onAdjust={(delta) =>
                  setKg((current) =>
                    Math.max(MIN_WEIGHT, Math.round(((current ?? 0) + delta) * 10) / 10),
                  )
                }
                onType={(text) => {
                  const number = parseDecimal(text, null);
                  setKg(text.trim() === "" || !Number.isFinite(number) ? null : number);
                }}
              />
            </div>
            <p className="weight-instruction copy-secondary">
              Ajuste de 100 em 100 g ou toque no número para digitar.
            </p>
            <div className="register-setting weight-measures">
              <button
                className="button-copy"
                data-seta="nenhuma"
                aria-expanded={withMeasures}
                aria-controls="weight-measures"
                onClick={() => setWithMeasures(!withMeasures)}
              >
                Anotar medidas também<span aria-hidden="true">{withMeasures ? "−" : "+"}</span>
              </button>
              {withMeasures && (
                <div id="weight-measures" className="weight-measures-fields">
                  {BODY_MEASURES.map(([field, name]) => (
                    <FormField
                      key={field}
                      name={name + " (cm)"}
                      inputMode="decimal"
                      value={measures[field]}
                      onChange={
                        /** @type {import("react").ChangeEventHandler<HTMLInputElement>} */ (
                          (event) => setMeasures({ ...measures, [field]: event.target.value })
                        )
                      }
                    />
                  ))}
                  <p className="copy-secondary">
                    Com a fita, no mesmo lugar de sempre. Todas opcionais: anote só as que você
                    mede.
                  </p>
                </div>
              )}
            </div>
            <button
              className="button primary log-confirm"
              data-seta="nenhuma"
              disabled={isBusy || kg == null}
              onClick={handleSave}
            >
              <Icon name="salvo" />
              {isBusy ? "Salvando…" : "Salvar peso"}
            </button>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {record && (
              <p className="log-rest" role="status">
                <strong>Peso anotado.</strong>
                <span className="copy-secondary">
                  {formatNumber(record.kg, 1)} kg em {formatDate(record.date)}
                  {record.medidas &&
                    " · " +
                      Object.keys(record.medidas).length +
                      (Object.keys(record.medidas).length === 1 ? " medida" : " medidas")}
                </span>
              </p>
            )}
          </section>
          <Closing record={/** @type {StoredRecord|undefined} */ (record)} />
        </div>
      </div>
    </section>
  );
}

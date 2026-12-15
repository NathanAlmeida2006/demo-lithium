import { parseDecimal } from "../../domain/numbers.js";
import { useState } from "react";
import { saveRecord } from "../../data/infra/repository.ts";
import { BODY_MEASURES, filterByType, getLastWeight } from "../../domain/indicators.js";
import { getLocalDate, getLocalTimeZone } from "../../domain/calendar.js";
import { MIN_WEIGHT } from "../../domain/records.js";
import { NumberStepper } from "../../components/ui/NumberStepper.jsx";
import { FormField } from "../../components/ui/Dialog.jsx";
import { formatDate, formatDifference, formatNumber } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { useOperation } from "../../components/ui/useOperation.js";
import { LogHeader } from "../../components/ui/LogHeader.jsx";

import { Closing } from "./Closing.jsx";

const WEIGHT_STEP = 0.1;

/** @typedef {import("../../domain/records.js").BodyMeasures} BodyMeasures */
/** @typedef {import("../../domain/records.js").WeightRecord} WeightRecord */
/** @typedef {import("../../domain/records.js").UserRecord} UserRecord */
/** @typedef {import("../../data/infra/repository.ts").StoredRecord} StoredRecord */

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
  // A revisão pertence aos campos que abriram o formulário, não ao último aviso recebido de outra aba.
  const [base, setBase] = useState(/** @type {StoredRecord|undefined} */ (record));
  const [kg, setKg] = useState(
    () => (recordId ? record?.kg : getLastWeight(userData.records)?.kg) ?? null,
  );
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
      const saved = await saveRecord(target, base?.revision ?? null);
      // O registro salvo vem do documento gravado, então traz a revisão.
      setBase(
        /** @type {StoredRecord|undefined} */ (
          saved.records.find((entry) => entry.id === target.id)
        ),
      );
    });
  }

  const date = record?.date || day;
  const recent = filterByType(userData.records, "peso")
    .reverse()
    .filter(
      (entry) =>
        entry.id !== (recordId || newId) &&
        (entry.date < date ||
          (entry.date === date &&
            (!record?.createdAt || (entry.createdAt || "") <= record.createdAt))),
    )
    .sort(
      (left, right) =>
        right.date.localeCompare(left.date) ||
        (right.createdAt || "").localeCompare(left.createdAt || ""),
    )
    .slice(0, 3);
  const delta = kg != null ? formatDifference(kg, recent[0]?.kg, 1, " kg") : null;

  return (
    <section className="log-screen weight-internal">
      <LogHeader
        type="peso corporal"
        titleLines={date === getLocalDate() ? ["Peso"] : ["Peso", formatDate(date)]}
        date={date}
        model="/models-3d/profile-low-poly.glb"
      />
      <div className="record-overview">
        <div className="weight-dashboard">
          <section className="weight-measure" aria-labelledby="weight-measure-title">
            <h2 id="weight-measure-title">Pesagem</h2>
            <div className="register-weight">
              <NumberStepper
                label="Peso (kg)"
                value={kg}
                step={WEIGHT_STEP}
                min={MIN_WEIGHT}
                emptyText="—"
                formatValue={(value) => String(value).replace(".", ",")}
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
            <div className="weight-scale" aria-hidden="true">
              <div className="weight-ruler" data-filled={kg != null} />
              <div className="weight-ticks">
                <span>{kg == null ? "−1 kg" : formatNumber(kg - 1, 1) + " kg"}</span>
                <span>{kg == null ? "+1 kg" : formatNumber(kg + 1, 1) + " kg"}</span>
              </div>
            </div>
            <div className="weight-measures" data-aberto={withMeasures}>
              <button
                type="button"
                className="button-copy"
                data-seta="nenhuma"
                aria-expanded={withMeasures}
                aria-controls="weight-measures"
                onClick={() => setWithMeasures((open) => !open)}
              >
                Anotar medidas também <Icon name={withMeasures ? "menos" : "mais"} size={16} />
              </button>
              <div
                id="weight-measures"
                className="weight-measures-panel"
                inert={!withMeasures}
                aria-hidden={!withMeasures}
              >
                <div>
                  <div className="weight-measures-fields">
                    {BODY_MEASURES.map(([field, name]) => (
                      <FormField
                        key={field}
                        name={name + " (cm)"}
                        inputMode="decimal"
                        value={measures[field]}
                        onChange={(event) =>
                          setMeasures({ ...measures, [field]: event.target.value })
                        }
                      />
                    ))}
                    <p className="copy-secondary">Todas as medidas são opcionais.</p>
                  </div>
                </div>
              </div>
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
              <div className="weight-feedback log-rest" role="status">
                <Icon name="check" size={19} />
                <div>
                  <strong>Peso anotado.</strong>
                  <p>
                    {formatNumber(record.kg, 1)} kg em {formatDate(record.date)}
                    {record.medidas &&
                      " · " +
                        Object.keys(record.medidas).length +
                        (Object.keys(record.medidas).length === 1 ? " medida" : " medidas")}
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="weight-history" aria-labelledby="weight-history-title">
            <h2 id="weight-history-title">Últimas pesagens</h2>
            {recent.length ? (
              <>
                {delta && (
                  <p className="weight-delta">
                    <strong>{delta.sign === "=" ? "Mesmo peso" : delta.text}</strong>
                    <span>Em relação à pesagem anterior</span>
                  </p>
                )}
                <ul>
                  {recent.map((entry) => (
                    <li key={entry.id}>
                      <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                      <strong>
                        {formatNumber(entry.kg, 1)} <small>kg</small>
                      </strong>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="copy-secondary">Ainda não há pesagens anteriores.</p>
            )}
            <a className="button-copy" href="#/eu/corpo">
              Ver evolução
              <Icon name="seta" size={16} />
            </a>
          </section>
        </div>
        <Closing record={/** @type {StoredRecord|undefined} */ (record)} />
      </div>
    </section>
  );
}

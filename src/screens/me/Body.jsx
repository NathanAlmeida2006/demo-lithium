import { useMemo } from "react";
import { getWeightCurve, getBodyMeasures, getPersonalRecords } from "../../domain/indicators.js";
import { formatDifference, formatDate, formatNumber } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { LockedButton } from "../../demo/LockedButton.tsx";

/**
 * @param {{load: number|null, reps: number}} series - Série do recorde.
 * @param {string} unit - Unidade do exercício (`s` para tempo).
 */
const formatRecordSeries = (series, unit) =>
  series.load != null
    ? formatNumber(series.load, 1) + " kg × " + series.reps
    : series.reps + (unit === "s" ? " s" : " repetições");

/**
 * O melhor de cada exercício. A régua é o passado do próprio leitor: "Recorde novo" é o que ele bateu nos
 * últimos 7 dias.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor; os registros de treino vêm dele.
 * @returns {import("react").JSX.Element} O pódio dos recordes, ou o aviso de que ainda não há recorde.
 */
export function PersonalRecords({ userData }) {
  const records = useMemo(() => getPersonalRecords(userData.records), [userData.records]);
  if (!records.length)
    return (
      <section className="panel recordes">
        <div className="section-head">
          <h2>Recordes pessoais</h2>
          <Icon name="medalha" />
        </div>
        <p className="copy-secondary">
          O seu melhor em cada exercício aparece aqui a partir do primeiro treino concluído.
        </p>
      </section>
    );

  // Só o pódio: as três maiores cargas. Sem carga (peso do corpo), a conta é por repetição e vai atrás.
  const podium = [...records]
    .sort((left, right) => (right.load ?? -1) - (left.load ?? -1) || right.reps - left.reps)
    .slice(0, 3);
  const maxLoad = Math.max(...podium.map((record) => record.load ?? 0), 1);

  return (
    <section className="panel recordes">
      <div className="section-head">
        <h2>Recordes pessoais</h2>
        <Icon name="medalha" />
      </div>
      <ol className="podium mt-4 mb-0 p-0 list-none grid gap-3">
        {podium.map((record, i) => (
          <li key={record.name} data-posicao={i + 1}>
            <span className="podium-position" aria-hidden="true">
              {i + 1}
            </span>
            <div className="grid gap-1 justify-items-start min-w-0">
              <strong className="[font:700_16px/1.1_var(--font-secondary)] uppercase">
                {record.name}
              </strong>
              {record.isNew && (
                <span className="tag-number" data-estado="recorde">
                  Recorde novo
                </span>
              )}
              <span className="copy-secondary">
                {formatDate(record.date)}
                {record.before && " · antes, " + formatRecordSeries(record.before, record.unit)}
              </span>
            </div>
            <span className="value-number">
              {record.load != null ? (
                <>
                  {formatNumber(record.load, 1)}
                  <small> kg × {record.reps}</small>
                </>
              ) : (
                <>
                  {record.reps}
                  <small> {record.unit === "s" ? "s" : "repetições"}</small>
                </>
              )}
            </span>
            <span
              className="podium-bar"
              aria-hidden="true"
              style={
                /** @type {import("react").CSSProperties} */ ({
                  "--part": record.load != null ? record.load / maxLoad : 0,
                })
              }
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * O corpo contra ele mesmo: o peso de cada semana (o registro 02 da Hipertrofia, que serve à Dieta), as medidas
 * anotadas com ele e a foto do mês (o registro 03). Sem régua de ninguém.
 * @param {object} props
 * @param {import("../../domain/records.js").UserData} props.userData - Documento do leitor; os registros de peso e de medida vêm dele.
 * @returns {import("react").JSX.Element} A curva do peso, as medidas e a foto do mês.
 */
export function Body({ userData }) {
  const weightCurve = useMemo(() => getWeightCurve(userData.records), [userData.records]);
  const measures = useMemo(() => getBodyMeasures(userData.records), [userData.records]);
  // Só as semanas com pesagem: o filtro acima tira o null de `average`, que o TypeScript não vê.
  const weighed = /** @type {Array<{begin: string, average: number}>} */ (
    weightCurve.filter((week) => week.average != null)
  );
  const delta =
    weighed.length > 1
      ? formatDifference(
          /** @type {{average: number}} */ (weighed.at(-1)).average,
          weighed[0].average,
          1,
          " kg",
        )
      : null;

  return (
    <>
      <section className="panel body-weight">
        <div className="section-head">
          <h2>Peso corporal</h2>
          <Icon name="alvo" />
        </div>
        {weighed.length ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 mt-4">
              <strong className="weight-current">
                {formatNumber(/** @type {{average: number}} */ (weighed.at(-1)).average, 1)}
                <small className="text-silver text-[.32em] font-[700]"> kg</small>
              </strong>
              {delta && (
                <span className="measure-delta" data-sinal={delta.sign}>
                  <span aria-hidden="true">{delta.sign} </span>
                  {delta.text} desde {formatNumber(weighed[0].average, 1)} kg
                </span>
              )}
            </div>
            {weighed.length > 1 && (
              <ul className="weight-extremes" aria-label="Resumo das pesagens">
                <li>
                  <span>Mais leve</span>
                  <b>
                    {formatNumber(Math.min(...weighed.map((week) => week.average)), 1)}
                    <small> kg</small>
                  </b>
                </li>
                <li>
                  <span>Mais pesado</span>
                  <b>
                    {formatNumber(Math.max(...weighed.map((week) => week.average)), 1)}
                    <small> kg</small>
                  </b>
                </li>
                <li>
                  <span>Semanas pesadas</span>
                  <b>{weighed.length}</b>
                </li>
              </ul>
            )}
            {weighed.length > 1 && (
              <Chart
                points={weightCurve.map((week) => week.average)}
                available={weighed.map((week) => week.average)}
                periods={weightCurve.map((week) => week.begin)}
                isNearMin
                label={
                  "Peso por semana: " +
                  weighed.length +
                  " semanas com pesagem. Lacuna é semana sem pesagem."
                }
              />
            )}
          </>
        ) : (
          <p className="copy-secondary">
            A curva do seu peso começa na primeira pesagem. Uma por semana basta.
          </p>
        )}
      </section>
      <section className="panel body-measures">
        <div className="section-head">
          <h2>Medidas</h2>
          <Icon name="alvo" />
        </div>
        {measures.length > 0 && (
          <ul className="weight-extremes measures-grid">
            {measures.map((measure) => {
              const measureDelta =
                measure.times > 1
                  ? formatDifference(measure.last.value, measure.first.value, 1, " cm")
                  : null;
              return (
                <li key={measure.field}>
                  <span>{measure.name}</span>
                  <b>
                    {formatNumber(measure.last.value, 1)}
                    <small> cm</small>
                  </b>
                  {measureDelta && (
                    <span className="measure-delta" data-sinal={measureDelta.sign}>
                      <span aria-hidden="true">{measureDelta.sign} </span>
                      {measureDelta.text}
                    </span>
                  )}
                  <span>
                    {measure.times > 1
                      ? formatDate(measure.first.date) + " → " + formatDate(measure.last.date)
                      : formatDate(measure.last.date)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <MonthPhotos />
    </>
  );
}

/** A foto do mês é do app completo: aqui, só o espaço dela, com cadeado. */
function MonthPhotos() {
  return (
    <section className="panel body-photos">
      <div className="section-head">
        <h2>Foto do mês</h2>
        <Icon name="imagem" />
      </div>
      <p className="copy-secondary">Uma foto por mês, para comparar com as anteriores.</p>
      <LockedButton feature="profile" className="button secondary mt-5">
        Foto do mês no app completo
      </LockedButton>
    </section>
  );
}

// A área de desenho do SVG (viewBox 600 × 190): margem para a escala à esquerda e para as datas embaixo.
const CHART_AREA = { esquerda: 34, direita: 580, largura: 532, base: 156, altura: 125 };

/** Quebra a série onde falta registro: a lacuna aparece como lacuna, não como linha inventada. */
/**
 * @param {Array<number|null>} points - Valor de cada semana, ou null sem pesagem.
 * @param {(i: number) => number} x - Posição horizontal da semana.
 * @param {(value: number) => number} y - Posição vertical do valor.
 */
function splitContinuous(points, x, y) {
  /** @type {Array<Array<[number, number]>>} */
  const segments = [];
  /** @type {Array<[number, number]>} */
  let current = [];
  points.forEach((value, i) => {
    if (value == null) {
      if (current.length) segments.push(current);
      current = [];
    } else current.push([x(i), y(value)]);
  });
  if (current.length) segments.push(current);
  return segments;
}

/**
 * `isNearMin`: a escala parte de perto do menor valor, e não do zero. O peso anda em gramas perto de um número alto, e
 * numa escala do zero a tendência ficaria reta.
 */
/**
 * @param {object} props
 * @param {Array<number|null>} props.points - Valor de cada semana, ou null sem pesagem.
 * @param {number[]} props.available - Só os valores pesados, para a escala.
 * @param {string[]} props.periods - Início de cada semana, para as datas.
 * @param {boolean} [props.isNearMin=false] - Escala parte de perto do menor valor.
 * @param {string} props.label - Texto alternativo do gráfico.
 */
function Chart({ points, available, periods, isNearMin = false, label }) {
  const days = periods.length;
  const scaleMin = isNearMin ? Math.floor(Math.min(...available)) - 1 : 0;
  const scaleMax = isNearMin
    ? Math.ceil(Math.max(...available)) + 1
    : Math.max(1, ...available) * 1.15;
  /** @param {number} i */
  const x = (i) => CHART_AREA.esquerda + i * (CHART_AREA.largura / Math.max(1, days - 1));
  /** @param {number} value */
  const y = (value) =>
    CHART_AREA.base - ((value - scaleMin) / (scaleMax - scaleMin)) * CHART_AREA.altura;
  // findLastIndex é ES2023; o lib do jsconfig não o declara, então a cast descreve o método que o navegador tem.
  const lastIndex =
    /** @type {{findLastIndex: (test: (point: number|null) => boolean) => number}} */ (
      /** @type {unknown} */ (points)
    ).findLastIndex((point) => point != null);
  const dateMarks = [...new Set([0, Math.floor((days - 1) / 2), days - 1])];

  return (
    <svg className="chart" viewBox="0 0 600 190" role="img" aria-label={label}>
      {[0, 0.5, 1]
        .map((fraction) => scaleMin + (scaleMax - scaleMin) * fraction)
        .map((value) => (
          <g key={value}>
            <line
              x1={CHART_AREA.esquerda}
              x2={CHART_AREA.direita}
              y1={y(value)}
              y2={y(value)}
              className="chart-grid"
            />
            <text x="0" y={y(value) + 4}>
              {formatNumber(value, 1)}
            </text>
          </g>
        ))}
      {splitContinuous(points, x, y).map((segment, i) => (
        <polygon
          key={"a" + i}
          className="chart-area"
          points={[
            [segment[0][0], CHART_AREA.base],
            ...segment,
            [/** @type {[number, number]} */ (segment.at(-1))[0], CHART_AREA.base],
          ]
            .map((point) => point.join(","))
            .join(" ")}
        />
      ))}
      {splitContinuous(points, x, y).map((segment, i) => (
        <polyline
          key={i}
          className="chart-line"
          points={segment.map((point) => point.join(",")).join(" ")}
          fill="none"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      ))}
      {points.map((point, i) =>
        point == null ? null : (
          <circle
            key={i}
            cx={x(i)}
            cy={y(point)}
            r={i === lastIndex ? 6 : 3.5}
            className={i === lastIndex ? "chart-now" : undefined}
          >
            <title>{periods[i] + ": " + formatNumber(point, 1)}</title>
          </circle>
        ),
      )}
      {dateMarks.map((i) => (
        <text key={i} x={x(i)} y="183" textAnchor="middle">
          {periods[i].slice(8) + "/" + periods[i].slice(5, 7)}
        </text>
      ))}
    </svg>
  );
}

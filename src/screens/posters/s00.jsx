import { Impact, Numbers } from "./pieces.jsx";
import { OPENING_COPY, OPENING_NOTICE_TITLE, OPENING_TITLE } from "./opening.js";

/**
 * A sessão 00, a Abertura, tem 7 páginas editoriais. O aviso de saúde mantém as 13 condições e os 10 sinais de parada.
 */
const CONDITIONS = {
  highBloodPressure: "hipertensão",
  diabetes: "diabetes",
  kidneyDisease: "doença renal",
  liverDisease: "doença hepática",
  cardiacDisease: "doença cardíaca ou arritmia",
  pregnancy: "gestação, pós-parto ou amamentação",
  eatingDisorder: "histórico de transtorno alimentar",
  medication: "uso contínuo de qualquer medicação",
  foodAllergy: "alergia ou intolerância alimentar",
  surgery: "cirurgia nos últimos seis meses",
  injury: "lesão osteomuscular",
  respiratoryDisease: "doença respiratória",
  sleepDisorder: "distúrbio do sono já diagnosticado",
};
const CONDITION_GROUPS = [
  [
    {
      title: "Pressão, coração e metabolismo",
      items: [CONDITIONS.highBloodPressure, CONDITIONS.cardiacDisease, CONDITIONS.diabetes],
    },
    {
      title: "Rins, fígado, respiração e sono",
      items: [
        CONDITIONS.kidneyDisease,
        CONDITIONS.liverDisease,
        CONDITIONS.respiratoryDisease,
        CONDITIONS.sleepDisorder,
      ],
    },
  ],
  [
    {
      title: "Alimentação e medicação",
      items: [CONDITIONS.eatingDisorder, CONDITIONS.foodAllergy, CONDITIONS.medication],
    },
    {
      title: "Gestação e recuperação",
      items: [CONDITIONS.pregnancy, CONDITIONS.surgery, CONDITIONS.injury],
    },
  ],
];
const SIGNS = {
  chestPain: "dor no peito",
  shortnessOfBreath: "falta de ar desproporcional",
  dizziness: "tontura",
  fainting: "desmaio ou quase-desmaio",
  palpitations: "palpitação",
  jointPain: "dor articular por mais de uma semana",
  worseningPain: "dor que piora a cada sessão",
  darkUrine: "urina muito escura após treino",
  fever: "febre",
  newSymptom: "sintoma novo sem explicação",
};
const STOP_GROUPS = [
  [
    {
      title: "Peito, respiração e batimentos",
      items: [SIGNS.chestPain, SIGNS.shortnessOfBreath, SIGNS.palpitations],
    },
    { title: "Tontura e desmaio", items: [SIGNS.dizziness, SIGNS.fainting] },
  ],
  [
    { title: "Dor persistente ou crescente", items: [SIGNS.jointPain, SIGNS.worseningPain] },
    { title: "Outros sinais", items: [SIGNS.darkUrine, SIGNS.fever, SIGNS.newSymptom] },
  ],
];
const FOR_SAFETY = [
  "Preparação esportiva de competição",
  "Tratamento clínico sem liberação da equipe",
  "Transtorno alimentar, atual ou passado",
  "Emagrecimento rápido ou prazo marcado",
];
const FOR_DESIGN = [
  "Já treina ou segue dieta há mais de seis meses",
  "Quer um plano feito para o seu caso",
  "Quer escolher entre variações e cardápios",
  "Procura suplemento, “hack” ou atalho",
];
const NUMBERS = [
  ["3", "treinos por semana"],
  ["60–75", "minutos cada um"],
  ["12", "semanas"],
  ["1", "regra de progressão"],
];

const EDUCATIONAL_SCOPE =
  "Este material é educacional. Não é consulta, diagnóstico nem prescrição, e não substitui o acompanhamento de profissionais de saúde.";
const PROFESSIONAL_SCOPE =
  "Prescrever dieta é atribuição privativa do nutricionista (Lei nº 8.234/1991), e prescrever exercício é do profissional de educação física (Lei nº 9.696/1998). Nenhum dos autores exerce essas profissões, e nada aqui foi escrito para o seu caso individual.";
const ADULTS_ONLY = "Só para maiores de 18 anos.";
const AGE_GUIDANCE =
  "Abaixo disso, treino, dieta e sono pedem acompanhamento profissional direto, porque envolvem crescimento em curso.";

/** @typedef {{title: string, items: string[]}} NoticeGroup */

/**
 * @param {NoticeGroup} group
 * @param {string} [listClass]
 */
function renderNoticeGroup({ title, items }, listClass = "px-4 mt-2 text-normal") {
  return (
    <section key={title} className="[border-top:var(--thread)] pt-3">
      <h3 className="text-bone">{title}</h3>
      <ul className={listClass}>
        {items.map((item) => (
          <li key={item} className="text-silver text-[80%]">
            {item.charAt(0).toLocaleUpperCase("pt-BR") + item.slice(1)}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Monta as fileiras separadamente para permitir continuação em telas mais baixas.
 * @param {NoticeGroup[][]} rows
 */
function renderNoticeGroups(rows) {
  return rows.map((row) => (
    <div key={row[0].title} className="grid gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-6">
      {row.map((group) => renderNoticeGroup(group))}
    </div>
  ));
}

/**
 * Os avisos têm a mesma composição nas duas trilhas, com as orientações de cada contexto.
 * @param {"hipertrofia"|"dieta"} pillar
 * @returns {import("react").JSX.Element[]}
 */
export function healthNotice(pillar) {
  const isDiet = pillar === "dieta";

  return [
    <>
      <h2 className={OPENING_NOTICE_TITLE}>
        Antes de começar, <span className="mt-2 block">leia esta tela inteira</span>
      </h2>
      <p className={OPENING_COPY}>{EDUCATIONAL_SCOPE}</p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-6">
        <p className={OPENING_COPY}>{PROFESSIONAL_SCOPE}</p>
        <p className={OPENING_COPY}>
          <strong>{ADULTS_ONLY}</strong> {AGE_GUIDANCE}
        </p>
      </div>
    </>,
    <>
      <h2 className={OPENING_NOTICE_TITLE}>Médico primeiro</h2>
      <p className={OPENING_COPY}>
        {isDiet ? (
          <>
            Antes de iniciar, se você se enquadra em qualquer item desta lista.{" "}
            <strong>Ela não é exaustiva: na dúvida, procure avaliação.</strong>
          </>
        ) : (
          "Se alguma destas situações se aplica a você, procure avaliação médica antes de começar. A lista não cobre todos os casos. Na dúvida, procure orientação."
        )}
      </p>
      {renderNoticeGroups(CONDITION_GROUPS)}
    </>,
    <>
      <h2 className={OPENING_NOTICE_TITLE}>
        <span style={{ color: isDiet ? "var(--pest)" : "var(--accent-interface)" }}>
          {isDiet ? "Interrompa" : "Pare o treino"}
        </span>
      </h2>
      <p className={OPENING_COPY}>
        {isDiet
          ? "Interrompa e procure atendimento se aparecer algum destes sinais."
          : "Interrompa o treino e procure atendimento se aparecer algum destes sinais."}
      </p>
      {renderNoticeGroups(STOP_GROUPS)}
      {isDiet && (
        <p className="text-normal text-silver">
          Interromper não é desistir. É a única decisão que preserva a possibilidade de continuar.
        </p>
      )}
    </>,
    <>
      <h2 className={OPENING_NOTICE_TITLE}>Para quem não é</h2>
      <p className={OPENING_COPY}>
        {isDiet
          ? "Escrito para quem tem 18 a 25 anos, começa do zero, com pouco dinheiro e pouco tempo, e quer um caminho único."
          : "O protocolo foi feito para pessoas de 18 a 25 anos que estão começando do zero, têm pouco tempo e dinheiro e preferem seguir um plano único."}
      </p>
      {[
        { title: "Por segurança", items: FOR_SAFETY },
        { title: isDiet ? "Por desenho" : "Pelo formato do programa", items: FOR_DESIGN },
      ].map((group) =>
        renderNoticeGroup(
          group,
          "px-4 mt-2 text-normal grid gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-4",
        ),
      )}
    </>,
  ];
}

/** @returns {import("react").JSX.Element[]} As páginas da Abertura, na ordem de leitura. */
export const buildPages = () => [
  ...healthNotice("hipertrofia"),
  <Impact isLeft shouldType>
    O banho tomado, o quarto meio escuro, e o espelho te pega de surpresa: a pose discreta, o
    ângulo, o braço cruzado na foto do grupo.
  </Impact>,
  <Impact isLeft shouldType>
    Querer estética não é vaidade fútil. É se olhar no espelho sem negociar o ângulo, vestir a
    camiseta que hoje fica no armário, entrar na praia sem ensaiar postura.
  </Impact>,
  <>
    <h2 className={OPENING_TITLE + " text-justify"}>
      Você não tem genética ruim.{" "}
      <span style={{ color: "var(--crimson)" }}>Você não tem um sistema.</span>
    </h2>
    <Numbers>
      {NUMBERS.map(([number, label]) => (
        <div key={label} className="[border-top:var(--thread)] pt-3">
          <dt className="text-normal">
            <span className="stat block">{number}</span>
          </dt>
          <dd className="text-silver text-[80%]">{label}</dd>
        </div>
      ))}
    </Numbers>
    <p className={OPENING_COPY}>
      O programa inclui um plano para retomar os treinos quando a rotina sair do previsto.{" "}
      <span style={{ color: "var(--danger)" }}>Seu arco de treinamento começa na sessão 1.</span>
    </p>
  </>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "estelar",
  3: "estelar",
  4: "estelar",
  5: "capa",
  6: "capa",
  7: "capa",
};

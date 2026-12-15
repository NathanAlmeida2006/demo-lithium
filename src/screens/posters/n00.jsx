import { Cards, Impact, Numbers } from "./pieces.jsx";
import { OPENING_COPY, OPENING_NOTICE_TITLE, OPENING_TITLE } from "./opening.js";

const SIGNS = [
  "Insônia persistente",
  "Ronco alto com pausas na respiração",
  "Sonolência diurna incapacitante",
  "Sono não reparador apesar de horas suficientes",
];
const NUMBERS = [
  ["7/10", "brasileiros da sua idade relatam dormir mal (dado de imprensa)."],
  ["2/3", "entre universitários, os estudos encontram até dois em cada três."],
];
/** @type {Array<[string, string, (string)?, (string)?]>} */
const ONLY_ONE_PROTOCOL = [
  ["Um fim", "Isto tem fim.", "", "O feed foi desenhado para não ter fim."],
  [
    "Permanência",
    "A Âncora vai estar no mesmo horário no mês que vem.",
    "",
    "Conteúdo de sono no feed troca de moda toda semana.",
  ],
  [
    "A sexta-feira",
    "Você pode virar a noite no sábado, com teto e regra de volta, na sessão 6. É isso que faz o resto durar.",
    "",
    "Nenhum vídeo de “higiene do sono” ganha visualização dizendo isso.",
  ],
];

/**
 * As páginas do cartaz, na ordem de leitura. Não usam parâmetros: o `SessionScreen` passa `goTo` e `pillar`, que esta página ignora.
 * @returns {import("react").JSX.Element[]} Uma peça por página do cartaz, na ordem.
 */
export const buildPages = () => [
  <>
    <h2 className={OPENING_NOTICE_TITLE}>A hora invisível</h2>
    <p className={OPENING_COPY}>Uma da manhã. Você conhece essa hora.</p>
    <p className={OPENING_COPY}>
      A call acabou, o jogo fechou, e você foi para a cama. Só que não foi, ainda não: está ali há
      uns quarenta minutos, polegar no automático, vendo edits de treino. O algoritmo sabe
      exatamente o que você quer ser.
    </p>
    <p className={OPENING_COPY}>
      Você acorda às nove e pouco com a sensação de quem não dormiu, se arrasta pela manhã e ainda
      se cobra: “dormi demais de novo”.
    </p>
  </>,
  <Impact isLeft shouldType>
    Se as suas noites são bagunçadas, você não é o problema. Você é a estatística.
  </Impact>,
  <>
    <h2 className={OPENING_TITLE}>A estatística</h2>
    <Numbers>
      {NUMBERS.map(([number, label]) => (
        <div key={number} className="[border-top:var(--thread)] pt-3">
          <dt className="text-normal">
            <span className="stat block">{number}</span>
          </dt>
          <dd className="text-normal text-silver">{label}</dd>
        </div>
      ))}
    </Numbers>
    <p className="text-normal text-silver">
      É uma epidemia geracional, e ela tem protocolo. O seu começa hoje à noite, sem comprar nada.
    </p>
  </>,
  <Impact isLeft shouldType>
    Você não vai encontrar a solução para o seu sono no lugar onde ele está sendo gasto: à
    meia-noite e meia, rolando mais um vídeo.
  </Impact>,
  <>
    <h2 className={OPENING_NOTICE_TITLE}>Só o protocolo</h2>
    <Cards items={ONLY_ONE_PROTOCOL} isOpening />
  </>,
  <>
    <h2 className={OPENING_NOTICE_TITLE}>
      <span style={{ color: "var(--vigil)" }}>Quando é médico</span>
    </h2>
    <p className={OPENING_COPY}>
      As orientações deste protocolo são de higiene do sono, não tratamento. Estes sinais pedem
      avaliação médica: nenhuma rotina caseira resolve isso.
    </p>
    <div className="[border-top:var(--thread)] pt-3">
      <ul className="px-4 text-normal text-silver grid gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-4">
        {SIGNS.map((sign) => (
          <li key={sign}>{sign}</li>
        ))}
      </ul>
    </div>
  </>,
  <>
    <p className={OPENING_COPY}>
      Todo mundo disputando os detalhes de dezesseis horas do dia. Ninguém olhando para as outras:
    </p>
    <p className="cz-word" style={{ color: "var(--vigil)" }}>
      Oito
    </p>
    <p className={OPENING_COPY}>
      horas em que o corpo monta o que o treino encomendou, a fome do dia seguinte é regulada e o
      treino de ontem vira o ombro de amanhã.
    </p>
  </>,
  <Impact isLeft shouldType>
    O sono é a vantagem desleal que ninguém do seu grupo está usando. Eles contam grama de proteína
    e dormem de qualquer jeito.
  </Impact>,
  <Impact isLeft shouldType>
    A estética que você persegue de olhos abertos se constrói de olhos fechados.
  </Impact>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "capa",
  3: "estelar",
  4: "capa",
  5: "estelar",
  6: "estelar",
  7: "estelar",
  8: "capa",
  9: "capa",
};

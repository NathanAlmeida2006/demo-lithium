import {
  Cards,
  Sheet,
  Impact,
  Lead,
  Headline,
  Note,
  BigWord,
  Paragraph,
  Heading,
} from "./pieces.jsx";

/**
 * A Abertura do Cuidado com o Sono, em 9 páginas (23/10/2026): a uma da manhã, a estatística, o feed, o aviso de que o protocolo é higiene do sono e não tratamento (os
 * quatro sinais de procurar um médico, inteiros), as oito horas e a tese do volume. O Fast travel e o "Como usar" ficam no Kit. Os números de fonte saem das páginas.
 */
const SIGNS = [
  "Insônia persistente",
  "Ronco alto com pausas na respiração",
  "Sonolência diurna incapacitante",
  "Sono não reparador apesar de horas suficientes",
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
    <Headline>A hora invisível</Headline>
    <Lead>Uma da manhã. Você conhece essa hora.</Lead>
    <p className="cz-initial">
      A call acabou, o jogo fechou, e você foi para a cama. Só que não foi, ainda não: está ali há
      uns quarenta minutos, polegar no automático, vendo edits de treino. O algoritmo sabe
      exatamente o que você quer ser.
    </p>
    <p className="cz-wide">
      Você acorda às nove e pouco com a sensação de quem não dormiu, se arrasta pela manhã e ainda
      se cobra: “dormi demais de novo”.
    </p>
  </>,
  <Impact>Se as suas noites são bagunçadas, você não é o problema. Você é a estatística.</Impact>,
  <>
    <Heading>A estatística</Heading>
    <dl className="cz-data">
      <div>
        <dt>7/10</dt>
        <dd>brasileiros da sua idade relatam dormir mal (dado de imprensa).</dd>
      </div>
      <div>
        <dt>2/3</dt>
        <dd>entre universitários, os estudos encontram até dois em cada três.</dd>
      </div>
    </dl>
    <Note>
      É uma epidemia geracional, e ela tem protocolo. O seu começa hoje à noite, sem comprar nada.
    </Note>
  </>,
  <Impact>
    Você não vai encontrar a solução para o seu sono no lugar onde ele está sendo gasto: à
    meia-noite e meia, rolando mais um vídeo.
  </Impact>,
  <>
    <Heading>Só o protocolo</Heading>
    <Cards items={ONLY_ONE_PROTOCOL} />
  </>,
  <>
    <Heading>Quando é médico</Heading>
    <Lead>
      As orientações deste protocolo são de higiene do sono, não tratamento. Estes sinais pedem
      avaliação médica: nenhuma rotina caseira resolve isso.
    </Lead>
    <Sheet items={SIGNS} tone="alerta" />
  </>,
  <>
    <Lead>
      Todo mundo disputando os detalhes de dezesseis horas do dia. Ninguém olhando para as outras:
    </Lead>
    <BigWord>Oito</BigWord>
    <Paragraph>
      horas em que o corpo monta o que o treino encomendou, a fome do dia seguinte é regulada e o
      treino de ontem vira o ombro de amanhã.
    </Paragraph>
  </>,
  <Impact>
    O sono é a vantagem desleal que ninguém do seu grupo está usando. Eles contam grama de proteína
    e dormem de qualquer jeito.
  </Impact>,
  <Impact>A estética que você persegue de olhos abertos se constrói de olhos fechados.</Impact>,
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

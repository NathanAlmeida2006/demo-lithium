import { Sheet, Impact, Lead, Headline, Numbers, BigWord, Paragraph, Heading } from "./pieces.jsx";

/**
 * A sessão 00, a Abertura, em 9 páginas (22/10/2026). O aviso de saúde não é resumido: as 13 condições e os 10 sinais de
 * parada estão inteiros. O resto é a nata: para quem é, por que um protocolo, o espelho e a promessa.
 */
const CONDITIONS = [
  "hipertensão",
  "diabetes",
  "doença renal",
  "doença hepática",
  "doença cardíaca ou arritmia",
  "gestação, pós-parto ou amamentação",
  "histórico de transtorno alimentar",
  "uso contínuo de qualquer medicação",
  "alergia ou intolerância alimentar",
  "cirurgia nos últimos seis meses",
  "lesão osteomuscular",
  "doença respiratória",
  "distúrbio do sono já diagnosticado",
];
const SIGNS = [
  "dor no peito",
  "falta de ar desproporcional",
  "tontura",
  "desmaio ou quase-desmaio",
  "palpitação",
  "dor articular por mais de uma semana",
  "dor que piora a cada sessão",
  "urina muito escura após treino",
  "febre",
  "sintoma novo sem explicação",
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
const CARDS = [
  [
    "Tem fim",
    "Doze semanas, três treinos, uma regra de progressão. Quando acabar, acabou.",
    "O feed nunca termina.",
  ],
  [
    "Não muda quando você fecha",
    "A tabela do Treino A estará igual amanhã e daqui a dois meses.",
    "O feed nunca mostra a mesma coisa duas vezes.",
  ],
  [
    "Conta com a sua falha",
    "Há uma sessão inteira para a semana em que você não vai treinar: a sessão 7.",
    "Nenhum vídeo motivacional fala da semana ruim.",
  ],
];
const NUMBERS = [
  ["3", "treinos por semana"],
  ["60–75", "minutos cada um"],
  ["12", "semanas"],
  ["1", "regra de progressão"],
];

/** As quatro páginas de aviso de saúde, comuns às Aberturas de Hipertrofia e de Dieta (`stopTitle` é o título da página de interrupção). */
/** @param {string} stopTitle */
export const healthNotice = (stopTitle) => [
  <>
    <Headline>Antes de começar, leia esta tela inteira</Headline>
    <Lead>
      Este material é educacional. Não é consulta, diagnóstico nem prescrição, e não substitui o
      acompanhamento de profissionais de saúde.
    </Lead>
    <p className="cz-initial">
      Prescrever dieta é atribuição privativa do nutricionista (Lei nº 8.234/1991), e prescrever
      exercício é do profissional de educação física (Lei nº 9.696/1998). Nenhum dos autores exerce
      essas profissões, e nada aqui foi escrito para o seu caso individual.
    </p>
    <p className="cz-wide">
      <strong>Só para maiores de 18 anos.</strong> Abaixo disso, treino, dieta e sono pedem
      acompanhamento profissional direto, porque envolvem crescimento em curso.
    </p>
  </>,
  <>
    <Heading>Médico primeiro</Heading>
    <Lead>
      Antes de iniciar, se você se enquadra em qualquer item desta lista.{" "}
      <strong>Ela não é exaustiva: na dúvida, procure avaliação.</strong>
    </Lead>
    <Sheet items={CONDITIONS} />
  </>,
  <>
    <Heading>{stopTitle}</Heading>
    <Lead>Interrompa e procure atendimento se aparecer:</Lead>
    <Sheet items={SIGNS} tone="alerta" />
    <Impact size="p">
      Interromper não é desistir. É a única decisão que preserva a possibilidade de continuar.
    </Impact>
  </>,
  <>
    <Heading>Para quem não é</Heading>
    <Lead>
      Escrito para quem tem 18 a 25 anos, começa do zero, com pouco dinheiro e pouco tempo, e quer
      um caminho único.
    </Lead>
    <h2 className="cz-sub [font:700_7cqw/1.1_var(--heading)] tracking-[.02em] uppercase flex items-baseline justify-between pb-[2cqw] [border-bottom:max(.5cqw,2px)_solid_var(--highlight)]">
      Por segurança
    </h2>
    <Sheet items={FOR_SAFETY} tone="rol" />
    <h2 className="cz-sub [font:700_7cqw/1.1_var(--heading)] tracking-[.02em] uppercase flex items-baseline justify-between pb-[2cqw] [border-bottom:max(.5cqw,2px)_solid_var(--highlight)]">
      Por desenho
    </h2>
    <Sheet items={FOR_DESIGN} tone="rol" />
  </>,
];

/**
 * As páginas do cartaz, na ordem de leitura. Não usam parâmetros: o `SessionScreen` passa `goTo` e `pillar`, que esta página ignora.
 * @returns {import("react").JSX.Element[]} Uma peça por página do cartaz, na ordem.
 */
export const buildPages = () => [
  ...healthNotice("Pare o treino"),
  <>
    <Heading>Falta ordem</Heading>
    <Lead>
      Centenas de vídeos já vistos, e nenhum virou treino. O problema nunca foi informação.
    </Lead>
    <ul className="cz-deck flex flex-col gap-[3cqw] [padding:0] [list-style:none]">
      {CARDS.map(([title, protocol, feed]) => (
        <li key={title}>
          <h3>{title}</h3>
          <p>{protocol}</p>
          <s>{feed}</s>
        </li>
      ))}
    </ul>
  </>,
  <Impact>
    O banho tomado, o quarto meio escuro, e o espelho te pega de surpresa: a pose discreta, o
    ângulo, o braço cruzado na foto do grupo.
  </Impact>,
  <Impact>
    Querer estética não é vaidade fútil. É se olhar no espelho sem negociar o ângulo, vestir a
    camiseta que hoje fica no armário, entrar na praia sem ensaiar postura.
  </Impact>,
  <>
    <BigWord>Respeito</BigWord>
    <Paragraph>é querer que o lado de fora conte a história certa sobre você.</Paragraph>
  </>,
  <>
    <Impact>Você não tem genética ruim. Você não tem um sistema.</Impact>
    <Numbers>
      {NUMBERS.map(([number, label]) => (
        <div key={label}>
          <dt>{number}</dt>
          <dd>{label}</dd>
        </div>
      ))}
    </Numbers>
    <p className="cz-wide">
      Mais um plano de retorno, para quando a vida atropelar. O programa já conta com isso.
    </p>
    <Impact size="p">Seu arco de treinamento começa na sessão 1.</Impact>
  </>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "estelar",
  3: "estelar",
  4: "estelar",
  5: "estelar",
  6: "capa",
  7: "capa",
  8: "capa",
  9: "capa",
};

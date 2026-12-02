import {
  Cards,
  Sheet,
  Impact,
  Lead,
  Headline,
  Note,
  Numbers,
  BigWord,
  Paragraph,
  Heading,
} from "./pieces.jsx";

/**
 * A sessão 01 do Sono, "Sua primeira vitória", em 7 páginas: o trato dos dois alarmes, o retrato da noite em cinco perguntas, os dois alarmes, o corte de cafeína e o que esperar.
 * O "Faça isto hoje à noite" e os números de fonte saem das páginas.
 */
const QUESTIONS = [
  "Fica mais de meia hora no celular antes de dormir?",
  "Acorda de madrugada e demora a voltar a dormir?",
  "Toma café, cola ou energético depois das 17h?",
  "No fim de semana, dorme e acorda 3h ou mais fora do horário?",
  "Acorda sem descanso, mesmo com horas na cama?",
];
/** @type {Array<[string, string, (string)?, (string)?]>} */
const ALARMS = [
  [
    "Última chamada · 00h00",
    "O alarme de encerramento da noite: o último round, o fim da call, o episódio que não recomeça. Só o sinal, por ora.",
    "Dias úteis",
  ],
  [
    "A Âncora · 9h00",
    "Acordar sempre no mesmo horário: a regra mais importante do protocolo inteiro. Já era o seu horário? Agora é oficial.",
    "Dias úteis",
  ],
];

/**
 * As páginas do cartaz, na ordem de leitura. Não usam parâmetros: o `SessionScreen` passa `goTo` e `pillar`, que esta página ignora.
 * @returns {import("react").JSX.Element[]} Uma peça por página do cartaz, na ordem.
 */
export const buildPages = () => [
  <>
    <Headline>Dois alarmes e um corte</Headline>
    <Lead>
      Sem fisiologia ainda. Duas ações de dois minutos, executáveis hoje à noite, e o retrato
      honesto da sua noite atual.
    </Lead>
    <p className="cz-initial">
      O trato da coleção vale aqui também: valor antes de teoria. Em 10 minutos de leitura, você
      terá dado os dois primeiros passos do protocolo, com o celular que já está na sua mão.
    </p>
    <Numbers columns="3">
      <div>
        <dt>2</dt>
        <dd>alarmes</dd>
      </div>
      <div>
        <dt>1</dt>
        <dd>decisão</dd>
      </div>
      <div>
        <dt>0</dt>
        <dd>compras</dd>
      </div>
    </Numbers>
  </>,
  <>
    <Heading>O retrato da sua noite</Heading>
    <Sheet items={QUESTIONS} tone="caixa" textSize />
    <Note>
      Sono que não descansa apesar de horas suficientes pede avaliação médica: o protocolo cuida de
      hábito.
    </Note>
  </>,
  <Impact>
    Três ou mais? Bem-vindo ao clube, literalmente. Nenhum desses cinco é traço da sua
    personalidade: são hábitos, cada um com mecanismo e ajuste.
  </Impact>,
  <>
    <Heading>Os dois alarmes</Heading>
    <Lead>Pegue o celular. São dois minutos.</Lead>
    <Cards items={ALARMS} />
  </>,
  <Impact>
    O protocolo não pediu para dormir mais cedo, nem para largar o jogo. Dois alarmes. É o degrau de
    hoje.
  </Impact>,
  <>
    <Lead>
      A segunda ação é uma decisão, tomada agora para valer amanhã. Antes disso, consumo livre, como
      sempre. Sem exceção de terça, sem “só um golinho”.
    </Lead>
    <BigWord>16h</BigWord>
    <Paragraph>
      depois disso, nada de cafeína: café, energético, cola, pré-treino. O porquê vem na sessão 5,
      com um estudo que impressiona.
    </Paragraph>
  </>,
  <Impact>
    Nada de sono dos deuses em três dias. Este protocolo trabalha em escala de semanas, e a palavra
    que volta em todas as sessões é regularidade.
  </Impact>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "estelar",
  3: "capa",
  4: "estelar",
  5: "capa",
  6: "estelar",
  7: "capa",
};

import {
  Cards,
  Sheet,
  Impact,
  Lead,
  Headline,
  Myth,
  Numbers,
  BigWord,
  Paragraph,
  Heading,
  Display,
} from "./pieces.jsx";

/**
 * A sessão 01 da Dieta, "Sua primeira vitória", em 8 páginas (23/10/2026): o trato, o excedente dos intervalos, a edição pontual, a troca de hoje e a foto de
 * amanhã. O "Faça isto hoje" e os números de fonte saem das páginas.
 */
/** @type {Array<[string, string, (string)?, (string)?]>} */
const WHERE = [
  [
    "A mesa de casa",
    "Café, almoço e janta: arroz, feijão, uma mistura, salada quando tem. Comida de verdade, de graça, todos os dias.",
  ],
  [
    "Os intervalos",
    "Salgado da tarde, delivery no estágio, biscoito recheado na madrugada, refrigerante como água. Tudo no automático, geralmente sem fome de verdade.",
  ],
];
/** @type {Array<[string, string, (string)?, (string)?]>} */
const SWAPS = [
  [
    "Ovos mexidos com pão",
    "2 ou 3 ovos, feitos em 5 minutos, com saciedade de horas.",
    "",
    "o salgado da tarde",
  ],
  [
    "Vitamina de padaria",
    "Copo grande de leite integral batido com banana e aveia: praticamente um shake de academia.",
    "",
    "o refrigerante com biscoito",
  ],
  [
    "Sanduíche de queijo com ovo",
    "Ou frango desfiado, se tiver sobra do almoço.",
    "",
    "o delivery no estágio",
  ],
];
const THE_DAY = [
  "Fotografe tudo, do café ao último copo.",
  "Num dia normal: não escolha um dia melhor.",
  "Sem contar nada: nem caloria, nem balança, nem app.",
  "Sem mudar nada: o diagnóstico só serve se for honesto.",
];

/**
 * As páginas do cartaz, na ordem de leitura. Não usam parâmetros: o `SessionScreen` passa `goTo` e `pillar`, que esta página ignora.
 * @returns {import("react").JSX.Element[]} Uma peça por página do cartaz, na ordem.
 */
export const buildPages = () => [
  <>
    <Headline>O trato dos 10 minutos</Headline>
    <Lead>
      Todo material de dieta que você já tentou começou pedindo o impossível: calcular, pesar,
      cortar, virar outra pessoa a partir de segunda-feira.
    </Lead>
    <p className="cz-initial">
      Aqui o trato é outro: em 10 minutos de leitura, você vai saber exatamente onde está o problema
      da sua alimentação e sair com uma única troca para aplicar hoje.
    </p>
    <Numbers columns="3">
      <div>
        <dt>10</dt>
        <dd>minutos</dd>
      </div>
      <div>
        <dt>1</dt>
        <dd>troca</dd>
      </div>
      <div>
        <dt>0</dt>
        <dd>contas</dd>
      </div>
    </Numbers>
  </>,
  <>
    <Lead>O pacote que chega na portaria não aparece na conta do dia. É onde ela acontece.</Lead>
    <BigWord>+500</BigWord>
    <Paragraph>
      kcal a mais por dia, invisíveis, medidas num experimento em que voluntários internados comeram
      à vontade comida ultraprocessada.
    </Paragraph>
  </>,
  <>
    <Heading>Onde está o dano</Heading>
    <Cards items={WHERE} />
    <p className="cz-wide">Caloria extra sem treino e sem proteína vira gordura, não músculo.</p>
  </>,
  <>
    <Heading>Mito: marmita</Heading>
    <Myth
      isLarge
      claim="O problema é a comida da minha casa. Pra ter shape eu ia precisar de marmita de frango com batata-doce."
      fact="Você não precisa de uma vida nova."
      rest=" Precisa de uma edição pontual nos intervalos. O excedente vem dos ultraprocessados, não do prato da família: quem sai são algumas escolhas suas, no automático."
    />
  </>,
  <>
    <Heading>A troca de hoje</Heading>
    <Lead>
      Escolha o seu pior intervalo. Para a maioria, é o lanche da tarde ou o complemento da noite.
    </Lead>
    <Cards items={SWAPS} />
  </>,
  <Impact>
    Todas têm proteína de verdade, e proteína é o que mais sacia. Você troca calorias invisíveis por
    comida que constrói músculo. Mesmo estômago, resultado oposto.
  </Impact>,
  <>
    <Heading>A foto de amanhã</Heading>
    <Display
      largeText="Amanhã"
      smallText="Tudo o que você comer e beber, do café ao último copo. É o seu “antes” alimentar: guarde essas fotos."
    />
    <Sheet items={THE_DAY} tone="caixa" textSize />
  </>,
  <Impact>
    À noite, passe o álbum. As fotos da casa ficam. As escolhas suas, nos intervalos, são o seu mapa
    de obras.
  </Impact>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "capa",
  3: "estelar",
  4: "estelar",
  5: "estelar",
  6: "capa",
  7: "estelar",
  8: "capa",
};

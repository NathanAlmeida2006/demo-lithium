import { Cards, Impact, Lead, Headline, Pairs, Heading } from "./pieces.jsx";
import { healthNotice } from "./s00.jsx";

/**
 * A Abertura da Dieta Básica, em 10 páginas (23/10/2026). As quatro primeiras são o aviso de saúde, o mesmo da Hipertrofia e inteiro; a quinta
 * é o aviso das quantidades. O resto é a nata: informado demais, o que um sistema dá, a cozinha das quatro da tarde e a construção.
 */
/** @type {Array<[string, string]>} */
const CONTRADICTIONS = [
  ["Carboidrato à noite engorda.", "Carboidrato à noite não engorda."],
  ["Jejum intermitente.", "Seis refeições por dia."],
  ["Déficit é a única coisa.", "Caloria não importa."],
  ["Corte o glúten.", "Glúten não é o problema."],
  ["Café da manhã reforçado.", "Pule o café da manhã."],
];
/** @type {Array<[string, string, (string)?, (string)?]>} */
const SYSTEM = [
  [
    "Hierarquia",
    "A sessão 2 diz o que importa muito, o que importa pouco e o que não importa, e é essa ordem que decide resultado.",
    "",
    "Um Reel precisa que cada assunto pareça urgente, então nunca te entrega uma ordem.",
  ],
  [
    "Permanência",
    "A tabela de blocos vai estar igual no mês que vem.",
    "",
    "O feed mostra uma tendência nova toda semana, e por isso nunca vira rotina.",
  ],
  [
    "O sábado",
    "A sessão 7 diz que vai ter balada e está tudo bem, e é a sessão que salva o resto.",
    "",
    "Nenhum conteúdo de dieta viraliza dizendo isso.",
  ],
];

/**
 * As páginas do cartaz, na ordem de leitura. Não usam parâmetros: o `SessionScreen` passa `goTo` e `pillar`, que esta página ignora.
 * @returns {import("react").JSX.Element[]} Uma peça por página do cartaz, na ordem.
 */
export const buildPages = () => [
  ...healthNotice("Interrompa"),
  <Impact>
    As quantidades deste protocolo são referências gerais para adultos saudáveis, não uma dieta
    individualizada. Nenhum suplemento é necessário, e nenhum substitui refeição.
  </Impact>,
  <>
    <Heading>Na mesma tarde</Heading>
    <Lead>Dez vidas de conteúdo de nutrição, todas na mesma tarde.</Lead>
    <Pairs pairs={CONTRADICTIONS} />
  </>,
  <Impact>Você não está mal informado: está informado demais e organizado de menos.</Impact>,
  <>
    <Heading>Só um sistema dá</Heading>
    <Cards items={SYSTEM} />
  </>,
  <>
    <Headline>Quatro da tarde</Headline>
    <Lead>Uma terça-feira qualquer, e você conhece essa cena também.</Lead>
    <p className="cz-initial">
      O estágio se arrasta, a atenção sobra, o celular abre sozinho no aplicativo de delivery. Vinte
      minutos depois tem um pacote na portaria: salgado, refrigerante, alguma coisa doce para
      “fechar”. À noite, depois da janta da sua mãe, ainda rola um complemento na frente da tela:
      biscoito, mais um copo de refrigerante, o que tiver.
    </p>
    <p className="cz-wide">
      A conta não fecha porque você está olhando para a parcela errada. O problema{" "}
      <strong>não é o almoço, não é o arroz com feijão, não é a comida da sua casa.</strong> E não é
      falta de força de vontade sua.
    </p>
  </>,
  <>
    <Impact isLeft>
      O físico que você admira se constrói na cozinha, e a cozinha que você precisa já existe na sua
      casa. O que faltava não era comida. Era um sistema.
    </Impact>
    <Impact size="p">Sua primeira vitória não precisa nem de fogão.</Impact>
  </>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "estelar",
  3: "estelar",
  4: "estelar",
  5: "capa",
  6: "estelar",
  7: "capa",
  8: "estelar",
  9: "estelar",
  10: "capa",
};

import { Cards, Impact } from "./pieces.jsx";
import { OPENING_COPY, OPENING_NOTICE_TITLE } from "./opening.js";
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
  ...healthNotice("dieta"),
  <>
    <h2 className={OPENING_NOTICE_TITLE}>Quantidades do protocolo</h2>
    <p className={OPENING_COPY}>
      As quantidades deste protocolo são referências gerais para adultos saudáveis, não uma dieta
      individualizada.
    </p>
    <p className="text-normal text-silver">
      Nenhum suplemento é necessário, e nenhum substitui refeição.
    </p>
  </>,
  <>
    <h2 className={OPENING_NOTICE_TITLE}>Na mesma tarde</h2>
    <p className={OPENING_COPY}>Dez vidas de conteúdo de nutrição, todas na mesma tarde.</p>
    {CONTRADICTIONS.map(([first, second]) => (
      <div
        key={first}
        className="[border-top:var(--thread)] pt-3 grid gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-4"
      >
        <p className="text-normal">{first}</p>
        <p className="text-normal text-silver">{second}</p>
      </div>
    ))}
  </>,
  <Impact isLeft shouldType>
    Você não está mal informado: está informado demais e organizado de menos.
  </Impact>,
  <>
    <h2 className={OPENING_NOTICE_TITLE}>Só um sistema dá</h2>
    <Cards items={SYSTEM} isOpening />
  </>,
  <>
    <h2 className={OPENING_NOTICE_TITLE}>Quatro da tarde</h2>
    <p className={OPENING_COPY}>Uma terça-feira qualquer, e você conhece essa cena também.</p>
    <p className={OPENING_COPY}>
      O estágio se arrasta, a atenção sobra, o celular abre sozinho no aplicativo de delivery. Vinte
      minutos depois tem um pacote na portaria: salgado, refrigerante, alguma coisa doce para
      “fechar”. À noite, depois da janta da sua mãe, ainda rola um complemento na frente da tela:
      biscoito, mais um copo de refrigerante, o que tiver.
    </p>
    <p className={OPENING_COPY}>
      A conta não fecha porque você está olhando para a parcela errada. O problema{" "}
      <strong>não é o almoço, não é o arroz com feijão, não é a comida da sua casa.</strong> E não é
      falta de força de vontade sua.
    </p>
  </>,
  <>
    <Impact isLeft shouldType>
      O físico que você admira se constrói na cozinha, e a cozinha que você precisa já existe na sua
      casa. O que faltava não era comida. Era um sistema.
    </Impact>
    <p className="text-normal text-silver">Sua primeira vitória não precisa nem de fogão.</p>
  </>,
];

/** O fundo animado de cada página: as de texto levam as estrelas, as de palavra de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "estelar",
  3: "estelar",
  4: "estelar",
  5: "estelar",
  6: "estelar",
  7: "capa",
  8: "estelar",
  9: "estelar",
  10: "capa",
};

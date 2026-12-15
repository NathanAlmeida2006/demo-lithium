import { isRealEmail } from "./validation.js";

/**
 * @typedef ValueStackItem Item da pilha de valor.
 * @property {string} id - Identificador estável do item.
 * @property {string} name - Nome mostrado na tela.
 */

/**
 * @typedef ValueStackBlock Bloco `valueStack`: o que a seção de oferta mostra.
 * @property {boolean} active - `false` retira a seção.
 * @property {string} currency - Símbolo da moeda.
 * @property {string} header - Título da seção.
 * @property {ValueStackItem[]} items - O que a compra inclui (só nomes: nenhum preço avulso é mostrado).
 * @property {string} itemsTitle - Título acima da lista, no lugar de uma marca por item (ex.: "Itens inclusos").
 * @property {{label: string}} connector - Ligação entre a lista e a oferta.
 * @property {{label: string, price: number, installments: number, installmentValue: number, seal: string, subtext: string}} offer - O destaque parcelado (número e valor das parcelas), o preço à vista, o selo do pagamento único, e o detalhe do pagamento.
 */

/**
 * @typedef Testimonial Depoimento: um print de cliente no carrossel e a referência opaca à autorização (nenhum documento de
 * autorização nem contato privado entra no bundle). Só vai à tela sem pendência (validation.js).
 * `print: null` é a vaga reservada (placeholder): desenha um quadro vazio e não exige mais nada além do `id`.
 * @property {string} id - Identificador estável.
 * @property {string|null} print - O arquivo do print (`/images/prints/print-1.webp`); `null` enquanto é só a vaga.
 * @property {string} [alt] - O que o print mostra e diz (transcrição, para leitor de tela); obrigatório com `print`.
 * @property {string|null} [origin] - De onde o print veio (canal e data); obrigatório com `print`.
 * @property {string|null} [authorizationRef] - Referência opaca à autorização de uso do print (@, foto e conversa); obrigatória com `print`.
 * @property {boolean} [approved] - Aprovação do gerente para publicar; `true` obrigatório com `print`.
 */

/**
 * @typedef Rating Nota de avaliação dos compradores.
 * @property {number} note - A nota.
 * @property {number} max - A nota máxima.
 * @property {string|null} source - De onde a nota vem (plataforma, data, número de avaliações); `null` até ser registrada.
 * @property {boolean} approved - Aprovação do gerente para publicar.
 */

/**
 * @typedef Config Dados comerciais da instância. `null` indica informação ainda não confirmada.
 * @property {ValueStackBlock} valueStack - A seção de pilha de valor.
 * @property {{mapa: {active: boolean}}} sections - Seções opcionais.
 * @property {{guaranteeDays: number}} offer - Prazo da garantia.
 * @property {{contact: string}} supplier - Contato: aparece no rodapé e nos documentos legais.
 * @property {{privacyPolicy: string, termsOfUse: string}} legal - Documentos legais.
 * @property {Testimonial[]} testimonials - Depoimentos da prova social.
 * @property {Rating|null} assessment - Nota dos compradores; `null` sem nota.
 */

// O prazo da garantia aparece no texto do preço e em `offer.guaranteeDays`: um número só.
const GARANTIA_DIAS = 7;

/**
 * Dados comerciais da instância. null indica informação ainda não confirmada.
 * @type {Config}
 */
export const CONFIG = {
  // A seção mostra o que a compra inclui e o preço à vista da Hotmart.
  valueStack: {
    active: true,
    currency: "R$",
    header: "Tudo o que você precisa para mudar de patamar",
    items: [
      { id: "protocolo-hipertrofia", name: "Protocolo Hipertrofia" },
      { id: "protocolo-dieta", name: "Protocolo Dieta para Naturais" },
      { id: "protocolo-sono", name: "Protocolo Sono e Recuperação" },
      { id: "app", name: "App Lithium Vitalício" },
      { id: "checklist-integrado", name: "Checklist de Execução + Social Vibe" },
      { id: "plano-retorno", name: "Plano de retorno" },
    ],
    itemsTitle: "Itens inclusos",
    connector: { label: "Vitalício" },
    offer: {
      label: "Acesso vitalício por:",
      // O cartão na Hotmart tem juros: 3 x 28,55 não é 79,99 / 3. O valor da parcela vem do checkout, não de conta.
      installments: 3,
      installmentValue: 28.55,
      price: 79.99,
      seal: "Pagamento único", // em destaque, logo abaixo do preço: quebra a objeção de assinatura
      subtext: `Sem assinaturas ou cobranças recorrentes · ${GARANTIA_DIAS} dias de garantia`,
    },
  },

  sections: {
    mapa: { active: true },
  },

  offer: {
    guaranteeDays: GARANTIA_DIAS,
  },

  supplier: {
    contact: "suportelithiumbr@gmail.com",
  },

  legal: {
    privacyPolicy: "https://lithium.app.br/privacy.html",
    termsOfUse: "https://lithium.app.br/terms.html",
  },

  // O carrossel só mostra prints com transcrição sem nomes, origem, referência da autorização e aprovação registradas.
  testimonials: [
    {
      id: "dep1",
      print: "/images/prints/dep1.webp",
      alt: "Conversa no app: o cliente diz que gostou dos objetos 3D para interagir e do conteúdo, que está resumido sem perder nada importante, e que o que mais curtiu é o sistema de dieta com meta de carboidrato, a parte mais complexa, principalmente a definição da dieta para magrelos e gordos.",
      origin: "print de conversa de chat enviado pelo gerente em 25/11/2026",
      authorizationRef: "gerente-2026-11-25", // pedido do gerente para publicar; autorização do cliente sem registro no repo
      approved: true,
    },
    {
      id: "dep2",
      print: "/images/prints/dep2.webp",
      alt: "Conversa no app: quando perguntado o que mais gostou, o cliente responde que a melhor coisa é a calculadora e o roadmap, algo que ajuda a fazer cálculos que ele nem saberia que existem, e que se fosse só o roadmap já estaria bem. Conta que estava fazendo uma dieta e envia uma figura de gato.",
      origin: "print de conversa de chat enviado pelo gerente em 25/11/2026",
      authorizationRef: "gerente-2026-11-25", // pedido do gerente para publicar; autorização do cliente sem registro no repo
      approved: true,
    },
  ],
  assessment: {
    note: 4.5,
    max: 5,
    source:
      "informada pelo gerente em 23/11/2026; plataforma e total de avaliações não registrados",
    approved: true,
  },
};

// E-mail público do rodapé. Nulo quando o e-mail não é válido.
export const PUBLIC_CONTACT = isRealEmail(CONFIG.supplier.contact)
  ? CONFIG.supplier.contact.trim()
  : null;

// Rótulo dos botões de compra sem texto próprio da seção.
export const CTA_SHORT_VERB = "Quero o Lithium vitalício";

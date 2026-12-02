// Uma orientação curta por exercício da ficha, incluindo substitutos e trocas de fase.
/** @type {Readonly<Record<string, string>>} */
const CUES = {
  "agachamento-goblet": "Segure o halter junto ao peito e agache mantendo os calcanhares no chão.",
  "leg-press-45": "Mantenha o quadril no encosto e empurre a plataforma sem travar os joelhos.",
  "agachamento-no-smith": "Agache com os pés firmes e os joelhos seguindo a direção dos pés.",
  "agachamento-na-barra": "Agache com a barra apoiada nas costas e o peso no meio dos pés.",
  "supino-reto-com-halteres":
    "Desça os halteres ao lado do peito e empurre mantendo os pés firmes.",
  "supino-na-maquina": "Empurre as alças à frente mantendo as costas apoiadas no encosto.",
  "crucifixo-na-maquina-peck-deck":
    "Feche os braços à frente do peito com os cotovelos levemente dobrados.",
  "remada-sentada-na-maquina": "Puxe as alças em direção ao tronco sem balançar o corpo.",
  "remada-baixa-na-polia-triangulo":
    "Puxe o triângulo até a cintura sem inclinar o tronco para trás.",
  "remada-curvada-com-halteres":
    "Incline o tronco com a coluna neutra e puxe os halteres até a cintura.",
  "desenvolvimento-com-halteres": "Empurre os halteres acima dos ombros sem arquear a lombar.",
  "desenvolvimento-na-maquina": "Empurre as alças para cima mantendo as costas apoiadas.",
  "desenvolvimento-no-smith": "Empurre a barra acima da cabeça com o tronco firme no encosto.",
  "rosca-direta": "Flexione os cotovelos sem tirar os braços de junto do corpo.",
  "rosca-alternada": "Suba um halter por vez mantendo os cotovelos junto ao corpo.",
  "rosca-na-polia": "Puxe a alça dobrando os cotovelos sem movimentar os ombros.",
  prancha: "Apoie os antebraços e mantenha o corpo alinhado, sem deixar o quadril cair.",
  "abdominal-maquina": "Aproxime as costelas do quadril sem puxar com os braços.",
  "elevacao-de-pernas": "Eleve as pernas com controle sem arquear a lombar na descida.",
  "levantamento-terra-romeno": "Leve o quadril para trás e desça os halteres rente às pernas.",
  "terra-romeno-no-smith": "Leve o quadril para trás mantendo a barra próxima às pernas.",
  "extensao-lombar-no-banco-45": "Dobre no quadril e suba até alinhar o tronco às pernas.",
  "puxada-na-frente": "Puxe a barra em direção ao peito levando os cotovelos para baixo.",
  "puxada-com-triangulo": "Puxe o triângulo em direção ao peito sem embalar o tronco.",
  "barra-fixa-assistida-graviton": "Puxe o corpo em direção à barra sem balançar sobre o apoio.",
  "supino-inclinado-com-halteres": "Desça os halteres ao lado do peito e empurre acima dos ombros.",
  "supino-inclinado-maquina": "Empurre as alças na diagonal mantendo as costas apoiadas.",
  "face-pull": "Puxe a corda em direção ao rosto com os cotovelos abertos.",
  "crucifixo-inverso-com-halteres":
    "Com o tronco inclinado, abra os braços para os lados sem embalo.",
  "crucifixo-inverso-na-maquina": "Abra os braços para trás mantendo o peito no apoio.",
  "triceps-corda": "Estenda os cotovelos para baixo mantendo os braços ao lado do corpo.",
  "triceps-barra-na-polia": "Empurre a barra para baixo mantendo os cotovelos junto ao tronco.",
  "triceps-frances-com-halter":
    "Dobre os cotovelos atrás da cabeça e estenda mantendo os braços elevados.",
  "panturrilha-em-pe": "Eleve e abaixe os calcanhares devagar, apoiado na ponta dos pés.",
  "panturrilha-no-leg-press": "Empurre a plataforma com a ponta dos pés, movendo só os tornozelos.",
  "panturrilha-sentado": "Eleve os calcanhares mantendo os joelhos sob o apoio.",
  "hack-machine": "Agache com as costas no encosto e empurre a plataforma com os pés firmes.",
  "remada-unilateral-serrote": "Com uma mão apoiada, puxe o halter em direção à cintura.",
  "flexao-de-bracos": "Desça o peito entre as mãos mantendo cabeça, tronco e quadril alinhados.",
  "supino-reto-com-barra":
    "Desça a barra com controle em direção ao peito e empurre com os pés firmes.",
  "elevacao-lateral": "Eleve os halteres para os lados até a altura dos ombros, sem embalo.",
  "elevacao-lateral-na-polia":
    "Puxe a alça para o lado até a altura do ombro, sem inclinar o tronco.",
  "elevacao-lateral-na-maquina": "Eleve os cotovelos para os lados até a altura dos ombros.",
  "cadeira-flexora": "Dobre os joelhos contra o apoio mantendo o quadril no assento.",
  "mesa-flexora": "Leve os calcanhares em direção ao quadril mantendo o quadril no banco.",
  "flexora-em-pe-unilateral": "Dobre um joelho por vez mantendo o quadril firme.",
  "abdominal-crunch-no-solo-ou-maquina":
    "Aproxime as costelas do quadril sem puxar a cabeça com as mãos.",
  "caminhada-inclinada-na-esteira": "Caminhe com passos regulares e o tronco ereto na inclinação.",
};

/** @param {string} exerciseId */
export function getWorkoutCue(exerciseId) {
  return Object.hasOwn(CUES, exerciseId)
    ? CUES[exerciseId]
    : "Siga a postura do guia e mantenha o movimento sob controle.";
}

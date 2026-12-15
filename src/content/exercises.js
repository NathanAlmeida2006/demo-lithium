/**
 * A aba Exercícios: os seis padrões de movimento da sessão 04 de Hipertrofia,
 * cada um com o guia que ensina a executá-lo e os exercícios que o ocupam na
 * ficha. Aqui mora só a ordem e o agrupamento; nome e execução vêm do conteúdo
 * do protocolo, para o exercício se chamar igual aqui e na ficha do treino.
 */

/** Os seis padrões de movimento da aba, com a imagem de execução (`imagem`: o exercício que o representa), o guia e os exercícios de cada um. */
export const EXERCISE_CATEGORIES = [
  {
    id: "agachar",
    name: "Agachar",
    imagem: "agachamento-na-barra",
    guide: "modulo-02-agachar",
    exercises: ["agachamento-na-barra", "leg-press-45", "agachamento-no-smith", "hack-machine"],
  },
  {
    id: "empurrar",
    name: "Empurrar",
    imagem: "supino-reto-com-barra",
    guide: "modulo-03-empurrar",
    exercises: [
      "supino-inclinado-com-halteres",
      "supino-na-maquina",
      "supino-reto-com-barra",
      "supino-inclinado-maquina",
      "crucifixo-na-maquina-peck-deck",
      "flexao-de-bracos",
    ],
  },
  {
    id: "empurrar-na-vertical",
    name: "Vertical",
    imagem: "desenvolvimento-na-maquina",
    short: "Vertical",
    guide: "modulo-06-empurrar-na-vertical",
    exercises: [
      "desenvolvimento-na-maquina",
      "desenvolvimento-no-smith",
      "elevacao-lateral-na-polia",
      "elevacao-lateral-na-maquina",
      "crucifixo-inverso-com-halteres",
      "crucifixo-inverso-na-maquina",
    ],
  },
  {
    id: "puxar",
    name: "Puxar",
    imagem: "puxada-na-frente",
    guide: "modulo-04-puxar",
    exercises: [
      "puxada-na-frente",
      "remada-unilateral-serrote",
      "remada-baixa-na-polia-triangulo",
      "remada-curvada-com-halteres",
      "puxada-com-triangulo",
      "barra-fixa-assistida-graviton",
    ],
  },
  {
    id: "dobradica",
    name: "Dobradiça",
    imagem: "cadeira-flexora",
    guide: "modulo-05-dobradica",
    exercises: [
      "cadeira-flexora",
      "terra-romeno-no-smith",
      "extensao-lombar-no-banco-45",
      "mesa-flexora",
      "flexora-em-pe-unilateral",
    ],
  },
  {
    id: "acessorios",
    name: "Acessórios",
    imagem: "rosca-na-polia",
    guide: "modulo-07-acessorios",
    exercises: [
      "panturrilha-sentado",
      "caminhada-inclinada-na-esteira",
      "rosca-na-polia",
      "triceps-barra-na-polia",
      "panturrilha-no-leg-press",
      "abdominal-maquina",
      "elevacao-de-pernas",
    ],
  },
];

/**
 * A imagem de cada exercício em `public/execution/images/` (WebP; `<base>1` é a posição inicial e `<base>2` a final). Só
 * entra o que tem imagem do mesmo movimento (a rosca direta usa a da barra W, a única de rosca direta que existe): sem ela, a tela fica com a foto do padrão ou com a reserva. `check-exercises.mjs` confere os arquivos.
 */
/** @type {Record<string, string>} */
const EXERCISE_IMAGES = {
  "agachamento-goblet": "dumbbell-sumo-squat",
  "agachamento-na-barra": "barbell-squat",
  "leg-press-45": "leg-press-45-",
  "hack-machine": "hack-machine-squat",
  "supino-reto-com-halteres": "dumbbell-bench-press",
  "supino-reto-com-barra": "barbell-bench-press",
  "supino-na-maquina": "machine-chest-press",
  "supino-inclinado-com-halteres": "dumbbell-incline-press",
  "supino-inclinado-maquina": "machine-incline-press",
  "crucifixo-na-maquina-peck-deck": "pec-deck-fly",
  "flexao-de-bracos": "push-up",
  "desenvolvimento-com-halteres": "seated-dumbbell-shoulder-press",
  "desenvolvimento-na-maquina": "machine-shoulder-press",
  "desenvolvimento-no-smith": "smith-shoulder-press",
  "elevacao-lateral-na-polia": "cable-lateral-raise",
  "elevacao-lateral-na-maquina": "machine-lateral-raise",
  "crucifixo-inverso-na-maquina": "machine-reverse-fly",
  "puxada-na-frente": "lat-pulldown-bar",
  "puxada-com-triangulo": "lat-pulldown-triangle",
  "barra-fixa-assistida-graviton": "assisted-pull-up",
  "remada-sentada-na-maquina": "seated-cable-row",
  "remada-baixa-na-polia-triangulo": "seated-cable-row",
  "remada-curvada-com-halteres": "dumbbell-bent-over-row",
  "remada-unilateral-serrote": "single-arm-dumbbell-row",
  "levantamento-terra-romeno": "dumbbell-romanian-deadlift",
  "terra-romeno-no-smith": "smith-romanian-deadlift",
  "extensao-lombar-no-banco-45": "back-extension",
  "cadeira-flexora": "seated-leg-curl",
  "mesa-flexora": "lying-leg-curl",
  "flexora-em-pe-unilateral": "standing-leg-curl",
  "rosca-direta": "ez-bar-curl",
  "rosca-alternada": "alternating-dumbbell-curl",
  "rosca-na-polia": "cable-curl",
  "triceps-corda": "cable-triceps-pushdown",
  "triceps-barra-na-polia": "cable-triceps-pushdown",
  "triceps-frances-com-halter": "dumbbell-triceps-extension",
  "panturrilha-em-pe": "standing-calf-raise",
  prancha: "plank",
  "abdominal-maquina": "machine-crunch",
  "elevacao-de-pernas": "lying-leg-raise",
  "abdominal-crunch-no-solo-ou-maquina": "crunch",
  "agachamento-no-smith": "smith-squat",
  "crucifixo-inverso-com-halteres": "dumbbell-reverse-fly",
  "elevacao-lateral": "dumbbell-lateral-raise",
  "face-pull": "face-pull",
  "panturrilha-no-leg-press": "leg-press-calf-raise",
  "panturrilha-sentado": "seated-calf-raise",
  "caminhada-inclinada-na-esteira": "treadmill",
};
/** Gesto parado ou imagem única: uma imagem só. */
const SINGLE_IMAGE_IDS = new Set([
  "plank",
  "lying-leg-raise",
  "standing-calf-raise",
  "leg-press-calf-raise",
  "seated-calf-raise",
  "treadmill",
]);

/**
 * As imagens de execução que representam o padrão (as do exercício `imagem`).
 * @param {{imagem: string}} pattern - Padrão de movimento do catálogo.
 * @returns {string[]} Caminhos em `public/`: inicial e final.
 */
export const getPatternImages = (pattern) => getExerciseImages(pattern.imagem);

/**
 * Os endereços das imagens do exercício (inicial, final), ou `[]` quando não há.
 * @param {string} id - Id do exercício (`exerciseId`).
 * @returns {string[]} Caminhos em `public/`: uma imagem para gesto parado, duas para movimento; vazio sem imagem.
 */
export function getExerciseImages(id) {
  const imageStem = EXERCISE_IMAGES[id];
  if (!imageStem) return [];
  return (SINGLE_IMAGE_IDS.has(imageStem) ? [1] : [1, 2]).map(
    (number) => "/execution/images/" + imageStem + number + ".webp",
  );
}

/**
 * A versão em resolução máxima de uma imagem de `getExerciseImages`, para quando ela aparece ampliada. Fica fora do precache.
 * @param {string} src - Endereço da imagem normal.
 * @returns {string} Endereço da imagem em resolução máxima.
 */
export const getFullImage = (src) => src.replace(/\.webp$/, "-full.webp");

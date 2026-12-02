import catalog from "./catalog.json";

/**
 * O catálogo inteiro dos protocolos, como o script de conteúdo gravou o JSON. O verificador confere o JSON contra
 * `Catalog` aqui, sem conversão: forma que o script mude e o tipo não acompanhe aparece como erro.
 * @type {import("../domain/progress.js").Catalog}
 */
export const CATALOG = catalog;

/** O modelo 3D de cada protocolo: capa das sessões, Kit. */
export const PILLAR_MODELS = {
  hipertrofia: "/models-3d/dumbbell-low-poly.glb",
  dieta: "/models-3d/apple-low-poly.glb",
  sono: "/models-3d/half-moon-low-poly.glb",
};

/** Os três protocolos na ordem da tela: id, nome, ícone e descrição de cada um. */
export const PILLARS = [
  {
    id: "hipertrofia",
    name: "Hipertrofia",
    icon: "treino",
    description: "Construa uma base. Repita. Evolua.",
  },
  { id: "dieta", name: "Dieta", icon: "dieta", description: "O básico que cabe na sua rotina." },
  { id: "sono", name: "Sono", icon: "sono", description: "Dê espaço para a recuperação." },
];

/** Só a Hipertrofia tem conteúdo à parte, e traz o Treino A na Fase 1 e os seis guias da biblioteca. */
export const CONTENT_LOADERS = {
  hipertrofia: () => import("../../content/hipertrofia.json").then((module) => module.default),
};

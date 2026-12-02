/** Só a Hipertrofia tem conteúdo à parte, e é um recorte: ficha A na Fase 1 e os guias liberados. */
export const CONTENT_LOADERS = {
  hipertrofia: () => import("../../content/hipertrofia.json").then((module) => module.default),
};

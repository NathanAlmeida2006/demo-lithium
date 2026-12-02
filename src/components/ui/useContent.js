import { useLazyModule } from "./useLazyModule.js";
import { CONTENT_LOADERS } from "../../data/repositories/content.ts";

/**
 * O conteúdo de um protocolo, baixado na primeira tela que o pede. Já guardado, chega na hora: sem `import()` nem render a mais.
 * @param {string} pillar - Id do protocolo (`hipertrofia`, `dieta` ou `sono`).
 * @returns {{content: object|null, error: string, retry: () => void}} O conteúdo quando chega, a mensagem de falha (vazia enquanto não falhou) e a função para tentar de novo.
 */
export function useContent(pillar) {
  const { module, error, retry } = useLazyModule(
    "conteudo:" + pillar,
    CONTENT_LOADERS[/** @type {keyof typeof CONTENT_LOADERS} */ (pillar)],
  );
  return {
    content: /** @type {object|null} */ (module),
    error:
      module || error === null ? "" : "O conteúdo não abriu. Confira a conexão e tente de novo.",
    retry,
  };
}

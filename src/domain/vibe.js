/** Os tipos do Social Vibe e a etiqueta de cada tipo de post. */

/**
 * Um post do mural, já conferido: `tipo` é uma das chaves de `VIBE_TYPES`, e só os campos opcionais podem faltar.
 * @typedef {object} VibePost
 * @property {"news"|"trend"|"music"|"video"} type - Tipo do post.
 * @property {string} title - Título, até 90 letras.
 * @property {string} source - Fonte, até 40 letras.
 * @property {string} url - Endereço https de onde o post vem.
 * @property {string} [summary] - Resumo, até 220 letras.
 * @property {string} [date] - Dia do post, AAAA-MM-DD.
 * @property {string} [thumb] - Capa baixada para `/vibe/`.
 */

/**
 * O que a tela do mural recebe.
 * @typedef {object} Vibe
 * @property {string|undefined} lastUpdatedAt - Dia da última atualização, AAAA-MM-DD; ausente quando faltou ou era inválido.
 * @property {VibePost|null} headline - Post em destaque.
 * @property {VibePost[]} clips - Os outros trends e vídeos.
 */

/**
 * Os tipos de post, com o nome da etiqueta e o acento dela. Trend e música têm cor fixa (as cores dos protocolos);
 * vídeo e notícia não têm protocolo dono, então seguem o acento ativo do app (o mesmo que muda quando o leitor
 * troca de trilha) em vez de imitar uma cor de protocolo que não é deles.
 * @type {Record<VibePost["type"], [string, string]>}
 */
export const VIBE_TYPES = {
  news: ["Notícia", "interface"],
  trend: ["Trend", "praga"],
  music: ["Música", "vigilia"],
  video: ["Vídeo", "interface"],
};

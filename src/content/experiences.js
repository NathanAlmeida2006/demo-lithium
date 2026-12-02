/** Apresentação derivada: nunca altera o texto nem os JSON do protocolo. */

/**
 * Os parágrafos do texto, separados por linha em branco.
 * @param {string} [text=""] - Texto do módulo, em Markdown.
 * @returns {string[]} Parágrafos não vazios, na ordem.
 */
const splitTextParts = (text = "") => text.split(/\n\s*\n/).filter((part) => part.trim());

/**
 * Agrupa cada item de lista ao parágrafo anterior: um parágrafo que começa com `-` ou `·` continua o grupo de antes.
 * @param {string} text - Texto do módulo.
 * @returns {string[]} Grupos de parágrafos, na ordem do texto.
 */
export function getCareGroups(text) {
  const groups = [];
  for (const part of splitTextParts(text)) {
    if (/^\s*[-·]\s/.test(part) && groups.length) groups[groups.length - 1] += "\n\n" + part;
    else groups.push(part);
  }
  return groups;
}

/**
 * Um módulo do catálogo, com só o que as funções desta página leem dele. `attachment` existe quando o módulo vai para o Kit.
 * @typedef {object} CatalogModule
 * @property {string} id
 * @property {{code: string, name: string}} [attachment] - Anexo do Kit, quando o módulo é um.
 */

/**
 * Uma sessão do catálogo, com os módulos e, quando houver, as unidades que a composição tirou do fluxo.
 * @typedef {object} CatalogSession
 * @property {CatalogModule[]} modules
 * @property {{destination: string, origin: string[]}[]} [units]
 */

/**
 * O que desta sessão mora no Kit: os anexos dela e as consultas que a composição
 * tirou do fluxo. Sem as fontes nem o fast travel, que têm rota própria. O anexo
 * de duas partes aparece uma vez.
 * @param {CatalogSession} session - Sessão do catálogo, com `modules` e, quando houver, `units`.
 * @returns {CatalogModule[]} Módulos da sessão que vão para o Kit, um por anexo.
 */
export function getSessionConsultations(session) {
  const seen = new Set();
  return session.modules.filter((moduleItem) => {
    const isInKit =
      moduleItem.attachment ||
      (session.units || []).some(
        (unit) => unit.destination === "kit" && unit.origin.includes(moduleItem.id),
      );
    if (!isInKit || /fontes|fast-travel/.test(moduleItem.id)) return false;
    const key = moduleItem.attachment?.code || moduleItem.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

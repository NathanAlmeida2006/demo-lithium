/**
 * Regras da trilha: em que estado cada sessão está, quando ela abre e quando
 * ela pode ser concluída. Puro: não conhece React, armazenamento nem tela.
 */

import { OPEN_SESSION_COUNT } from "../data/features.ts";

/**
 * @typedef {import("./records.js").SessionProgress} SessionProgress
 * @typedef {import("./records.js").UserData} UserData
 */

/**
 * O que as regras leem de um módulo: o id, o tipo e, no módulo composto do catálogo 0.2.0, os ids que ele substituiu.
 * O catálogo congelado dessa versão (`catalog-v1.js`) só tem isto.
 * @typedef {object} ModuleRef
 * @property {string} id - Id do módulo, único na sessão.
 * @property {string} type - Tipo do módulo; `consulta` fica no Kit, fora da trilha.
 * @property {string[]} [origin] - Ids dos módulos que um módulo composto substituiu.
 */

/**
 * Uma parte do que o leitor lê numa sessão, montada de módulos de origem.
 * @typedef {object} Unit
 * @property {string} id - Id da unidade, único na sessão.
 * @property {string} title - Título da unidade.
 * @property {string} type - Tipo da unidade.
 * @property {string} destination - Para onde a unidade vai: `leitura` conta para concluir a sessão.
 * @property {string[]} origin - Ids dos módulos de origem, que a confirmação da unidade marca como lidos.
 * @property {string} [passText] - Estado da revisão do texto.
 * @property {boolean} [healthNotice] - A unidade traz o aviso de saúde.
 * @property {string} [editorialText] - Chave do texto editorial.
 * @property {{item: string, passenger: string, decision: string, preQuestion: string}|{withoutDecision: string}} [compensation] - Compensação do item errado, ou o porquê de a unidade não ter decisão.
 * @property {boolean} [kit] - A unidade também entra no Kit.
 * @property {string} [editorial] - Id editorial.
 * @property {string} [template] - Peça do app que desenha a unidade.
 * @property {boolean} [wrapUp] - A unidade fecha a sessão.
 */

/**
 * O que as regras leem de uma sessão: o id, os módulos e, na composição por manifesto, as unidades que o leitor confirma.
 * @typedef {object} SessionRef
 * @property {string} id - Id da sessão, único no protocolo.
 * @property {ModuleRef[]} modules - Módulos da sessão.
 * @property {Unit[]} [units] - Unidades da composição por manifesto; ausentes na sessão por módulo.
 */

/**
 * O catálogo como as regras o leem: pilar para trilha com as sessões.
 * @typedef {Record<string, {sessions: SessionRef[]}>} CatalogRef
 */

/**
 * Um módulo do catálogo, como o script de conteúdo o gravou.
 * @typedef {ModuleRef & {title: string, kit: boolean, template?: string, actions: string[], recordAction?: string|null, format: string, careLabels?: string[], attachment?: {code: string, name: string, part?: number}, standard?: string, marker?: string}} Module
 */

/**
 * Uma sessão do catálogo.
 * @typedef {Omit<SessionRef, "modules"> & {number: number, name: string, requiredWorkouts: number, modules: Module[]}} Session
 */

/**
 * A trilha de um protocolo.
 * @typedef {{protocol: string, name: string, sessions: Session[]}} Track
 */

/**
 * Em que estado a sessão está para o leitor.
 * @typedef {"completed"|"ongoing"|"next"|"available"|"blocked"} SessionState
 */

/**
 * O catálogo inteiro dos protocolos, por pilar (`hipertrofia`, `dieta`, `sono`).
 * @typedef {Record<string, Track>} Catalog
 */

/**
 * Os módulos que contam para concluir: consulta fica no Kit, fora da trilha.
 * @param {Pick<SessionRef, "modules"|"units">} session - Sessão do catálogo.
 * @returns {Array<Unit|ModuleRef>} Unidades que contam para concluir (módulos, na sessão sem unidades); a consulta do Kit fica de fora.
 */
const getJourneyUnits = (session) =>
  session.units
    ? session.units.filter((unit) => unit.destination === "reading")
    : session.modules.filter((item) => item.type !== "reference");
/**
 * Os módulos da sessão que contam para concluir, sem consulta.
 * @template {ModuleRef} M
 * @param {{modules: M[], units?: Unit[]}} session - Sessão do catálogo.
 * @returns {M[]} Módulos que precisam ser lidos para concluir a sessão.
 */
export const getJourneyModules = (session) => {
  if (!session.units) return session.modules.filter((item) => item.type !== "reference");
  const ids = new Set(getJourneyUnits(session).flatMap((unit) => unit.origin ?? []));
  return session.modules.filter((item) => ids.has(item.id));
};
/**
 * Quantos módulos da sessão já foram lidos.
 * @param {SessionRef} session - Sessão do catálogo.
 * @param {SessionProgress|null|undefined} record - Progresso gravado da sessão.
 * @returns {{total: number, feitas: number}} Módulos da sessão e quantos foram lidos.
 */
export const getSessionProgress = (session, record) => {
  const ids = getJourneyModules(session).map((item) => item.id);
  return { total: ids.length, feitas: ids.filter((id) => record?.modules?.includes(id)).length };
};
/**
 * Confirma uma unidade da sessão no progresso, marcando os módulos de origem.
 * @param {SessionRef} session - Sessão do catálogo.
 * @param {SessionProgress|null|undefined} record - Progresso gravado da sessão.
 * @param {string} unitId - Id da unidade.
 * @returns {SessionProgress} Progresso novo, com os módulos da unidade confirmados.
 * @throws {Error} Quando a unidade não existe mais nesta sessão.
 */
function confirmUnit(session, record, unitId) {
  const unit = getJourneyUnits(session).find((unit) => unit.id === unitId);
  if (!unit)
    throw new Error(
      "Essa parte não existe mais nesta sessão. Volte à Trilha e abra a sessão de novo.",
    );
  return {
    ...record,
    modules: [...new Set([...(record?.modules || []), ...(unit.origin || [unit.id])])],
  };
}

/**
 * Chave de progresso da sessão, no formato pilar:sessão.
 * @param {string} pillar - Pilar do protocolo.
 * @param {string} session - Id da sessão.
 * @returns {string} Chave usada no progresso gravado.
 */
export const getSessionKey = (pillar, session) => pillar + ":" + session;

/**
 * Na demo, só as primeiras sessões abrem, sem pré-requisito; as outras ficam travadas.
 * @param {Pick<Session, "id">[]} sessions - Sessões do pilar, na ordem.
 * @param {UserData["progress"]} progress - Progresso gravado de todas as sessões.
 * @param {string} pillar - Pilar do protocolo.
 * @returns {SessionState[]} Estado de cada sessão: concluida, andamento, proxima, disponivel ou bloqueada.
 */
export function getSessionStates(sessions, progress, pillar) {
  /** @type {SessionState[]} */
  const states = sessions.map((session, i) => {
    if (i >= OPEN_SESSION_COUNT) return "blocked";
    const record = progress[getSessionKey(pillar, session.id)];
    if (record?.completedAt) return "completed";
    return record?.modules?.length ? "ongoing" : "available";
  });
  const nextIndex = states.findIndex((state) => state !== "completed");
  if (nextIndex >= 0 && states[nextIndex] === "available") states[nextIndex] = "next";
  return states;
}

/**
 * O próximo passo: a primeira sessão ainda não concluída. Fechada, ela espera treino, porque a anterior, sendo
 * anterior à primeira não concluída, já foi lida.
 * @template S
 * @param {S[]} sessions - Sessões do pilar, na ordem.
 * @param {SessionState[]} states - Estados vindos de getSessionStates.
 * @returns {S|undefined} Primeira sessão ainda não concluída.
 */
export function getCurrentSession(sessions, states) {
  const index = states.findIndex((state) => state !== "completed");
  return index < 0 ? undefined : sessions[index];
}

/**
 * @param {SessionRef} session - Sessão do catálogo.
 * @param {SessionProgress|null|undefined} record - Progresso gravado da sessão.
 * @returns {boolean} true quando todos os módulos que contam para concluir foram lidos.
 */
function canComplete(session, record) {
  return getJourneyModules(session).every((item) => record?.modules?.includes(item.id));
}

/**
 * Conclui a sessão no progresso, se o leitor já leu todas as partes dela.
 * @param {UserData} userData - Documento do aparelho; alterado no lugar.
 * @param {{sessions: SessionRef[]}} track - Trilha do protocolo, com as sessões.
 * @param {string} pillar - Pilar do protocolo.
 * @param {string} id - Id da sessão.
 * @param {string} [now] - Instante da conclusão, em ISO.
 * @throws {Error} Quando a sessão não existe neste protocolo, ou falta ler alguma parte dela.
 */
function completeSession(userData, track, pillar, id, now = new Date().toISOString()) {
  const session = track.sessions.find((item) => item.id === id);
  const key = getSessionKey(pillar, id);
  if (!session) throw new Error("Essa sessão não existe neste protocolo.");
  const record = userData.progress[key];
  if (record?.completedAt) return;
  if (!canComplete(session, record))
    throw new Error("Falta ler alguma parte desta sessão antes de concluir.");
  // `modulos: []` só vale para a sessão sem nenhuma parte a ler, que concluiria sem entrada gravada.
  userData.progress[key] = { modules: [], ...record, completedAt: now };
}

/**
 * O fim da leitura: confirma as unidades que ainda faltavam, guarda o último módulo lido e fecha a sessão.
 * @param {UserData} userData - Documento do aparelho; alterado no lugar.
 * @param {{sessions: SessionRef[]}} track - Trilha do protocolo, com as sessões.
 * @param {string} pillar - Pilar do protocolo.
 * @param {string} id - Id da sessão.
 * @throws {Error} Quando a sessão não existe ou não pode ser concluída.
 */
export function completeReading(userData, track, pillar, id) {
  const session = track.sessions.find((item) => item.id === id);
  if (!session) throw new Error("Essa sessão não existe neste protocolo.");
  const key = getSessionKey(pillar, id);
  /** @type {SessionProgress} */
  let record = userData.progress[key] || { modules: [] };
  const units = getJourneyUnits(session);
  for (const unit of units) record = confirmUnit(session, record, unit.id);
  userData.progress[key] = { ...record, lastModule: units.at(-1)?.origin?.at(-1) };
  completeSession(userData, track, pillar, id);
}

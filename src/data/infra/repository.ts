/**
 * Os dados da demo: o mesmo contrato que as telas do app pago usam, mas só treino e peso, e só nesta aba
 * (`sessionStorage`). Não há conta, IndexedDB nem cópia fora do navegador.
 */
import { useSyncExternalStore } from "react";
import { CATALOG } from "../../content/catalog.js";
import { completeReading } from "../../domain/progress.js";
import {
  createEmptyState,
  validateRecord,
  validateRecordSlot,
  type SessionProgress,
  type UserData,
  type UserRecord,
} from "../../domain/records.js";
import { answerRule12 } from "../../domain/rule12.js";
import { readSession, writeSession } from "../../lib/session-storage.ts";

const STORAGE_KEY = "lithium-demo:data";

type StoredRecord = UserRecord & { revision: number };

/** A receita de `updateRecord` devolve isto para tirar o registro. */
export const REMOVE = Symbol("remove");

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Só o peso e o Treino A na Fase 1: a demo não tem ficha para outra letra ou fase. */
const isAllowed = (record: UserRecord) =>
  record.type === "peso" ||
  (record.type === "treino" && record.workout === "A" && (record.planRef?.phase ?? 1) === 1);

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

/** Confere um registro salvo antes de usá-lo: o armazenamento pode ser editado por fora. */
function isValidStored(candidate: unknown, accepted: UserRecord[]): candidate is StoredRecord {
  if (!isObject(candidate)) return false;
  try {
    validateRecord(candidate);
    // `validateRecord` aceitou o formato: a partir daqui o dado é um registro.
    const record = candidate as unknown as StoredRecord;
    validateRecordSlot(accepted, record);
    return isAllowed(record) && Number.isInteger(record.revision);
  } catch {
    // As regras recusam lançando; um formato inesperado lança TypeError. Nos dois casos, o registro sai.
    return false;
  }
}

const isProgress = (value: unknown): value is SessionProgress =>
  isObject(value) &&
  Array.isArray(value.modules) &&
  value.modules.every((item) => typeof item === "string") &&
  (value.completedAt === undefined || typeof value.completedAt === "string");

const isAnswer = (value: unknown): value is { recordId: string; correct: boolean } =>
  isObject(value) && typeof value.recordId === "string" && typeof value.correct === "boolean";

function parseProgress(value: unknown): Record<string, SessionProgress> {
  if (!isObject(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, SessionProgress] =>
      isProgress(entry[1]),
    ),
  );
}

function parseData(raw: string | null): UserData {
  const data = createEmptyState();
  const stored = raw === null ? null : parseJson(raw);
  if (!isObject(stored)) return data;
  if (Array.isArray(stored.records))
    for (const record of stored.records)
      if (isValidStored(record, data.records)) data.records.push(record);
  data.progress = parseProgress(stored.progress);
  if (Array.isArray(stored.rule12Practice))
    data.rule12Practice = stored.rule12Practice.filter(isAnswer);
  if (typeof stored.revision === "number") data.revision = stored.revision;
  return data;
}

let state: { userData: UserData | null } = { userData: null };
const listeners = new Set<() => void>();

function publish(userData: UserData): void {
  state = { userData };
  listeners.forEach((notify) => notify());
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export const useUserData = () => useSyncExternalStore(subscribe, () => state);

export function start(): void {
  publish(parseData(readSession(STORAGE_KEY)));
}

/** Aplica a receita numa cópia: se ela lançar, nada muda. */
async function update(recipe: (userData: UserData) => void): Promise<UserData> {
  const next = structuredClone(state.userData ?? parseData(readSession(STORAGE_KEY)));
  recipe(next);
  next.revision += 1;
  writeSession(STORAGE_KEY, JSON.stringify(next));
  publish(next);
  return next;
}

const dropPractice = (userData: UserData, recordId: string) => {
  userData.rule12Practice = userData.rule12Practice?.filter((item) => item.recordId !== recordId);
};

function assertAllowed(record: UserRecord): void {
  if (!isAllowed(record)) throw new Error("Esse registro fica no app completo.");
}

export function saveRecord(record: UserRecord): Promise<UserData> {
  return update((userData) => {
    assertAllowed(record);
    validateRecord(record);
    const index = userData.records.findIndex((item) => item.id === record.id);
    const previous = userData.records[index] as StoredRecord | undefined;
    if (previous?.date !== record.date) validateRecordSlot(userData.records, record);
    const now = new Date().toISOString();
    const saved = {
      ...record,
      revision: (previous?.revision ?? 0) + 1,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    };
    if (index < 0) userData.records.push(saved);
    else userData.records[index] = saved;
  });
}

/** A receita roda sobre o registro salvo agora: dois toques seguidos não se atropelam. */
export function updateRecord(
  draft: UserRecord,
  recipe: (record: StoredRecord) => typeof REMOVE | void,
): Promise<UserData> {
  return update((userData) => {
    assertAllowed(draft);
    const index = userData.records.findIndex((item) => item.id === draft.id);
    const now = new Date().toISOString();
    const record = (
      index < 0
        ? { ...structuredClone(draft), revision: 0, createdAt: now }
        : userData.records[index]
    ) as StoredRecord;
    if (recipe(record) === REMOVE) {
      if (index >= 0) userData.records.splice(index, 1);
      dropPractice(userData, draft.id);
      return;
    }
    record.revision += 1;
    record.updatedAt = now;
    validateRecord(record);
    // A receita pode mudar letra ou fase: o que vai ser salvo também precisa ser permitido.
    assertAllowed(record);
    if (index >= 0) return;
    validateRecordSlot(userData.records, record);
    userData.records.push(record);
  });
}

export function removeRecord(id: string): Promise<UserData> {
  return update((userData) => {
    userData.records = userData.records.filter((item) => item.id !== id);
    dropPractice(userData, id);
  });
}

export function completeReadSession(pillar: string, id: string): Promise<UserData> {
  return update((userData) => {
    const track = CATALOG[pillar];
    if (track) completeReading(userData, track, pillar, id);
  });
}

export function answerPractice(recordId: string, correct: boolean): Promise<UserData> {
  return update((userData) => answerRule12(userData, recordId, correct));
}

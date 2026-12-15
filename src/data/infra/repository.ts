/**
 * Os registros da demo vivem em memória enquanto a página está aberta.
 * O contrato das telas é o mesmo do app pago.
 */
import { useSyncExternalStore } from "react";
import { CATALOG } from "../../content/catalog.js";
import { OPEN_SESSION_COUNT } from "../features.ts";
import { completeReading } from "../../domain/progress.js";
import {
  createEmptyState,
  validateRecord,
  validateRecordSlot,
  type UserData,
  type UserRecord,
} from "../../domain/records.js";
import { DEMO_PHASE, DEMO_WORKOUT, PROTOCOL } from "../../domain/workout.js";
import { answerRule12 } from "../../domain/rule12.js";
export type StoredRecord = UserRecord & { revision: number };

/** A receita de `updateRecord` devolve isto para tirar o registro. */
export const REMOVE = Symbol("remove");

const isAllowed = (record: UserRecord) =>
  record.type === "peso" ||
  (record.type === "treino" &&
    record.workout === DEMO_WORKOUT &&
    (!record.planRef ||
      (record.planRef.protocol === PROTOCOL && record.planRef.phase === DEMO_PHASE)));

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
  publish(createEmptyState());
}

/** Aplica a receita numa cópia: se ela lançar, nada muda. */
async function update(recipe: (userData: UserData) => void): Promise<UserData> {
  const next = structuredClone(state.userData ?? createEmptyState());
  recipe(next);
  next.revision += 1;
  publish(next);
  return next;
}

const dropPractice = (userData: UserData, recordId: string) => {
  userData.rule12Practice = userData.rule12Practice?.filter((item) => item.recordId !== recordId);
};

function assertAllowed(record: UserRecord): void {
  if (!isAllowed(record)) throw new Error("Esse registro fica no app completo.");
}

function assertRevision(record: StoredRecord | undefined, expected: number | null | undefined) {
  if (expected !== undefined && (record?.revision ?? null) !== expected)
    throw new Error("O registro mudou. Confira os valores e tente novamente.");
}

export function saveRecord(record: UserRecord, revision?: number | null): Promise<UserData> {
  return update((userData) => {
    assertAllowed(record);
    validateRecord(record);
    const index = userData.records.findIndex((item) => item.id === record.id);
    const previous = userData.records[index] as StoredRecord | undefined;
    assertRevision(previous, revision);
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

export function removeRecord(id: string, revision?: number): Promise<UserData> {
  return update((userData) => {
    const current = userData.records.find((item) => item.id === id) as StoredRecord | undefined;
    if (current) assertRevision(current, revision);
    userData.records = userData.records.filter((item) => item.id !== id);
    dropPractice(userData, id);
  });
}

export function completeReadSession(pillar: string, id: string): Promise<UserData> {
  return update((userData) => {
    const track = CATALOG[pillar];
    if (track?.sessions.slice(0, OPEN_SESSION_COUNT).some((session) => session.id === id))
      completeReading(userData, track, pillar, id);
  });
}

export function answerPractice(recordId: string, correct: boolean): Promise<UserData> {
  return update((userData) => answerRule12(userData, recordId, correct));
}

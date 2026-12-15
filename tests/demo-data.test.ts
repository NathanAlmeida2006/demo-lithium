// @vitest-environment jsdom
import "./setup-dom.ts";
import { expect, it, vi } from "vitest";
import {
  answerPractice,
  completeReadSession,
  removeRecord,
  saveRecord,
  start,
  updateRecord,
} from "../src/data/infra/repository.ts";
import { readStored } from "./app-harness.tsx";
import type { UserRecord } from "../src/domain/records.js";

const date = "2026-01-05";
const weight = { id: "weight", type: "peso", date, kg: 72 } as const;
const workout: UserRecord = {
  id: "workout",
  type: "treino",
  date,
  workout: "A",
  state: "draft",
  exercises: [{ name: "Agachamento goblet", unit: "reps", sets: [{ load: 12, reps: 12 }] }],
};
const locked: UserRecord[] = [
  {
    id: "sleep",
    type: "sono",
    date,
    wentToBed: "2026-01-04T23:00",
    gotUp: "2026-01-05T07:00",
    feeling: 4,
  },
  { id: "diet", type: "dieta", date, blocks: 4 },
];

it("keeps records and the opening progress in memory until a fresh start", async () => {
  const read = vi.spyOn(Storage.prototype, "getItem");
  const write = vi.spyOn(Storage.prototype, "setItem");
  await saveRecord(weight);
  await saveRecord(workout);
  await completeReadSession("hipertrofia", "s00-abertura");
  await completeReadSession("hipertrofia", "s01-primeira-vitoria");

  expect(readStored()?.records.map(({ id }) => id)).toEqual(["weight", "workout"]);
  expect(Object.keys(readStored()?.progress ?? {})).toEqual(["hipertrofia:s00-abertura"]);
  expect(read).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
  start();
  expect(readStored()).toMatchObject({ records: [], progress: {} });
  expect(window.sessionStorage.length).toBe(0);
  expect(window.localStorage.length).toBe(0);
});

it.each(locked)("refuses $type records at both write entry points", async (record) => {
  await saveRecord(weight);
  await expect(saveRecord(record)).rejects.toThrow("Esse registro fica no app completo.");
  await expect(updateRecord(record, () => {})).rejects.toThrow(
    "Esse registro fica no app completo.",
  );
  expect(readStored()?.records).toMatchObject([weight]);
});

it.each([
  ["B", 1],
  ["C", 1],
  ["D", 1],
  ["A", 2],
  ["A", 3],
] as const)("refuses workout %s in phase %i", async (letter, phase) => {
  const lockedWorkout = {
    ...workout,
    workout: letter,
    planRef: { protocol: "hipertrofia", phase },
  } as const;
  await saveRecord(workout);
  await expect(saveRecord(lockedWorkout)).rejects.toThrow("Esse registro fica no app completo.");
  await expect(updateRecord(lockedWorkout, () => {})).rejects.toThrow(
    "Esse registro fica no app completo.",
  );
  await expect(
    updateRecord(workout, (record) => {
      Object.assign(record, lockedWorkout);
    }),
  ).rejects.toThrow("Esse registro fica no app completo.");
  expect(readStored()?.records).toMatchObject([{ workout: "A" }]);
});

it("updates and removes records using their current revision", async () => {
  await saveRecord(weight, null);
  await saveRecord({ ...weight, kg: 73 }, 1);
  await expect(saveRecord(weight, 1)).rejects.toThrow("O registro mudou.");
  await expect(removeRecord(weight.id, 1)).rejects.toThrow("O registro mudou.");
  expect(readStored()?.records).toMatchObject([{ ...weight, kg: 73, revision: 2 }]);
  await removeRecord(weight.id, 2);
  expect(readStored()?.records).toEqual([]);
});

it("keeps the first practice answer and clears it with the workout", async () => {
  await saveRecord(workout);
  await answerPractice(workout.id, true);
  await answerPractice(workout.id, false);
  expect(readStored()?.rule12Practice).toEqual([{ recordId: workout.id, correct: true }]);
  await removeRecord(workout.id);
  expect(readStored()?.rule12Practice).toEqual([]);
});

// @vitest-environment jsdom
import "./setup-dom.ts";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { buildExampleData } from "../src/data/example-data.ts";
import {
  answerPractice,
  removeRecord,
  saveRecord,
  start,
  updateRecord,
  useUserData,
} from "../src/data/infra/repository.ts";
import { validateRecord, type UserData, type UserRecord } from "../src/domain/records.js";

const DATA_KEY = "lithium-demo:data";
const DAY = "2026-01-05";

const weight: UserRecord = { id: "weight", type: "peso", date: DAY, kg: 72 };
const workout: UserRecord = {
  id: "workout",
  type: "treino",
  date: DAY,
  workout: "A",
  state: "draft",
  exercises: [{ name: "Agachamento goblet", unit: "reps", sets: [{ load: 12, reps: 12 }] }],
};
const PHASE = (phase: number) => ({ protocol: "hipertrofia", phase });
const sleep: UserRecord = {
  id: "sleep",
  type: "sono",
  date: DAY,
  wentToBed: "2026-01-04T23:00",
  gotUp: "2026-01-05T07:00",
  feeling: 4,
};
const diet: UserRecord = { id: "diet", type: "dieta", date: DAY, blocks: 4 };

function load(): UserData {
  const { result } = renderHook(() => useUserData());
  act(() => start());
  return result.current.userData as UserData;
}

const getIds = (data: UserData) => data.records.map((record) => record.id);

describe("stored data is validated", () => {
  it("keeps only valid workout and weight records", () => {
    const stored = [
      { ...weight, revision: 1 },
      { ...workout, revision: 2 },
      { ...sleep, revision: 1 },
      { ...diet, revision: 1 },
      { ...weight, id: "too-light", kg: 5, revision: 1 },
      { ...weight, id: "no-revision" },
      { ...weight, id: "bad-date", date: "2026-02-31", revision: 1 },
      { ...workout, id: "no-exercises", exercises: [], revision: 1 },
      { ...workout, id: "bad-shape", exercises: [null], revision: 1 },
      { ...weight, id: "unknown", type: "constructor", revision: 1 },
      null,
      "text",
      [],
    ];
    window.sessionStorage.setItem(DATA_KEY, JSON.stringify({ records: stored }));
    expect(getIds(load())).toEqual(["weight", "workout"]);
  });

  it("drops stored workouts B to D and phases 2 and 3; a missing phase counts as 1", () => {
    const stored = [
      { ...workout, id: "b", workout: "B" },
      { ...workout, id: "c", workout: "C" },
      { ...workout, id: "d", workout: "D" },
      { ...workout, id: "phase-2", planRef: PHASE(2) },
      { ...workout, id: "phase-3", planRef: PHASE(3) },
      { ...workout, id: "b-phase-1", workout: "B", planRef: PHASE(1) },
      { ...workout, id: "no-plan" },
      { ...workout, id: "phase-1", planRef: PHASE(1) },
    ].map((record) => ({ ...record, revision: 1 }));
    window.sessionStorage.setItem(DATA_KEY, JSON.stringify({ records: stored }));
    expect(getIds(load())).toEqual(["no-plan", "phase-1"]);
  });

  it("drops stored records beyond the daily limit and with a non-integer revision", () => {
    const stored = [
      ...["w1", "w2", "w3", "w4"].map((id) => ({ ...weight, id, revision: 1 })),
      { ...weight, id: "text-revision", date: "2026-01-06", revision: "1" },
      { ...weight, id: "fraction-revision", date: "2026-01-06", revision: 1.5 },
    ];
    window.sessionStorage.setItem(DATA_KEY, JSON.stringify({ records: stored }));
    expect(getIds(load())).toEqual(["w1", "w2", "w3"]);
  });

  it.each(["{broken", "null", "[]", '"text"', '{"records":"x","progress":[1],"revision":"7"}'])(
    "starts empty from %s",
    (raw) => {
      window.sessionStorage.setItem(DATA_KEY, raw);
      const data = load();
      expect(data.records).toEqual([]);
      expect(data.progress).toEqual({});
      expect(data.revision).toBe(0);
    },
  );

  it("drops malformed progress and practice answers one by one", () => {
    window.sessionStorage.setItem(
      DATA_KEY,
      JSON.stringify({
        progress: {
          good: { modules: ["a"] },
          noModules: {},
          badModule: { modules: [1] },
          badDate: { modules: [], completedAt: 5 },
        },
        rule12Practice: [{ recordId: "w", correct: true }, { recordId: "w", correct: "yes" }, null],
      }),
    );
    const data = load();
    expect(Object.keys(data.progress)).toEqual(["good"]);
    expect(data.rule12Practice).toEqual([{ recordId: "w", correct: true }]);
  });
});

describe("writes", () => {
  it("round-trips workout and weight through sessionStorage only", async () => {
    load();
    await act(async () => void (await saveRecord(weight)));
    await act(async () => void (await saveRecord(workout)));
    expect(getIds(load())).toEqual(["weight", "workout"]);
    expect(window.sessionStorage.getItem(DATA_KEY)).toContain('"id":"weight"');
    expect(window.localStorage.length).toBe(0);
    expect(document.cookie).toBe("");
  });

  const REFUSED: [name: string, record: UserRecord][] = [
    ["sleep", sleep],
    ["diet", diet],
    ["workout B", { ...workout, workout: "B" }],
    ["workout C", { ...workout, workout: "C" }],
    ["workout D", { ...workout, workout: "D" }],
    ["phase 2", { ...workout, planRef: PHASE(2) }],
    ["phase 3", { ...workout, planRef: PHASE(3) }],
  ];

  it("saves Workout A with an explicit phase 1", async () => {
    load();
    await act(async () => void (await saveRecord({ ...workout, planRef: PHASE(1) })));
    expect(getIds(load())).toEqual(["workout"]);
  });

  it.each(REFUSED)("refuses to save %s", async (_name, record) => {
    load();
    await act(async () => void (await saveRecord(weight)));
    const before = window.sessionStorage.getItem(DATA_KEY);
    await expect(saveRecord(record)).rejects.toThrow("Esse registro fica no app completo.");
    await expect(updateRecord(record, () => {})).rejects.toThrow(
      "Esse registro fica no app completo.",
    );
    expect(window.sessionStorage.getItem(DATA_KEY)).toBe(before);
    expect(getIds(load())).toEqual(["weight"]);
  });

  type Recipe = Parameters<typeof updateRecord>[1];
  const FORBIDDEN_CHANGES: [name: string, recipe: Recipe][] = [
    [
      "workout B",
      (record) => {
        if (record.type === "treino") record.workout = "B";
      },
    ],
    [
      "phase 2",
      (record) => {
        if (record.type === "treino") record.planRef = PHASE(2);
      },
    ],
  ];

  describe.each(FORBIDDEN_CHANGES)("a recipe that turns a record into %s", (_name, recipe) => {
    it.each([
      ["a stored workout", true],
      ["a new draft", false],
    ])("is refused on %s and changes nothing", async (_target, isStored) => {
      const { result } = renderHook(() => useUserData());
      act(() => start());
      await act(async () => void (await saveRecord(isStored ? workout : weight)));
      const storedBefore = window.sessionStorage.getItem(DATA_KEY);
      const shownBefore = structuredClone(result.current.userData);

      await expect(updateRecord(workout, recipe)).rejects.toThrow(
        "Esse registro fica no app completo.",
      );

      expect(window.sessionStorage.getItem(DATA_KEY)).toBe(storedBefore);
      expect(result.current.userData).toEqual(shownBefore);
    });
  });

  it("keeps only the first practice answer and drops it with its removed workout", async () => {
    load();
    await act(async () => void (await saveRecord(weight)));
    await act(async () => void (await saveRecord(workout)));
    await act(async () => void (await answerPractice("workout", true)));
    await act(async () => void (await answerPractice("workout", false)));
    expect(load().rule12Practice).toEqual([{ recordId: "workout", correct: true }]);

    await act(async () => void (await removeRecord("workout")));
    const data = load();
    expect(getIds(data)).toEqual(["weight"]);
    expect(data.rule12Practice).toEqual([]);
  });

  const STORAGE_FAILURES: [name: string, breakStorage: () => void][] = [
    ["null", () => vi.stubGlobal("sessionStorage", null)],
    [
      "blocked",
      () =>
        vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
          throw new DOMException("refused", "SecurityError");
        }),
    ],
    [
      "full",
      () =>
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new DOMException("refused", "QuotaExceededError");
        }),
    ],
  ];

  it.each(STORAGE_FAILURES)("keeps weights in memory when storage is %s", async (_name, fail) => {
    // Módulo novo: a reserva em memória não vaza para os outros testes.
    vi.resetModules();
    const repository = await import("../src/data/infra/repository.ts");
    fail();
    const { result } = renderHook(() => repository.useUserData());
    act(() => repository.start());
    await act(async () => void (await repository.saveRecord(weight)));
    act(() => repository.start());
    expect(getIds(result.current.userData as UserData)).toEqual(["weight"]);
  });
});

describe("example history", () => {
  it("is invented, valid, never in the future and never written", () => {
    const today = "2026-03-18";
    const { records } = buildExampleData(today);
    expect(records.length).toBeGreaterThan(50);
    expect(records.filter((record) => record.date > today)).toEqual([]);
    expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
    for (const record of records)
      expect(() => validateRecord(record, { ateHoje: false })).not.toThrow();
    expect(window.sessionStorage.length).toBe(0);
  });
});

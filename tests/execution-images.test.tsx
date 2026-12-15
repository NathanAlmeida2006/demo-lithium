// @vitest-environment jsdom
import "./setup-dom.ts";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  EXERCISE_CATEGORIES,
  getExerciseImages,
  getFullImage,
  getPatternImages,
} from "../src/content/exercises.js";
import hipertrofia from "../src/content/hipertrofia.json";

describe("execution images", () => {
  it("ships both sizes for the exercise library and workout plan", () => {
    const workoutIds = hipertrofia.plan.sheets.flatMap(({ exercises }) =>
      exercises.flatMap(({ exerciseId, substitutes }) => [
        exerciseId,
        ...substitutes.options.map((option) => option.exerciseId),
      ]),
    );
    const shown = [...Object.keys(hipertrofia.exerciseLibrary), ...workoutIds];
    const reachable = [
      ...EXERCISE_CATEGORIES.flatMap(getPatternImages),
      ...shown.flatMap(getExerciseImages),
    ];
    expect(shown.filter((id) => !getExerciseImages(id).length)).toEqual([]);
    for (const src of new Set(reachable)) {
      expect(existsSync("public" + src), src).toBe(true);
      expect(existsSync("public" + getFullImage(src)), src).toBe(true);
    }
  });
});

import { describe, expect, it } from "vitest";
import { CATALOG } from "../src/content/catalog.js";
import { EXERCISE_CATEGORIES } from "../src/content/exercises.js";
import hipertrofia from "../src/content/hipertrofia.json";

// O bundle é público: o que está travado não pode nem ir no pacote.
describe("generated content subset", () => {
  it.each(["hipertrofia", "dieta", "sono"])(
    "%s ships session content only for the opening",
    (pillar) => {
      const { sessions } = CATALOG[pillar];
      expect(sessions.map((session) => session.number)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(sessions[0].modules.length).toBeGreaterThan(0);
      for (const session of sessions.slice(1)) {
        expect(session.modules, session.id).toEqual([]);
        expect(session.units, session.id).toBeUndefined();
      }
    },
  );

  it("ships only Workout A and phase 1", () => {
    const { phases, sheets } = hipertrofia.plan;
    expect(phases.map((phase) => phase.id)).toEqual([1]);
    expect(sheets.map((sheet) => sheet.id)).toEqual(["A"]);
    expect(phases[0].name).toBe("Aprender");
    expect(sheets[0].exercises.map(({ sets }) => sets)).toEqual(Array(6).fill(2));
  });

  it("ships readable text only for the six movement guides", () => {
    const modules = hipertrofia.sessions.flatMap((session) => session.modules);
    expect(modules.filter((item) => "text" in item).map((item) => item.id)).toEqual([
      "modulo-02-agachar",
      "modulo-03-empurrar",
      "modulo-04-puxar",
      "modulo-05-dobradica",
      "modulo-06-empurrar-na-vertical",
      "modulo-07-acessorios",
    ]);
  });

  it("ships a practice record with only what the screen reads", () => {
    const { practiceRecord } = hipertrofia;
    expect(Object.keys(practiceRecord).sort()).toEqual([
      "confirmation",
      "feedbackItems",
      "id",
      "options",
      "origin",
      "question",
      "type",
    ]);
    expect(practiceRecord.origin).toEqual({ part: "A Regra do 12" });
  });

  it("ships no editorial backing and no internal source path", () => {
    expect(JSON.stringify([hipertrofia, CATALOG])).not.toMatch(
      /"backing"|\.md\b|dossie-|01-lithium\//i,
    );
  });

  it("still names every card of the Exercises tab", () => {
    const names: Record<string, { name: string }> = hipertrofia.exerciseLibrary;
    const unnamed = EXERCISE_CATEGORIES.flatMap((category) => category.exercises).filter(
      (id) => !names[id]?.name,
    );
    expect(unnamed).toEqual([]);
  });
});

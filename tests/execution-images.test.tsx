// @vitest-environment jsdom
import "./setup-dom.ts";
import { readdirSync } from "node:fs";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  EXERCISE_CATEGORIES,
  getExerciseImages,
  getPatternImages,
} from "../src/content/exercises.js";
import hipertrofia from "../src/content/hipertrofia.json";
import { buildPages } from "../src/screens/posters/s01.jsx";

const WORKOUT_A_IDS = hipertrofia.plan.sheets[0].exercises.flatMap((exercise) => [
  exercise.exerciseId,
  ...exercise.substitutes.options.map((option) => option.exerciseId),
]);
const SHOWN_IDS = [
  ...EXERCISE_CATEGORIES.flatMap((category) => category.exercises),
  ...WORKOUT_A_IDS,
];

/** As imagens que o cartaz da sessão 01 pede de verdade: os ids dele não são exportados. */
function renderPosterImages() {
  const { container } = render(
    <>
      {buildPages(() => {}).map((page, index) => (
        <section key={index}>{page}</section>
      ))}
    </>,
  );
  return [...container.querySelectorAll("img")];
}

// Um conjunto só: a pasta é pública, então sobra é arquivo publicado à toa e falta é imagem quebrada.
describe("execution images", () => {
  it("gives every listed exercise, Workout A movement and substitute its own image", () => {
    expect(WORKOUT_A_IDS).toHaveLength(18);
    // Sem imagem própria a tela cai na reserva ou na foto do padrão, sem erro nenhum.
    expect(SHOWN_IDS.filter((id) => getExerciseImages(id).length === 0)).toEqual([]);
  });

  it("shows an image on each of the six exercise pages of session 01", () => {
    const names = renderPosterImages().map((image) => image.alt.split(",")[0]);
    expect([...new Set(names)]).toEqual([
      "Goblet",
      "Supino com halteres",
      "Remada máquina",
      "Desenvolvimento",
      "Rosca direta",
      "Prancha",
    ]);
  });

  it("ships exactly the files the app can request: none unused, none missing", () => {
    const reachable = new Set([
      ...EXERCISE_CATEGORIES.flatMap(getPatternImages),
      ...SHOWN_IDS.flatMap(getExerciseImages),
      ...renderPosterImages().map((image) => image.getAttribute("src")),
    ]);
    const shipped = readdirSync("public/execution/images").map(
      (file) => `/execution/images/${file}`,
    );
    expect(shipped.sort()).toEqual([...reachable].sort());
  });
});

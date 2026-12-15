import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { expect, vi } from "vitest";
import { App } from "../src/app/App.jsx";
import { saveRecord, useUserData } from "../src/data/infra/repository.ts";
import type { UserRecord } from "../src/domain/records.js";

export const SLOW = { timeout: 4000 };

export const ADD_TO_CART = [
  "AddToCart",
  { content_name: "lithium_pro_paywall", value: 79.99, currency: "BRL" },
];

/** O título é o mesmo em toda oferta, escrito à mão: não é lido do código testado. */
const TITLE = "Lithium completo";
export const PAYWALL_TITLES = {
  week_2: TITLE,
  diet: TITLE,
  sleep: TITLE,
  consistency: TITLE,
  kit: TITLE,
  vibe: TITLE,
  settings: TITLE,
  profile: TITLE,
  topbar_unlock: TITLE,
};
export type Feature = keyof typeof PAYWALL_TITLES;

export function renderApp(hash: string) {
  window.location.hash = hash;
  const track = vi.fn();
  window.zaraz = { track };
  const view = render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  return { ...view, track };
}

/** Espera o `hashchange` chegar ao App: o ouvinte daqui entra depois do dele. */
export const goTo = (hash: string) =>
  act(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener("hashchange", () => resolve(), { once: true });
        window.location.hash = hash;
      }),
  );

export const findTitle = (name: RegExp | string) =>
  screen.findByRole("heading", { level: 1, name }, SLOW);

export async function click(element: HTMLElement) {
  await act(async () => void fireEvent.click(element));
}

/** Toca numa trava e confere o título do Paywall e os dois eventos, nesta ordem; depois fecha. */
export async function expectLock(
  element: HTMLElement,
  feature: Feature,
  track: ReturnType<typeof vi.fn>,
) {
  track.mockClear();
  await click(element);
  const dialog = screen.getByRole("dialog", { name: PAYWALL_TITLES[feature] });
  expect(track.mock.calls).toEqual([["Demo_LockedFeatureClick", { feature }], ADD_TO_CART]);
  await click(within(dialog).getByRole("button", { name: "Fechar" }));
  expect(screen.queryByRole("link", { name: /Comprar acesso vitalício/ })).toBeNull();
}

export const readStored = () => {
  const { result, unmount } = renderHook(useUserData);
  const snapshot = result.current.userData;
  unmount();
  return snapshot as {
    records: {
      id: string;
      type: string;
      state?: string;
      workout?: string;
      exercises?: {
        exerciseId: string;
        originId?: string;
        sets: { load?: number; reps: number }[];
      }[];
    }[];
    progress: Record<string, { completedAt?: string }>;
    rule12Practice?: { recordId: string; correct: boolean }[];
  } | null;
};

export const seedRecords = (records: UserRecord[]) =>
  act(async () => {
    for (const record of records) await saveRecord(record);
  });

/** Treino A sintético, só com o agachamento. */
export const buildWorkout = (
  id: string,
  date: string,
  state: "draft" | "finished",
  sets: { load?: number; reps: number }[],
) => ({
  id,
  type: "treino" as const,
  date,
  state,
  workout: "A" as const,
  revision: 1,
  createdAt: `${date}T10:00:00.000Z`,
  exercises: [
    { exerciseId: "agachamento-goblet", name: "Agachamento goblet", unit: "reps" as const, sets },
  ],
});

/** Confirma a próxima série do exercício aberto e espera o contador da ficha andar. */
export async function logNextSet(expectedCount: number) {
  await click(await screen.findByRole("button", { name: /^Série \d de 2 feita$/ }, SLOW));
  const unit = expectedCount === 1 ? "série anotada" : "séries anotadas";
  if (expectedCount < 12) await screen.findByText(`${expectedCount} ${unit} de 12`);
}

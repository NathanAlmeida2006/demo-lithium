import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { expect, vi } from "vitest";
import { App } from "../src/app/App.jsx";
import { start } from "../src/data/infra/repository.ts";

export const SLOW = { timeout: 4000 };

export const DATA_KEY = "lithium-demo:data";

export const ADD_TO_CART = [
  "AddToCart",
  { content_name: "lithium_pro_paywall", value: 79.99, currency: "BRL" },
];

/** Os títulos vêm da especificação, escritos à mão: não são lidos do código testado. */
const DEFAULT_TITLE = "Chega de improviso. Desbloqueie o sistema completo.";
export const PAYWALL_TITLES = {
  week_2: "A Semana 1 é só o aquecimento. Desbloqueie a progressão real.",
  diet: "Bata sua proteína sem virar refém de marmita.",
  sleep: "Recupere de verdade para o treino render.",
  consistency: "Faltou um dia? O plano de retorno mostra como seguir sem perder o ritmo.",
  kit: DEFAULT_TITLE,
  vibe: DEFAULT_TITLE,
  settings: DEFAULT_TITLE,
  profile: DEFAULT_TITLE,
  topbar_unlock: DEFAULT_TITLE,
};
export type Feature = keyof typeof PAYWALL_TITLES;

export function renderApp(hash: string) {
  window.location.hash = hash;
  const track = vi.fn();
  window.zaraz = { track };
  // O repositório guarda o documento no módulo; no navegador, recarregar zera os dois. Sem reler o armazenamento,
  // o primeiro desenho mostraria os dados do teste anterior.
  start();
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
  expect(screen.queryByRole("link", { name: /DESBLOQUEAR ACESSO COMPLETO/ })).toBeNull();
}

export const readStored = () =>
  JSON.parse(window.sessionStorage.getItem(DATA_KEY) ?? "null") as {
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

export const seedRecords = (records: object[]) =>
  window.sessionStorage.setItem(
    DATA_KEY,
    JSON.stringify({ records, progress: {}, revision: records.length }),
  );

/** Treino A sintético, só com o agachamento. */
export const buildWorkout = (
  id: string,
  date: string,
  state: "draft" | "finished",
  sets: { load?: number; reps: number }[],
) => ({
  id,
  type: "treino",
  date,
  state,
  workout: "A",
  revision: 1,
  createdAt: `${date}T10:00:00.000Z`,
  exercises: [{ exerciseId: "agachamento-goblet", name: "Agachamento goblet", unit: "reps", sets }],
});

/** Confirma a próxima série do exercício aberto e espera o contador da ficha andar. */
export async function logNextSet(expectedCount: number) {
  await click(await screen.findByRole("button", { name: /^Série \d de 2 feita$/ }, SLOW));
  const unit = expectedCount === 1 ? "série anotada" : "séries anotadas";
  if (expectedCount < 12) await screen.findByText(`${expectedCount} ${unit} de 12`);
}

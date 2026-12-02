import { DEMO_VIBE } from "../../data/demo-vibe.ts";

/**
 * Na demo o mural é uma cópia fixa: não há leitura pela rede.
 * @returns {import("../../domain/vibe.js").Vibe} O mural do Social Vibe.
 */
export function useVibe() {
  return DEMO_VIBE;
}

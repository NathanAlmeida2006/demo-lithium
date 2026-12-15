import { DEMO_VIBE } from "../../data/demo-vibe.ts";

/**
 * Na demo o mural é uma cópia fixa, a mesma da landing: não há leitura pela rede.
 * @returns {import("../../data/demo-vibe.ts").DemoVibe} O mural do Social Vibe.
 */
export function useVibe() {
  return DEMO_VIBE;
}

import { useEffect, useState } from "react";
import { CATALOG } from "../content/catalog.js";
import { readSession, writeSession } from "../lib/session-storage.ts";

const PROTOCOL_KEY = "lithium-demo:protocol";

export const DEFAULT_PILLAR = "hipertrofia";

/**
 * O protocolo que pinta o app inteiro, e continua pintando ao sair dele; sem escolha, o vermelho da hipertrofia.
 * Trocado já no render, e não num efeito: a troca de protocolo não pinta um quadro com o tema anterior.
 * @param {string|null|false} target - Protocolo da tela aberta; falso quando a tela não tem protocolo.
 * @returns {string} O protocolo que pinta o app neste momento.
 */
export function usePillarTheme(target) {
  const [themePillar, setThemePillar] = useState(() => {
    const stored = readSession(PROTOCOL_KEY);
    return stored && Object.hasOwn(CATALOG, stored) ? stored : DEFAULT_PILLAR;
  });
  if (target && target !== themePillar) setThemePillar(target);
  useEffect(() => {
    if (target) writeSession(PROTOCOL_KEY, target);
  }, [target]);
  return themePillar;
}

import { useState } from "react";

export const DEFAULT_PILLAR = "hipertrofia";

/**
 * O protocolo que pinta o app inteiro, e continua pintando ao sair dele; sem escolha, o vermelho da hipertrofia.
 * Trocado já no render, e não num efeito: a troca de protocolo não pinta um quadro com o tema anterior.
 * @param {string|null|false} target - Protocolo da tela aberta; falso quando a tela não tem protocolo.
 * @returns {string} O protocolo que pinta o app neste momento.
 */
export function usePillarTheme(target) {
  const [themePillar, setThemePillar] = useState(DEFAULT_PILLAR);
  if (target && target !== themePillar) setThemePillar(target);
  return themePillar;
}

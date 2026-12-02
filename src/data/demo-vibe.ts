import type { Vibe } from "../domain/vibe.js";

/**
 * Cópia fixa do mural de 25/11/2026: só o vídeo em destaque é real. O resto aparece como cartão travado,
 * sem título nem capa.
 */
export const DEMO_VIBE: Vibe = {
  headline: {
    type: "video",
    title:
      "INVADIMOS A LIVE DO BISTECONE DE UM JEITO DIFERENTE KKKKKKKK - BALESTRIN JOGOU GTA 6 !!!",
    source: "Renato Cariani",
    url: "https://www.youtube.com/watch?v=ZNfu_NBx3-I",
    date: "2026-11-25",
    thumb: "/vibe/0c848423c9b1.jpg",
  },
  clips: [],
  lastUpdatedAt: "2026-11-25",
};

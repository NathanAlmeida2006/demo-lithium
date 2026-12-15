/**
 * O mural do Social Vibe na demo, o mesmo da landing: os títulos e legendas explicam o mural, não são vídeos nem
 * notícias reais, e as capas são arte do próprio Lithium. Nada aqui é conteúdo de terceiros licenciado.
 */
export type DemoVibeCard = {
  title: string;
  source: string;
  /** Capa em `/vibe/`. */
  cover: string;
  /** Enquadramento da capa (`object-position`). */
  position: string;
};

export type DemoVibe = {
  videos: (DemoVibeCard & { avatar: string })[];
  shorts: DemoVibeCard[];
  news: (DemoVibeCard & { summary: string })[];
};

export const DEMO_VIBE: DemoVibe = {
  videos: [
    {
      title: "Os canais de treino que você acompanha, reunidos num só lugar",
      source: "Vídeos · atualizados 3x ao dia",
      cover: "/vibe/vibe-1.webp",
      position: "50% 25%",
      avatar: "/vibe/avatar-1.webp",
    },
    {
      title: "Um toque e o vídeo abre no YouTube, em outra aba, fora do app",
      source: "Você volta ao treino quando quiser",
      cover: "/vibe/vibe-2.webp",
      position: "50% 20%",
      avatar: "/vibe/avatar-2.webp",
    },
  ],
  shorts: [
    {
      title: "Shorts para ver entre uma série e outra",
      source: "Role de lado",
      cover: "/vibe/vibe-3.webp",
      position: "40% 50%",
    },
    {
      title: "Treino em 30 segundos, sem se perder na rede social",
      source: "Abre fora do app",
      cover: "/vibe/vibe-4.webp",
      position: "50% 50%",
    },
  ],
  news: [
    {
      title: "As notícias do fisiculturismo, sem abrir a rede social",
      summary:
        "O mural reúne vídeos, Shorts e manchetes num só lugar. Você vê o que importa, abre o que quiser e volta pro treino com a cabeça no jogo.",
      source: "Notícias · abre fora do app",
      cover: "/vibe/vibe-5.webp",
      position: "50% 30%",
    },
  ],
};

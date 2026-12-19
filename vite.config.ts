import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Sem plugin de PWA: a instalação e o service worker são exclusivos do app pago.
export default defineConfig({
  // Tailwind sem otimização e CSS pelo esbuild, como no app pago: o Lightning CSS reescreve cores.
  plugins: [react(), tailwindcss({ optimize: false })],
  build: {
    target: "es2020",
    cssMinify: "esbuild",
    assetsInlineLimit: 2048,
    rolldownOptions: {
      output: {
        // Sem hash no que o index.html pede: o Instagram pode abrir a página que guardou antes da última publicação,
        // e cada publicação tira do ar os nomes com hash da anterior. Sem o arquivo, a tela fica branca.
        entryFileNames: "app.js",
        assetFileNames: (asset) =>
          asset.names.includes("index.css") ? "app.css" : "assets/[name]-[hash][extname]",
      },
    },
  },
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
});

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { assertCheckoutUrl } from "./scripts/checkout-url.mjs";

// Sem plugin de PWA: a instalação e o service worker são exclusivos do app pago.
export default defineConfig(({ mode }) => {
  assertCheckoutUrl(loadEnv(mode, process.cwd(), "VITE_").VITE_HOTMART_CHECKOUT_URL);
  return {
    // Tailwind sem otimização e CSS pelo esbuild, como no app pago: o Lightning CSS reescreve cores.
    plugins: [react(), tailwindcss({ optimize: false })],
    // O ano do rodapé do método (`method/`), como na landing: escrito no build, igual para todos.
    define: { __ANO__: JSON.stringify(new Date().getFullYear()) },
    build: {
      target: "es2020",
      cssMinify: "esbuild",
      assetsInlineLimit: 2048,
      // Duas páginas: a demo e o método (`/metodo.html`), a cópia da landing que o Paywall abre sem sair do código local.
      rollupOptions: { input: { main: "index.html", metodo: "metodo.html" } },
    },
    test: { include: ["tests/**/*.test.{ts,tsx}"] },
  };
});

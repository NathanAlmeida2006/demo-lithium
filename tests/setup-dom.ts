import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

/**
 * O jsdom não tem `showModal`, `close`, `scrollIntoView` nem canvas. O `<dialog>` simulado só abre, fecha e
 * dispara `close`: prender o foco, devolvê-lo e fechar com Esc são do navegador, e não ficam provados aqui.
 */
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
Element.prototype.scrollIntoView = () => {};
/** Um contexto 2D que aceita qualquer chamada e não desenha. O WebGL segue indisponível. */
const noopContext: unknown = new Proxy(() => noopContext, {
  get: () => noopContext,
  set: () => true,
});
HTMLCanvasElement.prototype.getContext = ((kind: string) =>
  kind === "2d" ? noopContext : null) as typeof HTMLCanvasElement.prototype.getContext;
window.scrollTo = () => {};
Element.prototype.scrollTo = () => {};
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.assign(window, { ResizeObserver: NoopObserver, IntersectionObserver: NoopObserver });
// "Movimento reduzido" ligado: os testes não esperam animação.
window.matchMedia = (query: string) =>
  ({
    matches: query.includes("reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }) as unknown as MediaQueryList;

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  delete window.zaraz;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

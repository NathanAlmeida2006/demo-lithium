import { cleanup } from "@testing-library/react";
import { start } from "../src/data/infra/repository.ts";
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
/**
 * A leitura da sessão só monta as páginas depois que o navegador mede o cartaz (`usePosterSheets`). O jsdom não tem
 * layout: o observador avisa uma vez, ao observar a área de leitura, e as medidas vêm zeradas, então cada cartaz cabe
 * numa página só e a contagem de páginas é a do desenho (a área de leitura finge ter altura de sobra).
 */
const nativeClientHeight = Object.getOwnPropertyDescriptor(Element.prototype, "clientHeight")!;
Object.defineProperty(HTMLElement.prototype, "clientHeight", {
  configurable: true,
  get(this: HTMLElement) {
    return this.id === "reader-pages" ? 100000 : (nativeClientHeight.get?.call(this) ?? 0);
  },
});
class ReaderObserver {
  constructor(private callback: ResizeObserverCallback) {}
  unobserve() {}
  disconnect() {}
  observe(target: Element) {
    if (target.id === "reader-pages")
      queueMicrotask(() => this.callback([], this as unknown as ResizeObserver));
  }
}
Object.assign(window, { ResizeObserver: ReaderObserver, IntersectionObserver: NoopObserver });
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
  start();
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

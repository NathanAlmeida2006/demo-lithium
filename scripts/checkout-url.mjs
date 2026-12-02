/**
 * Barra o build quando a URL de checkout definida no ambiente não é um produto da Hotmart.
 * Vazia, vale o padrão de `src/config/env.ts`.
 * @param {string|undefined} value - Valor de `VITE_HOTMART_CHECKOUT_URL`.
 * @returns {void}
 */
export function assertCheckoutUrl(value) {
  if (!value) return;
  const url = URL.canParse(value) ? new URL(value) : null;
  const isHotmartProduct =
    url !== null &&
    url.protocol === "https:" &&
    url.host === "pay.hotmart.com" &&
    !url.username &&
    !url.password &&
    /^\/[A-Z0-9]+$/.test(url.pathname);
  if (!isHotmartProduct) throw new Error("invalid_checkout_url: VITE_HOTMART_CHECKOUT_URL");
}

/** URL pública do checkout. O build falha se a variável não for um produto da Hotmart (`scripts/checkout-url.mjs`). */
export const HOTMART_CHECKOUT_URL =
  import.meta.env.VITE_HOTMART_CHECKOUT_URL || "https://pay.hotmart.com/Y108171272A";

export const LP_URL = "https://lithium.app.br";
export const APP_URL = "https://app.lithium.app.br";

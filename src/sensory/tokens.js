/**
 * Le as duracoes e curvas do CSS, em vez de repeti-las aqui.
 *
 * RNF-L17 nao admite valor solto: os tokens de movimento vivem em
 * `tokens/motion.css`, que e traducao do mestre visual §10. Duplicar
 * "180ms" neste arquivo criaria a segunda fonte da verdade que o RNF-G16
 * proibe, e ela envelheceria em silencio.
 */
/** @type {Record<string, number>} */
const DEFAULTS = {
  "--motion-fast": 120,
  "--motion-base": 180,
  "--motion-slow": 280,
  "--motion-celebration": 320,
  // Coreografia (REF-48, tokens locais pendentes de promoção - ver motion.css).
  "--motion-layout": 780,
  "--motion-stagger": 75,
};

/** @type {Record<string, number>|null} */
let cache = null;

/**
 * Duração de um token de movimento, lida do CSS; cai na constante de reserva se o CSS não der um valor.
 * @param {string} name - Propriedade CSS, como `--motion-fast`.
 * @returns {number} Duração em milissegundos.
 */
export function getDuration(name) {
  if (typeof window === "undefined") return DEFAULTS[name];
  if (!cache) {
    cache = {};
    const style = getComputedStyle(document.documentElement);
    for (const key of Object.keys(DEFAULTS)) {
      const raw = style.getPropertyValue(key).trim();
      const ms = raw.endsWith("ms")
        ? parseFloat(raw)
        : raw.endsWith("s")
          ? parseFloat(raw) * 1000
          : NaN;
      cache[key] = Number.isFinite(ms) ? ms : DEFAULTS[key];
    }
  }
  return cache[name];
}

/**
 * Movimento nunca comunica sozinho (mestre §10). Com a preferencia ligada,
 * tudo vira opacidade: sem deslocamento, sem corte, sem desenho.
 * @returns {boolean} true quando o visitante pediu movimento reduzido.
 */
export function isMotionReduced() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

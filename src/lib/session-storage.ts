/** Guarda só o que o navegador recusou: com o armazenamento bloqueado, a demo segue funcionando até recarregar. */
const fallback = new Map<string, string>();

/** `DOMException`: bloqueado ou cheio. `TypeError`: WebView sem armazenamento, onde `sessionStorage` é `null`. */
const isUnavailable = (error: unknown) =>
  error instanceof DOMException || error instanceof TypeError;

export function readSession(key: string): string | null {
  try {
    return fallback.get(key) ?? window.sessionStorage.getItem(key);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    return null;
  }
}

export function writeSession(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
    fallback.delete(key);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    fallback.set(key, value);
  }
}

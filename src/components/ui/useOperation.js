import { useRef, useState } from "react";

/**
 * Uma operação assíncrona disparada pela tela: trava contra duplo toque,
 * `isBusy` para o botão dizer "Salvando…" e a mensagem de erro para a tela
 * mostrar. O preenchimento do usuário nunca se perde: quem falha é a operação.
 * @returns {{isBusy: boolean, error: string, setError: (error: string) => void, run: (operation: () => Promise<unknown>) => Promise<void>}} Estado da operação e a função `run`, que a dispara.
 */
export function useOperation() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  /** @param {() => Promise<unknown>} operation - O resultado não importa: a operação só diz se falhou. */
  async function run(operation) {
    if (lock.current) return;
    lock.current = true;
    setIsBusy(true);
    setError("");
    try {
      await operation();
    } catch (error) {
      setError(/** @type {Error} */ (error).message);
    } finally {
      lock.current = false;
      setIsBusy(false);
    }
  }

  return { isBusy, error, setError, run };
}

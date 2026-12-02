import { useEffect, useState } from "react";

// Módulos já baixados, por chave: o render lê daqui, e a tela que já chegou sai no mesmo quadro (sem React.lazy).
/** @type {Record<string, unknown>} */
const MODULE_CACHE = {};

/**
 * Baixa um módulo sob demanda, uma vez por `key`. A falha vale só para a `route` em que aconteceu: ao mudar de rota,
 * é descartada, e a volta tenta de novo. `retry` descarta a falha e repete o download. `key` null não carrega nada.
 * @param {string|null} key - Chave do cache; `null` não carrega nada.
 * @param {() => Promise<unknown>} load - Função que baixa o módulo.
 * @param {string|null} [route=key] - Rota em que a falha vale.
 * @returns {{module: unknown, error: unknown, retry: () => void}} O módulo quando pronto (ou `null`), o erro da última tentativa (ou `null`) e a função para tentar de novo.
 */
export function useLazyModule(key, load, route = key) {
  const [failure, setFailure] = useState(
    /** @type {{route: string|null, error: unknown}|null} */ (null),
  );
  const [version, setVersion] = useState(0);
  if (failure && failure.route !== route) setFailure(null);
  useEffect(() => {
    if (key === null || MODULE_CACHE[key]) return;
    let isActive = true;
    load().then(
      (module) => {
        // O efeito já saiu se `key` é null: aqui a chave é uma string.
        MODULE_CACHE[/** @type {string} */ (key)] = module;
        if (isActive) {
          setFailure(null);
          setVersion((v) => v + 1);
        }
      },
      (error) => {
        if (isActive) setFailure({ route, error });
      },
    );
    return () => {
      isActive = false;
    };
  }, [key, load, route, version]);
  return {
    // Com `key` null a busca não acha nada e devolve null, que é o esperado.
    module: MODULE_CACHE[/** @type {string} */ (key)] ?? null,
    error: failure ? failure.error : null,
    retry: () => {
      setFailure(null);
      setVersion((v) => v + 1);
    },
  };
}

/**
 * Enche o cache em silêncio, sem render: a pré-carga no ocioso. Sem rede agora, a navegação tenta de novo.
 * @param {string} key - Chave do cache.
 * @param {() => Promise<unknown>} load - Função que baixa o módulo.
 */
export function preloadModule(key, load) {
  load().then(
    (module) => {
      MODULE_CACHE[key] = module;
    },
    () => {},
  );
}

import { useLayoutEffect, useRef } from "react";

/**
 * O último registro visto sobrevive a sair dos dados: os toques seguintes da mesma tela (a série, o alimento) ainda
 * têm um esboço para gravar. A ref é gravada no commit, e não no render: render descartado não adianta a ref.
 * @param {() => object|undefined} findRecord - Procura o registro atual; `undefined` quando não há.
 * @param {() => object} createRecord - Monta um esboço novo, usado quando nunca houve registro.
 * @returns {{record: object|undefined, getDraft: () => object, forget: () => void}} O registro atual, a função que devolve o esboço para gravar e a que esquece o último registro.
 */
export function useDraft(findRecord, createRecord) {
  const lastRecord = useRef(/** @type {object|null} */ (null));
  const record = findRecord();
  useLayoutEffect(() => {
    if (record) lastRecord.current = record;
  }, [record]);
  return {
    record,
    getDraft: () => record || lastRecord.current || createRecord(),
    forget: () => {
      lastRecord.current = null;
    },
  };
}

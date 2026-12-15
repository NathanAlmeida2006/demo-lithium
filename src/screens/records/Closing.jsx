import { useState } from "react";
import { removeRecord } from "../../data/infra/repository.ts";
import { Icon } from "../../components/ui/Icon.jsx";
import { ErrorPanel } from "../../components/ui/ErrorPanel.jsx";
import { useOperation } from "../../components/ui/useOperation.js";

/**
 * A rota apontou um registro que não existe, ou que é de outro tipo: nada é criado nem convertido.
 * @returns {import("react").JSX.Element} A tela de registro não encontrado.
 */
export function MissingRecord() {
  return (
    <ErrorPanel
      kicker="erro · registro"
      titleLines={["Registro", "não", "encontrado."]}
      text="Este endereço não aponta um registro deste tipo. Abra o registro pelo histórico."
      action={
        <a href="#/registros" className="button primary" data-seta="back">
          Voltar ao Registro
        </a>
      }
    />
  );
}

const RECORD_NAME = {
  treino: "este treino",
  sono: "esta noite",
  dieta: "este dia",
  peso: "este peso",
};

/**
 * A volta e, quando já existe registro, a remoção dele.
 * @param {object} props
 * @param {import("../../data/infra/repository.ts").StoredRecord} [props.record] - Registro do dia, quando já foi gravado.
 * @returns {import("react").JSX.Element} O rodapé da tela de anotar.
 */
export function Closing({ record }) {
  return (
    <footer className="note-closing mt-5">
      <a className="button secondary register-back" href="#/hoje">
        Voltar para hoje
        <Icon name="seta" />
      </a>
      {record && (
        <RemoveRecord record={record} requestLabel="Remover do histórico" keepLabel="Manter" />
      )}
    </footer>
  );
}

/**
 * Remover pede confirmação, e não tem volta. Serve ao treino e aos três registros de um toque.
 * @param {object} props
 * @param {import("../../data/infra/repository.ts").StoredRecord} props.record - Registro a remover, com `id` e `revision`.
 * @param {string} props.requestLabel - Texto do botão que pede a remoção.
 * @param {string} props.keepLabel - Texto do botão que desiste da remoção.
 * @returns {import("react").JSX.Element} O botão de remover, e a confirmação quando aberta.
 */
export function RemoveRecord({ record, requestLabel, keepLabel }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const { isBusy, error, run } = useOperation();
  const handleRemove = () =>
    run(async () => {
      await removeRecord(record.id, record.revision);
      window.location.hash = "#/registros";
    });

  return (
    <div className="remove-record">
      {isConfirming ? (
        <div className="remove-confirm" role="group" aria-label="Confirmar remoção">
          <Icon name="fechar" size={20} />
          <div>
            <strong>Remover {RECORD_NAME[record.type]} do histórico?</strong>
            <p>Não dá para desfazer.</p>
          </div>
          <button className="button danger" onClick={handleRemove} disabled={isBusy}>
            Confirmar remoção
          </button>
          <button className="button secondary" onClick={() => setIsConfirming(false)}>
            {keepLabel}
          </button>
        </div>
      ) : (
        <button className="button-copy remove-request" onClick={() => setIsConfirming(true)}>
          {requestLabel}
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

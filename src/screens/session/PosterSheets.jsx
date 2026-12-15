import { padTwoDigits } from "../../components/ui/format.js";

/** @typedef {import("./usePosterSheets.js").Draft} Draft */
/** @typedef {import("./usePosterSheets.js").Sheet} Sheet */

/** @param {{blocks: Draft["blocks"]}} props */
function SheetBlocks({ blocks }) {
  return blocks.map(({ piece }, index) => (
    <div className="reader-block" key={index}>
      {piece}
    </div>
  ));
}

/**
 * @param {{drafts: Draft[]|undefined}} props
 * @returns {import("react").ReactNode} As páginas de medida, fora da leitura e da árvore de acessibilidade.
 */
export function PosterMeasurement({ drafts }) {
  return (
    drafts && (
      <div className="reader-measure" inert aria-hidden="true">
        {drafts.map(({ origin, layout, blocks }) => (
          <div className="cz-page" data-theme="sigilo" data-layout={layout} key={origin}>
            <div className="cz">
              <div className="cz-in">
                <SheetBlocks blocks={blocks} />
              </div>
              <div className="cz-folio" />
            </div>
          </div>
        ))}
      </div>
    )
  );
}

/**
 * @param {{sheets: Sheet[]}} props
 * @returns {import("react").ReactNode} Uma seção por página do cartaz.
 */
export function PosterSheets({ sheets }) {
  return sheets.map(({ origin, start, blocks, layout, oversized }, index) => (
    <section
      className="session-card cz-page"
      data-theme="sigilo"
      key={origin + ":" + start}
      data-pagina={index + 1}
      data-origin={origin}
      data-layout={layout}
      tabIndex={-1}
      aria-label={"Página " + (index + 1) + " de " + sheets.length}
    >
      <div className="cz">
        <div className="cz-in">
          {oversized ? <ExpandedReading blocks={blocks} /> : <SheetBlocks blocks={blocks} />}
        </div>
        <footer className="cz-folio" aria-hidden="true">
          {padTwoDigits(index + 1)}
        </footer>
      </div>
    </section>
  ));
}

/** Em tela muito baixa ou com zoom elevado, um bloco indivisível pode ser aberto por inteiro. */
/** @param {{blocks: Draft["blocks"]}} props */
function ExpandedReading({ blocks }) {
  return (
    <>
      <button
        type="button"
        className="button secondary reader-expand"
        onClick={(event) => {
          const dialog = event.currentTarget.nextElementSibling;
          if (dialog instanceof HTMLDialogElement) dialog.showModal();
        }}
      >
        Ler conteúdo da página
      </button>
      <dialog className="reader-expanded" aria-label="Conteúdo da página">
        <form method="dialog">
          <button className="button secondary">Voltar à página</button>
        </form>
        <SheetBlocks blocks={blocks} />
      </dialog>
    </>
  );
}

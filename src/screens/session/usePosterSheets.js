import { useLayoutEffect, useMemo, useState } from "react";
import { fitPosterBlocks, getPosterBlocks } from "./posterPagination.js";

/** @typedef {import("../posters/index.js").PosterLayout} PosterLayout */
/** @typedef {{origin: number, layout: PosterLayout, blocks: ReturnType<typeof getPosterBlocks>}} Draft */
/** @typedef {{origin: number, layout: PosterLayout, start: number, oversized: boolean, blocks: Draft["blocks"]}} Sheet */

/**
 * Mede os blocos com a mesma largura e tipografia da página, incluindo as quebras com as fontes carregadas.
 * @param {import("react").JSX.Element[]|undefined} pages
 * @param {PosterLayout[]} layouts
 * @returns {{drafts: Draft[]|undefined, sheets: Sheet[]|undefined}}
 */
export function usePosterSheets(pages, layouts) {
  const drafts = useMemo(
    () =>
      pages?.map((page, index) => {
        const layout = layouts[index] ?? "article";
        return { origin: index + 1, layout, blocks: getPosterBlocks(page, layout) };
      }),
    [pages, layouts],
  );
  const [result, setResult] = useState(
    /** @type {{drafts: Draft[], signature: string, sheets: Sheet[]}|null} */ (null),
  );

  useLayoutEffect(() => {
    const viewport = document.getElementById("reader-pages");
    const measure = viewport?.querySelector(".reader-measure");
    if (!viewport || !measure || !drafts) return;
    const sections = Array.from(measure.querySelectorAll(".cz-page"));
    const bodies = Array.from(measure.querySelectorAll(".cz-in"));

    const resize = new ResizeObserver(() => {
      const sheets = drafts.flatMap((draft, index) => {
        const body = bodies[index];
        const style = getComputedStyle(sections[index]);
        const folio =
          sections[index].querySelector(".cz-folio")?.getBoundingClientRect().height ?? 0;
        const available =
          viewport.clientHeight -
          parseFloat(style.paddingTop) -
          parseFloat(style.paddingBottom) -
          parseFloat(style.borderTopWidth) -
          folio -
          2;
        const gap = parseFloat(getComputedStyle(body).rowGap);
        const blocks = Array.from(body.children, (child, i) => ({
          height: child.getBoundingClientRect().height,
          keepWithNext: draft.blocks[i].keepWithNext,
        }));

        return fitPosterBlocks(blocks, available, gap).map(({ start, end, oversized }) => ({
          origin: draft.origin,
          layout: draft.layout,
          start,
          oversized,
          blocks: draft.blocks.slice(start, end),
        }));
      });
      const signature = sheets
        .map(({ origin, start, oversized }) => [origin, start, oversized].join(":"))
        .join(";");
      setResult((previous) =>
        previous?.drafts === drafts && previous.signature === signature
          ? previous
          : { drafts, signature, sheets },
      );
    });
    resize.observe(viewport);
    for (const body of bodies) resize.observe(body);
    return () => resize.disconnect();
  }, [drafts]);

  return { drafts, sheets: result?.drafts === drafts ? result?.sheets : undefined };
}

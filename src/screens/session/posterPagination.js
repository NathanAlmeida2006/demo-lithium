import { Children, Fragment, cloneElement, isValidElement } from "react";
import {
  BigWord,
  Cards,
  Costs,
  Heading,
  Headline,
  Impact,
  Pairs,
  Rows,
  Rules,
  Sheet,
  Stack,
  Steps,
  TrafficLight,
  Week,
} from "../posters/pieces.jsx";

/** @typedef {import("react").ReactElement<Record<string, unknown>>} Piece */
/** @typedef {{piece: Piece, keepWithNext: boolean}} PosterBlock */

/* Estes componentes aceitam que a lista continue na próxima página. O restante mantém sua composição. */
/** @type {Set<Piece["type"]>} */
const ITEMS = new Set([Cards, Pairs, Rows, Rules, Sheet, Stack, TrafficLight]);
const LIST_TAGS = new Set(["ul", "ol", "dl"]);

/** @param {import("react").ReactNode} node @returns {Piece[]} */
function flatten(node) {
  return Children.toArray(node).flatMap((item) => {
    if (!isValidElement(item)) return [];
    const piece = /** @type {Piece} */ (item);
    return piece.type === Fragment
      ? flatten(/** @type {import("react").ReactNode} */ (piece.props.children))
      : [piece];
  });
}

/** @param {Piece} piece @returns {Piece[]} */
function divideList(piece) {
  const { type, props } = piece;
  if (typeof type === "string" && LIST_TAGS.has(type)) {
    const rows = Children.toArray(/** @type {import("react").ReactNode} */ (props.children));
    return divide(piece, "children", rows, type === "dl" ? 2 : 4);
  }
  if (type === Costs) return divide(piece, "items", props.items, 3);
  if (type === Week) return divide(piece, "days", props.days, 4);
  if (type === Steps) return divide(piece, "steps", props.steps, 2);
  if (ITEMS.has(type))
    return divide(piece, "items", props.items, type === Rows || type === Sheet ? 4 : 2);
  return [piece];
}

/**
 * Divide apenas listas que excedem um grupo de leitura, preservando a ordem e a numeração.
 * @param {Piece} piece
 * @param {string} property
 * @param {unknown} values
 * @param {number} size
 * @returns {Piece[]}
 */
function divide(piece, property, values, size) {
  if (!Array.isArray(values) || values.length <= size) return [piece];
  const parts = [];
  for (let start = 0; start < values.length; start += size) {
    /** @type {Record<string, unknown>} */
    const props = { [property]: values.slice(start, start + size) };
    if (piece.type === "ol") props.start = Number(piece.props.start ?? 1) + start;
    if (piece.type === Costs || piece.type === Steps) props.offset = start;
    if (piece.type === Stack && start + size < values.length) props.isPlain = true;
    parts.push(cloneElement(piece, props));
  }
  return parts;
}

/**
 * Converte a página editorial em blocos que podem ser medidos e reagrupados.
 * @param {import("react").ReactNode} page
 * @param {import("../posters/index.js").PosterLayout} layout
 * @returns {PosterBlock[]}
 */
export function getPosterBlocks(page, layout) {
  return flatten(page)
    .flatMap(divideList)
    .map((piece) => ({
      piece:
        layout === "impact" && piece.type === Impact && !piece.props.size
          ? cloneElement(piece, { isLeft: true, shouldType: true })
          : piece,
      keepWithNext:
        piece.type === Headline ||
        piece.type === Heading ||
        piece.type === BigWord ||
        piece.type === "h2" ||
        piece.type === "h3",
    }));
}

/**
 * Encaixa blocos consecutivos em uma tela e evita deixar título sozinho quando couber junto do próximo bloco.
 * @param {{height: number, keepWithNext: boolean}[]} blocks
 * @param {number} available
 * @param {number} gap
 * @returns {{start: number, end: number, oversized: boolean}[]}
 */
export function fitPosterBlocks(blocks, available, gap) {
  const groups = [];
  let start = 0;
  let used = 0;
  for (const [index, block] of blocks.entries()) {
    const following = block.keepWithNext ? blocks[index + 1] : undefined;
    const pair = following ? block.height + gap + following.height : block.height;
    const needed = pair <= available ? pair : block.height;
    if (index > start && used + gap + needed > available) {
      groups.push({ start, end: index, oversized: false });
      start = index;
      used = 0;
    }
    if (block.height > available) {
      groups.push({ start: index, end: index + 1, oversized: true });
      start = index + 1;
      used = 0;
      continue;
    }
    used += (index > start ? gap : 0) + block.height;
  }
  if (start < blocks.length) groups.push({ start, end: blocks.length, oversized: false });
  return groups;
}

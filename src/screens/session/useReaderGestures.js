import { useEffect, useEffectEvent } from "react";

const WHEEL_END_MS = 180;
const WHEEL_THRESHOLD = 12;
const SWIPE_THRESHOLD = 32;

/**
 * Um gesto vertical leva à folha vizinha. A inércia do trackpad pertence ao mesmo gesto.
 * @param {(direction: number) => void} turn
 */
export function useReaderGestures(turn) {
  const onTurn = useEffectEvent(turn);
  useEffect(() => {
    const viewport = document.getElementById("reader-pages");
    if (!viewport) return;
    const input = new AbortController();
    const options = { signal: input.signal };
    let lastWheel = -Infinity;
    let wheelDistance = 0;
    let wheelTurned = false;
    /** @type {{id: number, x: number, y: number}|null} */
    let touch = null;
    let suppressClick = false;

    /** @param {Event} event */
    const inDialog = (event) =>
      event.target instanceof Element && Boolean(event.target.closest("dialog[open]"));

    /** @param {WheelEvent} event */
    const wheel = (event) => {
      if (inDialog(event) || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
        return;
      event.preventDefault();
      if (event.timeStamp - lastWheel >= WHEEL_END_MS) {
        wheelDistance = 0;
        wheelTurned = false;
      }
      lastWheel = event.timeStamp;
      if (wheelTurned) return;
      wheelDistance += event.deltaMode ? Math.sign(event.deltaY) * WHEEL_THRESHOLD : event.deltaY;
      if (Math.abs(wheelDistance) < WHEEL_THRESHOLD) return;
      wheelTurned = true;
      onTurn(Math.sign(wheelDistance));
    };

    /** @param {PointerEvent} event */
    const start = (event) => {
      if (inDialog(event)) return;
      suppressClick = false;
      touch =
        event.pointerType === "touch" && event.isPrimary
          ? { id: event.pointerId, x: event.clientX, y: event.clientY }
          : null;
    };

    /** @param {PointerEvent} event */
    const end = (event) => {
      if (touch?.id !== event.pointerId) return;
      const vertical = touch.y - event.clientY;
      const horizontal = touch.x - event.clientX;
      touch = null;
      if (Math.abs(vertical) < Math.max(SWIPE_THRESHOLD, Math.abs(horizontal))) return;
      suppressClick = true;
      onTurn(Math.sign(vertical));
    };

    /** @param {MouseEvent} event */
    const click = (event) => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    /** @param {KeyboardEvent} event */
    const key = (event) => {
      if (inDialog(event) || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (!["PageUp", "PageDown", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      if (
        event.target instanceof Element &&
        event.target.closest("a, button, select, input, textarea, summary")
      )
        return;
      event.preventDefault();
      onTurn(event.key === "PageUp" || event.key === "ArrowUp" ? -1 : 1);
    };

    viewport.addEventListener("wheel", wheel, { ...options, passive: false });
    viewport.addEventListener("pointerdown", start, options);
    viewport.addEventListener("pointerup", end, options);
    viewport.addEventListener(
      "pointercancel",
      () => {
        touch = null;
      },
      options,
    );
    viewport.addEventListener("click", click, { ...options, capture: true });
    viewport.addEventListener("keydown", key, options);
    return () => input.abort();
  }, []);
}

import { useEffect, useState } from "react";

/**
 * A ação muda ao meio-dia, às 20h e na virada do dia; voltar ao app confere o relógio.
 * @param {boolean} isActive - Liga o relógio; falso quando a tela não depende da hora.
 * @returns {Date} A hora da última conferência.
 */
export function useTodayClock(isActive) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!isActive) return;
    /** @type {number|undefined} */
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      const date = new Date();
      setNow(date);
      const next = new Date(date);
      next.setHours(date.getHours() < 12 ? 12 : date.getHours() < 20 ? 20 : 24, 0, 0, 0);
      timer = window.setTimeout(refresh, +next - +date);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isActive]);
  return now;
}

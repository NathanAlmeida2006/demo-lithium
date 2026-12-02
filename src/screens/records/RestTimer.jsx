import { useEffect, useState } from "react";
import { padTwoDigits } from "../../components/ui/format.js";

/** @param {number} seconds */
const formatClock = (seconds) => Math.floor(seconds / 60) + ":" + padTwoDigits(seconds % 60);
/** @param {{min: number, max: number, unit: string}} range - Faixa de descanso prescrita. */
function restWindow({ min, max, unit }) {
  const duration = min === max ? String(min) : min + " a " + max;
  const label = unit === "minutes" ? "minuto" : "segundo";
  return duration + " " + label + (max === 1 ? "" : "s");
}

/** Circunferência do anel do descanso, em unidades do SVG (raio 22). */
const RING_CIRCUMFERENCE = 2 * Math.PI * 22;

/**
 * Conta o descanso da própria ficha, sem notificação e sem cobrar a volta: passar do tempo não é erro.
 * @param {object} props
 * @param {number} props.since - Instante (ms) em que a série anterior foi confirmada.
 * @param {{min: number, max: number, unit: string}} props.rest - Faixa de descanso prevista na ficha.
 * @returns {import("react").JSX.Element} O anel e o tempo que resta de descanso.
 */
export function RestTimer({ since, rest }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [since]);
  const total = rest.unit === "minutes" ? rest.min * 60 : rest.min;
  // Série nova no mesmo exercício: até o primeiro tique, `now` é de antes dela, e o descanso conta do zero.
  const remaining = Math.max(0, total - Math.round(Math.max(0, now - since) / 1000));
  return (
    <p className="log-rest" role="status" data-pronto={remaining === 0}>
      <svg className="rest-ring" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r="22" className="rest-track" />
        <circle
          cx="28"
          cy="28"
          r="22"
          className="rest-pointer"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * (1 - remaining / (total || 1))}
        />
      </svg>
      <strong>{remaining ? "Descanso · " + formatClock(remaining) : "Descanso cumprido"}</strong>
      <span className="copy-secondary rest-guidance">
        A ficha pede {restWindow(rest)} entre as séries.
      </span>
    </p>
  );
}

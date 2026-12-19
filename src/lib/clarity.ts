type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: Clarity;
  }
}

function clearCookies() {
  try {
    const labels = location.hostname.split(".");
    const domains = [
      "",
      ...labels.slice(0, -1).map((_, i) => "; domain=" + labels.slice(i).join(".")),
    ];
    for (const name of ["_clck", "_clsk"]) {
      if (!document.cookie.split(";").some((pair) => pair.trim().startsWith(name + "="))) continue;
      for (const domain of domains) document.cookie = name + "=; max-age=0; path=/" + domain;
    }
  } catch {
    // O navegador pode bloquear cookies.
  }
}

let granted: boolean | undefined;

// O projeto da demo inicia com track=true. Esperar o aceite evita escritas antes
// de o SDK processar a fila de consentimento.
export function syncClarity(accepted: boolean) {
  if (granted === accepted) return;
  granted = accepted;
  try {
    if (accepted && !window.clarity) {
      const stub: Clarity = (...args) => {
        (stub.q ??= []).push(args);
      };
      window.clarity = stub;
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://www.clarity.ms/tag/zvmnjpm528";
      document.head.appendChild(script);
    }
    window.clarity?.("consentv2", {
      ad_Storage: "denied",
      analytics_Storage: accepted ? "granted" : "denied",
    });
  } catch {
    // Falhas de medição não interrompem a demo.
  } finally {
    if (!accepted) clearCookies();
  }
}

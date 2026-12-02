/**
 * O rodapé da landing: o aviso educativo, a linha do copyright e a faixa no
 * acento com o wordmark e a tagline. Sem e-mail nem responsável: o app não
 * tem esses dados, e campo inventado reprovaria.
 * @returns {import("react").JSX.Element} O rodapé.
 */
export function Footer() {
  return (
    <footer className="today-footer">
      <div className="today-footer-grid py-7">
        <p className="copy-secondary today-footer-notice max-w-[52ch]">
          Este material é <strong>educativo</strong> e não substitui acompanhamento médico ou
          nutricional. Tem alguma condição de saúde? Procure um profissional antes de começar um
          treino ou mudar a alimentação.
        </p>
      </div>
      <div className="today-footer-base flex flex-wrap justify-between [gap:var(--space-2)_var(--space-5)] py-5 [border-top:var(--thread)]">
        <p className="record-small">
          &copy; {new Date().getFullYear()} Lithium. Todos os direitos reservados.
        </p>
        <p className="record-small">O que você anota na demo fica só nesta aba</p>
      </div>
      <div className="today-footer-range">
        <img
          className="today-footer-wordmark"
          src="/lithium-wordmark.svg"
          alt="Lithium"
          width="142"
          height="38"
        />
        <p className="today-footer-tagline">O básico bem feito, provado, sem mágica.</p>
      </div>
    </footer>
  );
}

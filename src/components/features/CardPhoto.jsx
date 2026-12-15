/**
 * As duas poses do exercício, uma sobre a outra: a inicial fica parada e a final entra e sai por cima (a CSS alterna e fica
 * parada com movimento reduzido). Decorativa: o nome do exercício já está no texto ao lado. As bordas não levam cor tirada da
 * imagem: o que sobra em volta dela é o `--photo-backdrop`.
 * @param {object} props
 * @param {string[]} props.images - Endereços das posições, na ordem inicial, final.
 * @returns {import("react").JSX.Element} O quadro com as poses.
 */
export function CardPhoto({ images }) {
  const [start, end] = images;
  return (
    <span className="pose-pair" aria-hidden="true">
      <img src={start} alt="" width="480" height="640" decoding="async" />
      {end && (
        <img className="pose-end" src={end} alt="" width="480" height="640" decoding="async" />
      )}
    </span>
  );
}

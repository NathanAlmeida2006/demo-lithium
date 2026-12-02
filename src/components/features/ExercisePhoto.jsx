import { useState } from "react";
import { getExerciseImages } from "../../content/exercises.js";
import { Dialog } from "../ui/Dialog.jsx";
import { SeamlessImage } from "../ui/SeamlessImage.jsx";

const CAPTIONS = ["Início", "Fim"];

/**
 * As imagens do exercício: com duas posições, uma sobre a outra (a CSS alterna); com movimento reduzido, lado a lado.
 * @param {object} props
 * @param {string[]} props.images - Endereços das posições, na ordem inicial, final.
 * @param {import("../../domain/workout.js").Movement} props.movement - Movimento do conteúdo (`exerciseId`, `name`), para o `alt` e o `data-exercicio`.
 * @param {number} [props.activePosition] - Posição visível quando o leitor controla a imagem.
 * @param {string} [props.className] - Classe do `figure`.
 * @returns {import("react").JSX.Element} A figura com as posições.
 */
export function PhotoFrame({ images, movement, className, activePosition }) {
  return (
    <figure className={className} data-exercicio={movement.exerciseId} data-imagens={images.length}>
      {images.map((src, i) => (
        <div
          key={src}
          data-active={activePosition === undefined ? undefined : activePosition === i}
          aria-hidden={activePosition !== undefined && activePosition !== i ? true : undefined}
        >
          <SeamlessImage
            src={src}
            alt={
              movement.name +
              ", posição " +
              (images.length > 1 ? CAPTIONS[i].toLowerCase() : "única")
            }
            width="640"
            height="640"
            decoding="async"
          />
          {images.length > 1 && <figcaption>{CAPTIONS[i]}</figcaption>}
        </div>
      ))}
    </figure>
  );
}

/**
 * A foto da execução: as posições inicial e final do exercício (a prancha só tem uma), e um toque a abre quase em tela
 * cheia num diálogo. Sem imagem no catálogo, o espaço reservado.
 * @param {object} props
 * @param {import("../../domain/workout.js").Movement} props.movement - Movimento do conteúdo, com `exerciseId` e `name`.
 * @returns {import("react").JSX.Element} A foto, o espaço reservado, ou a foto com o diálogo de ampliar.
 */
export function ExercisePhoto({ movement }) {
  const images = getExerciseImages(movement.exerciseId);
  const [isEnlarged, setIsEnlarged] = useState(false);
  if (images.length === 0)
    return (
      <figure className="exercise-photo" data-exercicio={movement.exerciseId} data-imagens="0">
        <div
          className="exercicio-foto-reserva"
          role="img"
          aria-label={"Espaço reservado para foto de " + movement.name}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            aria-hidden="true"
          >
            <path d="M4 13V4h9M27 4h9v9M36 27v9h-9M13 36H4v-9M9 28l8-9 6 6 4-4 5 7" />
            <circle cx="26" cy="13" r="3" />
          </svg>
          <span>Foto do exercício</span>
        </div>
      </figure>
    );
  return (
    <>
      <button
        type="button"
        className="exercise-photo-button"
        onClick={() => setIsEnlarged(true)}
        aria-label={"Ampliar a imagem de " + movement.name}
      >
        <PhotoFrame images={images} movement={movement} className="exercise-photo" />
        <span className="exercise-photo-enlarge" aria-hidden="true">
          Ampliar
        </span>
      </button>
      {isEnlarged && (
        <Dialog title={movement.name} onClose={() => setIsEnlarged(false)}>
          <PhotoFrame
            images={images}
            movement={movement}
            className="exercise-photo exercise-photo-wide"
          />
        </Dialog>
      )}
    </>
  );
}

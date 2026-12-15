import { useState } from "react";
import { getExerciseImages, getFullImage } from "../../content/exercises.js";

const CAPTIONS = ["Início", "Fim"];
/** As poses que o seletor fixa; "auto" deixa as duas alternarem. */
const POSES = [
  ["auto", "Alternar"],
  ["start", "Início"],
  ["end", "Fim"],
];

/**
 * As imagens do exercício: com duas posições, uma sobre a outra (a CSS alterna); com movimento reduzido, lado a lado.
 * @param {object} props
 * @param {string[]} props.images - Endereços das posições, na ordem inicial, final.
 * @param {import("../../domain/workout.js").Movement} props.movement - Movimento do conteúdo (`exerciseId`, `name`), para o `alt` e o `data-exercicio`.
 * @param {string} [props.className] - Classe do `figure`.
 * @param {string} [props.pose] - `start` ou `end` fixa uma posição; `auto` (padrão) deixa as duas alternarem.
 * @param {boolean} [props.isSharp] - Pede a versão de resolução máxima (`-full`); sem sinal e sem cópia guardada, volta para a leve do precache.
 *   A leve também fica de fundo da posição (já está no aparelho): enquanto a nítida baixa e decodifica, o fundo mostra a pose em vez de preto.
 * @returns {import("react").JSX.Element} A figura com as posições.
 */
export function PhotoFrame({ images, movement, className, pose = "auto", isSharp = false }) {
  return (
    <figure
      className={className}
      data-exercicio={movement.exerciseId}
      data-imagens={images.length}
      data-pose={pose}
    >
      {images.map((src, i) => (
        <div key={src} style={isSharp ? { backgroundImage: "url(" + src + ")" } : undefined}>
          <img
            src={isSharp ? getFullImage(src) : src}
            onError={
              isSharp
                ? (event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = src;
                  }
                : undefined
            }
            alt={
              movement.name +
              ", posição " +
              (images.length > 1 ? CAPTIONS[i].toLowerCase() : "única")
            }
            width="720"
            height="960"
            decoding={isSharp ? "async" : "sync"}
          />
          {images.length > 1 && (
            <span className="exercise-photo-caption" aria-hidden="true">
              {CAPTIONS[i]}
            </span>
          )}
        </div>
      ))}
    </figure>
  );
}

/**
 * A foto da execução: as posições inicial e final do exercício (a prancha só tem uma) e o seletor que fixa uma delas.
 * Sem imagem no catálogo, o espaço reservado.
 * @param {object} props
 * @param {import("../../domain/workout.js").Movement} props.movement - Movimento do conteúdo, com `exerciseId` e `name`.
 * @returns {import("react").JSX.Element} A foto com o seletor, ou o espaço reservado.
 */
export function ExercisePhoto({ movement }) {
  const images = getExerciseImages(movement.exerciseId);
  const [pose, setPose] = useState("auto");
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
    <div className="exercise-stage">
      <PhotoFrame
        images={images}
        movement={movement}
        className="exercise-photo"
        pose={pose}
        isSharp
      />
      {images.length > 1 && (
        <div className="pose-switch" role="group" aria-label="Posição mostrada" data-pose={pose}>
          {POSES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={pose === value}
              onClick={() => setPose(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

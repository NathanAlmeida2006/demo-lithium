import { PhotoFrame } from "../../components/features/ExercisePhoto.jsx";
import { getExerciseImages } from "../../content/exercises.js";
import { Impact, Lead, Headline, Note, Heading, ThreeDots } from "./pieces.jsx";

/** A sessão 01 é o cartaz do PDF "Sua primeira vitória" (21/10/2026): as 14 páginas, na ordem e com o texto dele. */
const EXERCISES = [
  "Agachamento goblet",
  "Supino reto com halteres",
  "Remada sentada na máquina",
  "Desenvolvimento de ombros",
  "Rosca direta com halteres",
  "Prancha",
];
/** O que aparece na página de cada exercício: o PDF abrevia o nome. */
const PAGE_NAMES = [
  "Goblet",
  "Supino com halteres",
  "Remada máquina",
  "Desenvolvimento",
  "Rosca direta",
  "Prancha",
];
/** O exercício do plano de cada página, para a imagem de execução (a rosca com halteres ainda não tem: fica o quadro reservado). */
const PAGE_IDS = [
  "agachamento-goblet",
  "supino-reto-com-halteres",
  "remada-sentada-na-maquina",
  "desenvolvimento-com-halteres",
  "rosca-direta",
  "prancha",
];
/** A capa é o cartão 0: a página 1 do PDF é o cartão 1. */
const FIRST_EXERCISE_PAGE = 9;

/**
 * As páginas do cartaz, na ordem de leitura.
 * @param {(page: number) => void} goTo - Leva o leitor a outra página da sessão.
 * @returns {import("react").JSX.Element[]} Uma peça por página do cartaz, na ordem.
 */
export const buildPages = (goTo) => [
  <>
    <Headline>Primeiro treino começa aqui</Headline>
    <Lead>
      Você terminou 12 repetições controladas e ainda faria mais cinco. O que ajustar na próxima
      série?
    </Lead>
    <h2 className="cz-sub [font:700_7cqw/1.1_var(--heading)] tracking-[.02em] uppercase flex items-baseline justify-between pb-[2cqw] [border-bottom:max(.5cqw,2px)_solid_var(--highlight)]">
      Subir o peso
      <span className="cz-kanji" data-cor="acento" aria-hidden="true">
        体の健康
      </span>
    </h2>
    <p className="cz-initial">
      A maioria dos materiais de treino começa com 40 páginas de fisiologia. Você já abandonou
      materiais assim; quem promete resultado e entrega lição de casa está adiando o que interessa.
    </p>
    <p className="cz-wide">
      <strong>Aqui o trato é outro:</strong> em 10 minutos você terá o Treino A anotado e saberá
      exatamente o que fazer com ele hoje. Ou amanhã, se a academia já fechou: vale igual.
    </p>
  </>,
  <>
    <Heading>O treino de hoje</Heading>
    <Lead>O treino de hoje, pronto em 10 minutos.</Lead>
    <h2 className="cz-sub [font:700_7cqw/1.1_var(--heading)] tracking-[.02em] uppercase flex items-baseline justify-between pb-[2cqw] [border-bottom:max(.5cqw,2px)_solid_var(--highlight)] cz-sub--list">
      A composição do Treino A
    </h2>
    <ul className="cz-list [padding:0] [list-style:none]">
      {EXERCISES.map((name, i) => {
        const page = FIRST_EXERCISE_PAGE + i;
        return (
          <li key={name}>
            <button type="button" aria-label={name + ", página " + page} onClick={() => goTo(page)}>
              <span>{name}</span>
              <i aria-hidden="true" />
              <b aria-hidden="true">{page}</b>
            </button>
          </li>
        );
      })}
    </ul>
    <Note>Clique nos nomes para ver a execução.</Note>
  </>,
  <Impact>
    Este é o primeiro dos três treinos da semana. Os outros dois chegam na sessão 3. Ele trabalha o
    corpo inteiro numa sessão; o motivo vem nas próximas sessões.
  </Impact>,
  <Impact>
    5 minutos de esteira ou bike em ritmo leve, mais 1 série de aquecimento do exercício 1 com
    metade do peso, só para o corpo acordar.
  </Impact>,
  <Impact>
    Pegue um peso com que você consiga fazer 12 repetições com técnica decente e ainda sobrando umas
    3 no tanque.
  </Impact>,
  <>
    <Heading>Dúvidas comuns</Heading>
    <span
      className="cz-seal absolute top-[8.5cqw] right-[10cqw] [padding:1.4cqw] [border:.7cqw_solid_var(--highlight)] [color:var(--highlight)] [font-size:6.6cqw] [writing-mode:vertical-rl] [text-orientation:upright] [rotate:-6deg]"
      aria-hidden="true"
    >
      決意
    </span>
    <p className="cz-wide">
      Ficou fácil demais? Sobe um pouco na próxima série. Ficou impossível chegar em 10 repetições
      limpas? Desça a carga.
    </p>
    <p className="cz-wide">
      Nas duas primeiras semanas, errar o peso para baixo é acerto: seu único trabalho agora é
      aprender o movimento e anotar os números.
    </p>
    <p className="cz-wide">
      Pare a série quando faltarem umas 2 a 3 repetições boas para a falha total.
    </p>
    <aside className="cz-frame-copy [padding:5cqw_6cqw_6cqw] [border:.3cqw_solid_currentColor] [outline:.3cqw_solid_currentColor] [outline-offset:.8cqw] [background:var(--surface-1)]">
      <h2 className="mb-[3.5cqw] [font:700_9cqw/1.05_var(--heading)] tracking-[.02em] uppercase [color:var(--highlight)]">
        O que é falha?
      </h2>
      <p>
        "Falha" é o ponto em que você não consegue completar mais nenhuma repetição com técnica.
        Você quase nunca vai até lá neste protocolo, e isso é planejado, não preguiça.
      </p>
    </aside>
  </>,
  <Impact>
    Ir até "não aguentar mais" não cresce mais músculo do que parar um pouco antes, e treinar sem
    heroísmo é o que deixa a técnica segura e você inteiro para a próxima sessão.
  </Impact>,
  <>
    <Heading>Academia, 1° dia</Heading>
    <Lead>
      Você acabou uma série e pensa em guardar os números na memória até chegar em casa. O que fica
      registrado agora?
    </Lead>
    <h2 className="cz-answer [font:700_9.4cqw/1.15_var(--heading)] tracking-[.02em] uppercase [text-wrap:balance] [color:var(--highlight)] [padding-block:4cqw] [border-block:.4cqw_solid_currentColor]">
      Carga e repetições de cada série.
    </h2>
    <p className="cz-wide">
      Com a montagem do treino clara, confira a execução e prepare a primeira ida.
    </p>
    <p className="cz-wide">
      Na primeira série, a regra assume: deu 12 com folga, sobe na próxima; não chegou a 10, desce.
      Em duas séries você já achou o seu peso, e é esse número, não o daqui, que vai para a ficha.
    </p>
    <ThreeDots />
  </>,
  ...PAGE_NAMES.map((name, i) => (
    <figure className="cz-slab flex flex-col gap-[7cqw] [padding:1.5cqw]">
      <div
        className="cz-frame relative w-full [aspect-ratio:4/5] [border:.8cqw_solid_currentColor] [outline:.3cqw_solid_currentColor] [outline-offset:1.2cqw] [background:var(--surface-1)] overflow-hidden"
        aria-hidden="true"
      >
        {getExerciseImages(PAGE_IDS[i]).length > 0 && (
          <PhotoFrame
            images={getExerciseImages(PAGE_IDS[i])}
            movement={
              /** @type {import("../../domain/workout.js").Movement} */ ({
                exerciseId: PAGE_IDS[i],
                name,
              })
            }
            className="exercise-photo"
          />
        )}
      </div>
      <figcaption>
        <span className="cz-order flex items-center gap-[1.8cqw] [font:600_max(3.3cqw,12px)/1_var(--font-secondary)] tracking-[.16em] uppercase">
          Exercício {i + 1} de {PAGE_NAMES.length}
        </span>
        <span className="[font:700_9.6cqw/1.15_var(--heading)] tracking-[.02em] uppercase [text-wrap:balance]">
          {name}
        </span>
      </figcaption>
    </figure>
  )),
];

/** O fundo animado de cada página: as de texto levam as estrelas sumindo no espaço, as palavras de impacto levam a grade. */
export const BACKGROUNDS = {
  1: "estelar",
  2: "estelar",
  3: "capa",
  4: "capa",
  5: "capa",
  6: "estelar",
  7: "capa",
  8: "estelar",
};

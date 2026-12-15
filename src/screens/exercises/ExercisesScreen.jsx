import { FeatureHighlight } from "../../components/features/DemoHighlights.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { useContent } from "../../components/ui/useContent.js";
import {
  EXERCISE_CATEGORIES,
  getExerciseImages,
  getPatternImages,
} from "../../content/exercises.js";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { CardPhoto } from "../../components/features/CardPhoto.jsx";
import { ExercisePhoto } from "../../components/features/ExercisePhoto.jsx";
import { buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Model3D } from "../../components/features/Model3D.jsx";
import { PosterPanel } from "../../components/ui/PosterPanel.jsx";
import { isMotionReduced } from "../../sensory/tokens.js";
import { ContentState } from "../../components/ui/ModuleText.jsx";
import { ExerciseInstructions } from "../../components/features/ExerciseInstructions.jsx";

/** @typedef {typeof import("../../content/hipertrofia.json")} Hipertrofia */
const PILLAR = "hipertrofia";
const LABELS = /** @type {Record<string, string>} */ ({
  primary: "Na ficha",
  substitute: "Alternativa",
  fase3: "Fase 3",
});

/**
 * A aba Exercícios, em três telas: o índice GYM dos seis padrões de movimento, os exercícios de um padrão num carretel de
 * pôsteres e a execução de um exercício, que é o guia do padrão no protocolo. Nenhum texto de execução nasce aqui: o guia vem
 * do conteúdo do protocolo. Sem imagem do exercício (`getExerciseImages`), o pôster e a execução guardam o espaço dela.
 * @param {object} props
 * @param {string} [props.categoryId] - Id do padrão de movimento aberto (`category`); ausente mostra o índice dos seis padrões.
 * @param {string} [props.exerciseId] - Id do exercício aberto dentro do padrão.
 * @returns {import("react").JSX.Element} O índice, o carretel de um padrão ou a execução de um exercício.
 */
export function ExercisesScreen({ categoryId, exerciseId }) {
  const loadState = useContent(PILLAR);
  const category = EXERCISE_CATEGORIES.find((pattern) => pattern.id === categoryId);
  const catalog =
    /** @type {Record<string, {name: string, role?: {type: string, text: string}}>|undefined} */ (
      /** @type {Hipertrofia|null} */ (loadState.content)?.exerciseLibrary
    );
  const openExerciseId = category?.exercises.includes(/** @type {string} */ (exerciseId))
    ? exerciseId
    : null;
  /** @param {string} id */
  const movement = (id) => ({ exerciseId: id, name: catalog?.[id]?.name || "" });

  if (!category) return <Patterns />;
  return (
    <div className="today-screen exercises-screen">
      {openExerciseId ? (
        <Execution
          key={openExerciseId}
          category={category}
          movement={movement(openExerciseId)}
          role={catalog?.[openExerciseId]?.role}
          loadState={loadState}
        />
      ) : (
        <section
          className="ruler-block exercises-list"
          aria-label={"Exercícios de " + category.name}
        >
          <div className="exercises-wrap">
            <header className="pattern-head" key={category.id}>
              <div className="pattern-head-bar">
                <a className="back-app" href={buildLink("exercicios")}>
                  ← Exercícios
                </a>
                <PatternSwitcher current={category.id} />
              </div>
              <p className="overtitle">(padrão de movimento)</p>
              <h1 id="exercicios-titulo" tabIndex={-1} className="pattern-title">
                {category.name}
              </h1>
              <p className="pattern-summary">
                {category.exercises.length} exercícios
                {catalog &&
                  " · " +
                    category.exercises.filter((id) => catalog?.[id]?.role?.type === "primary")
                      .length +
                    " na ficha de treino"}
              </p>
            </header>
            {catalog ? (
              <Reel key={"reel-" + category.id} label={"Exercícios de " + category.name}>
                {category.exercises.map((id, i) => {
                  const { name } = movement(id);
                  const role = catalog?.[id]?.role;
                  return (
                    <Poster
                      key={id}
                      index={i}
                      href={buildLink("exercicios", category.id, id)}
                      type={role?.type}
                      label={role && LABELS[role.type]}
                      name={name}
                      note={role?.text}
                      images={getExerciseImages(id)}
                    />
                  );
                })}
              </Reel>
            ) : (
              <ContentState loadState={loadState} />
            )}
          </div>
        </section>
      )}
      <Model3D
        file="/models-3d/dumbbell-low-poly.glb"
        label="Haltere flutuando em gravidade zero"
        className="today-dumbbell today-dumbbell-range"
      />
    </div>
  );
}

/**
 * Os exercícios de um padrão num carretel: pôsteres 3:4 lado a lado, que se arrastam (ou se avançam pelas setas) e param um a um.
 * A régua embaixo anda com a rolagem. O carretel é uma região com nome, e cada pôster é um link comum: o teclado só percorre os links.
 * @param {object} props
 * @param {string} props.label - Nome acessível da região.
 * @param {import("react").ReactNode} props.children - Os pôsteres (`li`).
 * @returns {import("react").JSX.Element} O carretel com os controles e a régua.
 */
function Reel({ label, children }) {
  const root = useRef(/** @type {HTMLDivElement|null} */ (null));
  const track = useRef(/** @type {HTMLDivElement|null} */ (null));
  const [edge, setEdge] = useState("start");
  // Lê a rolagem: a régua anda por variáveis da CSS (sem renderizar a cada quadro) e só a mudança de borda vira estado.
  const read = useCallback(() => {
    const node = /** @type {HTMLDivElement} */ (track.current);
    const room = node.scrollWidth - node.clientWidth;
    const progress = room > 0 ? Math.min(1, Math.max(0, node.scrollLeft / room)) : 0;
    root.current?.style.setProperty("--p", String(progress));
    root.current?.style.setProperty(
      "--w",
      String(room > 0 ? node.clientWidth / node.scrollWidth : 1),
    );
    setEdge(room <= 1 ? "both" : progress < 0.01 ? "start" : progress > 0.99 ? "end" : "");
  }, []);
  useEffect(() => {
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [read]);
  /** @param {number} direction */
  const turn = (direction) => {
    const node = /** @type {HTMLDivElement} */ (track.current);
    node.scrollBy({
      left: direction * node.clientWidth * 0.8,
      behavior: isMotionReduced() ? "instant" : "smooth",
    });
  };
  return (
    <div className="reel" ref={root}>
      <div className="reel-track" ref={track} onScroll={read} role="region" aria-label={label}>
        <ul className="reel-list">{children}</ul>
      </div>
      <div className="reel-bar" data-edge={edge} aria-hidden={edge === "both" || undefined}>
        <span className="reel-rail">
          <i />
        </span>
        <span className="reel-controls">
          <button
            type="button"
            aria-label="Exercícios anteriores"
            disabled={edge === "start"}
            onClick={() => turn(-1)}
          >
            <Icon name="seta" size={20} />
          </button>
          <button
            type="button"
            aria-label="Próximos exercícios"
            disabled={edge === "end"}
            onClick={() => turn(1)}
          >
            <Icon name="seta" size={20} />
          </button>
        </span>
      </div>
    </div>
  );
}

/**
 * O pôster de um exercício no carretel: as duas poses em 3:4, o número e o papel na ficha sobre a imagem, e o nome embaixo.
 * O pôster inteiro é o link. Sem imagem, o espaço dela fica reservado.
 * @param {object} props
 * @param {number} props.index - Posição no padrão, para o número e a entrada em cascata.
 * @param {string} props.href - Endereço que o pôster abre.
 * @param {string} [props.type] - Papel do exercício na ficha (`primary`), que acende a etiqueta.
 * @param {string} [props.label] - Texto da etiqueta.
 * @param {string} props.name - Nome do exercício.
 * @param {string} [props.note] - Linha de apoio abaixo do nome.
 * @param {string[]} [props.images] - Imagens de execução (inicial e final, que alternam).
 * @returns {import("react").JSX.Element} O item do carretel.
 */
function Poster({ index, href, type, label, name, note, images = [] }) {
  return (
    <li style={/** @type {import("react").CSSProperties} */ ({ "--i": index })}>
      <a className="poster" href={href} data-tipo={type}>
        <span className="poster-media">
          {images.length ? (
            <CardPhoto images={images} />
          ) : (
            <span className="pose-pair" aria-hidden="true">
              <Icon name="imagem" size={32} />
            </span>
          )}
          <span className="poster-index" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          {label && <span className="poster-tag">{label}</span>}
        </span>
        <span className="poster-body">
          <strong>{name}</strong>
          {note && <span className="poster-note">{note}</span>}
          <span className="poster-open">
            Ver execução <Icon name="seta" size={20} />
          </span>
        </span>
      </a>
    </li>
  );
}

/**
 * O botão que abre a escolha de outro padrão, num popup: a lista não ganha fileira que corte.
 * @param {object} props
 * @param {string} props.current - Id do padrão aberto, marcado na lista do popup.
 */
function PatternSwitcher({ current }) {
  const [isOpen, setIsOpen] = useState(false);
  const handleClose = () => setIsOpen(false);
  return (
    <>
      <button
        type="button"
        className="pattern-switch"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        Trocar padrão <Icon name="descer" size={20} />
      </button>
      {isOpen && (
        <Dialog title="Escolher padrão" onClose={handleClose}>
          <ul className="standards-list">
            {EXERCISE_CATEGORIES.map((pattern) => (
              <li key={pattern.id}>
                <a
                  href={buildLink("exercicios", pattern.id)}
                  aria-current={pattern.id === current ? "page" : undefined}
                  onClick={handleClose}
                >
                  <span>{pattern.name}</span>
                  {pattern.id === current && <Icon name="check" size={22} />}
                </a>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </>
  );
}

/**
 * A primeira tela: o painel de abertura (o mesmo da Hoje e da EU) e o índice dos seis padrões, uma linha grande para cada um.
 * No monitor, a linha em foco (ponteiro ou teclado) acende o palco ao lado com as duas poses do padrão, e o palco é a própria
 * imagem da linha, reposicionada pela CSS: nenhuma foto é carregada duas vezes. No celular, cada linha leva a miniatura das poses.
 */
function Patterns() {
  const [active, setActive] = useState(0);
  const pattern = EXERCISE_CATEGORIES[active];
  return (
    <div className="today-screen exercises-screen">
      <PosterPanel
        id="exercicios-titulo"
        kicker="Exercícios"
        titleLines={["GYM"]}
        isTabEntry
        model="/models-3d/dumbbell-low-poly.glb"
      />
      <FeatureHighlight feature="pocket" />
      <section className="gym tab-entry" aria-label="Padrões de movimento">
        <div className="gym-wrap">
          <ol className="gym-index">
            {EXERCISE_CATEGORIES.map((item, i) => (
              <li
                key={item.id}
                style={/** @type {import("react").CSSProperties} */ ({ "--i": i })}
                data-active={i === active || undefined}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
              >
                <a className="gym-row" href={buildLink("exercicios", item.id)}>
                  <span className="gym-row-index" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <strong className="gym-row-name">
                    <span>{item.name}</span>
                  </strong>
                  <span className="gym-row-count">{item.exercises.length} exercícios</span>
                  <Icon name="seta" size={24} />
                  <CardPhoto images={getPatternImages(item)} />
                </a>
              </li>
            ))}
          </ol>
          <div className="gym-stage" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <p>
              <span>
                {String(active + 1).padStart(2, "0")} /{" "}
                {String(EXERCISE_CATEGORIES.length).padStart(2, "0")}
              </span>
              <strong key={pattern.id}>{pattern.name}</strong>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * Um exercício: o palco com as duas poses (e o seletor que fixa uma delas), o cabeçalho com o padrão, os passos como
 * linha do tempo e o erro comum. Remontada a cada exercício (a chave é o id), então a entrada anima de novo.
 * @param {object} props
 * @param {(typeof EXERCISE_CATEGORIES)[number]} props.category - O padrão que contém o exercício, de onde vem o guia.
 * @param {{exerciseId: string, name: string}} props.movement - O exercício aberto, com o id e o nome.
 * @param {{type: string, text: string}|undefined} props.role - O papel do exercício na ficha, se ele está lá.
 * @param {ReturnType<typeof useContent>} props.loadState - O conteúdo do protocolo e a situação de carregamento.
 */
function Execution({ category, movement, role, loadState }) {
  return (
    <section className="ruler-block execute">
      <div className="exercises-wrap">
        <nav aria-label="Voltar">
          <a className="back-app" href={buildLink("exercicios", category.id)}>
            ← {category.name}
          </a>
        </nav>
        <div className="execute-grid">
          <ExercisePhoto
            movement={/** @type {import("../../domain/workout.js").Movement} */ (movement)}
          />
          <div className="execute-info">
            <header className="execute-head">
              <h1 id="exercicios-titulo" tabIndex={-1} className="execute-title">
                <span>{movement.name || "Exercício"}</span>
              </h1>
              {role && (
                <p className="execute-role">
                  <span className="poster-tag" data-tipo={role.type}>
                    {LABELS[role.type]}
                  </span>
                  {role.text}
                </p>
              )}
            </header>
            <ExerciseInstructions
              content={loadState.content}
              guideId={category.guide}
              exerciseId={movement.exerciseId}
            />
          </div>
        </div>
        <ContentState loadState={loadState} />
      </div>
    </section>
  );
}

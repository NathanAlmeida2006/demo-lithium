import { useMemo, useState } from "react";
import { useContent } from "../../components/ui/useContent.js";
import {
  EXERCISE_CATEGORIES,
  getPlanExercises,
  getExerciseImages,
  getPatternImages,
  getPlanRoles,
} from "../../content/exercises.js";
import { DotField } from "../../components/ui/DotField.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { CardPhoto } from "../../components/features/CardPhoto.jsx";
import { ExercisePhoto } from "../../components/features/ExercisePhoto.jsx";
import { buildLink } from "../../components/ui/format.js";
import { Icon } from "../../components/ui/Icon.jsx";
import { Model3D } from "../../components/features/Model3D.jsx";
import { Footer } from "../../components/ui/Footer.jsx";
import { InlineText, ContentState } from "../../components/ui/ModuleText.jsx";
import { CommonMistake, ExecutionSteps } from "../../components/ui/ExecutionSteps.jsx";

/** @typedef {typeof import("../../content/hipertrofia.json")} Hipertrofia */
/**
 * Um módulo do protocolo, só com o que esta tela lê: o guia de cada exercício
 * (`execucoes`, por id), com passos, erro comum e conserto.
 * @typedef {{id: string, executions?: Record<string, {steps?: {title: string, text: string}[], error?: string|null, fix?: string|null}>}} Modulo
 */

const PILLAR = "hipertrofia";
const LABELS = /** @type {Record<string, string>} */ ({
  primary: "Na ficha",
  substitute: "Alternativa",
  fase3: "Fase 3",
});

/**
 * A aba Exercícios, em três telas que não rolam juntas: os seis padrões de
 * movimento (sem rolagem), os exercícios de um padrão e a execução de um
 * exercício, que é o guia do padrão no protocolo. Nenhum texto de execução
 * nasce aqui: o guia é o mesmo que o Kit abre. Sem imagem do exercício (`getExerciseImages`), cartão e
 * execução guardam o espaço dela.
 * @param {object} props
 * @param {string} [props.categoryId] - Id do padrão de movimento aberto (`category`); ausente mostra os seis padrões.
 * @param {string} [props.exerciseId] - Id do exercício aberto dentro do padrão.
 * @returns {import("react").JSX.Element} Os padrões, a lista de um padrão ou a execução de um exercício.
 */
export function ExercisesScreen({ categoryId, exerciseId }) {
  const loadState = useContent(PILLAR);
  const category = EXERCISE_CATEGORIES.find((pattern) => pattern.id === categoryId);
  // getPlanExercises aceita undefined na prática (`plan?.sheets`), mas o JSDoc de content/exercises.js diz object: cast local.
  const plan = /** @type {object} */ (/** @type {Hipertrofia|null} */ (loadState.content)?.plan);
  const names = useMemo(() => getPlanExercises(plan), [plan]);
  const roles = useMemo(() => getPlanRoles(plan), [plan]);
  const openExerciseId = category?.exercises.includes(/** @type {string} */ (exerciseId))
    ? exerciseId
    : null;
  /** @param {string} id */
  const movement = (id) => ({ exerciseId: id, name: names.get(id)?.name || "" });

  if (!category) return <Patterns />;
  return (
    <div className="today-screen exercises-screen [@media(max-width:767px)]:flex-[1_0_auto]">
      {!openExerciseId && (
        <h1 className="sr-only" id="exercicios-titulo" tabIndex={-1}>
          {category.name}
        </h1>
      )}
      {openExerciseId ? (
        <Execution
          category={category}
          movement={movement(openExerciseId)}
          role={roles.get(openExerciseId)}
          loadState={loadState}
        />
      ) : (
        <section
          className="ruler-block exercises-list [@media(max-width:767px)]:flex-[1_0_auto]"
          aria-label={"Exercícios de " + category.name}
        >
          <DotField variant="estelar" />
          <div className="w-full max-w-[1080px] mx-auto px-(--breath-side)">
            <nav aria-label="Voltar">
              <a className="back-app" href={buildLink("exercicios")}>
                ← Exercícios
              </a>
            </nav>
            <PatternSwitcher current={category.id} />
            {plan ? (
              <ul
                className="exercise-cards list-none m-0 p-0 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4 [@media(max-width:767px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:767px)]:gap-3"
                key={category.id}
              >
                {category.exercises.map((id, i) => {
                  const { name } = movement(id);
                  const role = roles.get(id);
                  const images = getExerciseImages(id);
                  return (
                    <ExerciseCard
                      key={id}
                      index={i}
                      href={buildLink("exercicios", category.id, id)}
                      type={role?.type}
                      label={role && LABELS[role.type]}
                      name={name}
                      note={role?.text}
                      action="Ver execução"
                      images={images}
                    />
                  );
                })}
              </ul>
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
 * O cartão de Exercícios, o mesmo nas duas listas (os seis padrões e os exercícios de um padrão): etiqueta, nome e nota à
 * esquerda, a imagem de execução à direita, e o cartão inteiro é o link. Sem imagem, o espaço dela fica reservado.
 * @param {object} props
 * @param {number} props.index - Posição na lista, para a entrada em cascata.
 * @param {string} props.href - Endereço que o cartão abre.
 * @param {string} [props.type] - Papel do exercício na ficha (`primary`), que acende a etiqueta.
 * @param {string} [props.label] - Texto da etiqueta.
 * @param {string} props.name - Nome do padrão ou do exercício.
 * @param {string} [props.note] - Linha de apoio abaixo do nome.
 * @param {string} props.action - Texto do convite ao fim do cartão.
 * @param {string[]} [props.images] - Imagens de execução (inicial e final, que alternam); sem elas, o espaço reservado.
 * @returns {import("react").JSX.Element} O item da lista com o cartão.
 */
function ExerciseCard({ index, href, type, label, name, note, action, images = [] }) {
  return (
    <li className="min-w-0" style={/** @type {import("react").CSSProperties} */ ({ "--i": index })}>
      <a
        className="exercise-card relative isolate overflow-clip grid grid-cols-[minmax(0,1fr)_38%] h-full min-h-[230px] [border:var(--thread)] bg-surface-1 text-bone [transition-property:background-color,border-color,color] [transition-timing-function:var(--ease-cut-2)] duration-(--motion-fast) hover:border-accent-interface hover:bg-accent-interface hover:text-on-accent focus-visible:border-accent-interface focus-visible:bg-accent-interface focus-visible:text-on-accent focus-visible:[outline:2px_solid_var(--accent-interface)] focus-visible:outline-offset-2 [@media(max-width:767px)]:min-h-[168px] [@media(max-width:767px)]:[&:hover:not(:focus-visible)]:border-line [@media(max-width:767px)]:[&:hover:not(:focus-visible)]:bg-surface-1 [@media(max-width:767px)]:[&:hover:not(:focus-visible)]:text-bone"
        href={href}
        data-tipo={type}
      >
        <span className="flex flex-col items-start gap-2 min-w-0 p-5 [@media(max-width:767px)]:p-4">
          {label && <span className="exercise-card-tag">{label}</span>}
          <strong className="mt-2 [font:700_clamp(30px,3.4vw,40px)/1_var(--font-secondary)] tracking-[.01em] uppercase [overflow-wrap:anywhere] hyphens-auto text-balance [@media(max-width:767px)]:text-[32px]">
            {name}
          </strong>
          {note && <span className="exercise-card-role">{note}</span>}
          <span className="exercise-card-open inline-flex items-center gap-2 mt-auto pt-4 [font:700_16px/1_var(--font-secondary)] tracking-[.06em] uppercase">
            {action} <Icon name="seta" size={20} />
          </span>
        </span>
        {images.length ? (
          <CardPhoto images={images} />
        ) : (
          <span
            className="grid place-items-center w-full h-full object-cover [border-left:var(--thread)] bg-surface-2 text-silver"
            aria-hidden="true"
          >
            <Icon name="imagem" size={32} />
          </span>
        )}
      </a>
    </li>
  );
}

/**
 * O padrão atual como um botão que abre a escolha de outro, num popup: um nome só na tela, sem fileira que corte.
 * @param {object} props
 * @param {string} props.current - Id do padrão aberto, que o botão mostra.
 */
function PatternSwitcher({ current }) {
  const [isOpen, setIsOpen] = useState(false);
  const handleClose = () => setIsOpen(false);
  return (
    <div className="mb-5">
      <button
        type="button"
        className="standard-current w-full min-h-[72px] flex items-center gap-4 py-3 px-4 [border:var(--thread)] bg-surface-1 text-bone text-left [transition-property:background-color,border-color] [transition-timing-function:var(--ease-cut-2)] duration-(--motion-fast) hover:border-accent-interface hover:bg-surface-2 focus-visible:border-accent-interface focus-visible:bg-surface-2 focus-visible:[outline:2px_solid_var(--accent-interface)] focus-visible:outline-offset-2 [@media(max-width:359px)]:gap-3 [@media(max-width:359px)]:px-3"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <span className="flex-1 min-w-0 grid gap-1">
          <span className="text-silver text-[13px] leading-[1.2]">Padrão de movimento</span>
          <strong
            key={current}
            className="[overflow-wrap:anywhere] [font:700_clamp(24px,4vw,34px)/1_var(--font-secondary)] tracking-[.02em] uppercase [@media(max-width:359px)]:text-[21px]"
          >
            {
              /** @type {(typeof EXERCISE_CATEGORIES)[number]} */ (
                EXERCISE_CATEGORIES.find((pattern) => pattern.id === current)
              ).name
            }
          </strong>
        </span>
        <span className="flex-none inline-flex items-center gap-2 text-accent-interface [font:700_16px/1_var(--font-secondary)] tracking-[.06em] uppercase">
          Trocar <Icon name="descer" size={20} />
        </span>
      </button>
      {isOpen && (
        <Dialog title="Escolher padrão" onClose={handleClose}>
          <ul className="standards-list list-none m-0 p-0">
            {EXERCISE_CATEGORIES.map((pattern) => (
              <li key={pattern.id} className="[&:not(:first-child)]:[border-top:var(--thread)]">
                <a
                  href={buildLink("exercicios", pattern.id)}
                  aria-current={pattern.id === current ? "page" : undefined}
                  onClick={handleClose}
                  className="relative flex items-center justify-between gap-3 min-h-[64px] py-3 px-5 text-silver [font:700_26px/1_var(--font-secondary)] tracking-[.02em] uppercase [transition-property:background-color,color] [transition-timing-function:var(--ease-cut-2)] duration-(--motion-fast) hover:bg-surface-2 hover:text-bone focus-visible:bg-surface-2 focus-visible:text-bone aria-[current]:text-bone"
                >
                  <span>{pattern.name}</span>
                  {pattern.id === current && <Icon name="check" size={22} />}
                </a>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  );
}

/** A primeira tela: o título e os seis padrões, na mesma lista de cartões dos exercícios de um padrão; o haltere e o rodapé da Home vêm abaixo, como lá. */
function Patterns() {
  return (
    <div className="today-screen exercises-screen [@media(max-width:767px)]:flex-[1_0_auto]">
      <section className="record-startup" aria-labelledby="exercicios-titulo">
        <DotField variant="capa" />
        <div className="record-envelope">
          <header className="note-heading">
            <p className="overtitle">(execução)</p>
            <h1 id="exercicios-titulo" tabIndex={-1}>
              Exercícios.
            </h1>
            <p className="copy-secondary">O jeito certo de executar.</p>
          </header>
        </div>
      </section>
      <section className="ruler-block exercises-list" aria-label="Padrões de movimento">
        <DotField variant="estelar" />
        <div className="w-full max-w-[1080px] mx-auto px-(--breath-side)">
          <ul className="exercise-cards list-none m-0 p-0 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4 [@media(max-width:767px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:767px)]:gap-3">
            {EXERCISE_CATEGORIES.map((pattern, i) => (
              <ExerciseCard
                key={pattern.id}
                index={i}
                href={buildLink("exercicios", pattern.id)}
                label={pattern.exercises.length + " exercícios"}
                name={pattern.name}
                action="Ver exercícios"
                images={getPatternImages(pattern)}
              />
            ))}
          </ul>
        </div>
      </section>
      <Model3D
        file="/models-3d/dumbbell-low-poly.glb"
        label="Haltere flutuando em gravidade zero"
        className="today-dumbbell today-dumbbell-range"
      />
      <Footer />
    </div>
  );
}

/**
 * Um exercício: a foto em cima (as duas posições, ou o espaço reservado quando não há imagem), o nome, os passos em frases curtas e o erro
 * comum.
 * @param {object} props
 * @param {(typeof EXERCISE_CATEGORIES)[number]} props.category - O padrão que contém o exercício, de onde vem o guia.
 * @param {{exerciseId: string, name: string}} props.movement - O exercício aberto, com o id e o nome.
 * @param {{type: string, text: string}|undefined} props.role - O papel do exercício na ficha, se ele está lá.
 * @param {ReturnType<typeof useContent>} props.loadState - O conteúdo do protocolo e a situação de carregamento.
 */
function Execution({ category, movement, role, loadState }) {
  const guide = /** @type {{sessions: {modules: Modulo[]}[]}|null} */ (loadState.content)?.sessions
    .flatMap((session) => session.modules)
    .find((moduleItem) => moduleItem.id === category.guide);
  const {
    steps: steps = [],
    error: error = null,
    fix: correction = null,
  } = guide?.executions?.[movement.exerciseId] ?? {};
  return (
    <section className="ruler-block execute">
      <DotField variant="estelar" />
      <div className="w-full max-w-[1080px] mx-auto px-(--breath-side)">
        <nav aria-label="Voltar">
          <a className="back-app" href={buildLink("exercicios", category.id)}>
            ← {category.name}
          </a>
        </nav>
        <div className="execute-grid grid gap-5 mt-2 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-6 md:items-start">
          <ExercisePhoto
            movement={/** @type {import("../../domain/workout.js").Movement} */ (movement)}
          />
          <div className="grid gap-5 content-start min-w-0">
            <header className="grid gap-2 justify-items-start">
              {role && (
                <span className="exercise-card-tag" data-tipo={role.type}>
                  {LABELS[role.type]}
                </span>
              )}
              <h1
                id="exercicios-titulo"
                tabIndex={-1}
                className="m-0 [font:800_clamp(34px,9vw,52px)/1_var(--font-secondary)] tracking-[.01em] uppercase text-balance [overflow-wrap:anywhere]"
              >
                {movement.name || "Exercício"}
              </h1>
              {role && <p className="m-0 text-silver text-[16px]">{role.text}</p>}
            </header>
            {steps.length > 0 && (
              <ExecutionSteps
                label="Como fazer"
                steps={steps.map((step, i) => ({
                  stepKey: i,
                  title: step.title,
                  text: <InlineText text={step.text} />,
                }))}
              />
            )}
            {error && (
              <CommonMistake>
                <p className="overtitle">(erro comum)</p>
                <p>
                  <InlineText text={error} />
                </p>
                {correction && (
                  <p className="text-silver">
                    <strong>Corrija:</strong> <InlineText text={correction} />
                  </p>
                )}
              </CommonMistake>
            )}
          </div>
        </div>
        <ContentState loadState={loadState} />
      </div>
    </section>
  );
}

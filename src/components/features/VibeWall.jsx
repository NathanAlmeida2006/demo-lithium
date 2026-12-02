import { useEffect, useRef } from "react";
import { VIBE_TYPES } from "../../domain/vibe.js";
import { padTwoDigits, formatDate } from "../ui/format.js";
import { revealInCascade } from "../../sensory/reveal.js";
import { DotField } from "../ui/DotField.jsx";
import { Icon } from "../ui/Icon.jsx";
import { PosterPanel } from "../ui/PosterPanel.jsx";
import { PieceErrorBoundary } from "../../app/ScreenError.jsx";
import { openPaywall } from "../../demo/paywall-store.ts";

/**
 * O mural do Social Vibe na demo: o vídeo em destaque e recortes travados, sem título nem capa reais.
 * `isCompact` é a versão da Hoje: sem o cartaz "Social Vibe" e com `moreLink` no pé. `titleAs` é "h2" por padrão
 * (a Hoje já tem o seu h1); a aba Vibe da EU passa "h1".
 *
 * @param {object} props
 * @param {import("../../domain/vibe.js").Vibe} props.vibe - Conteúdo do Social Vibe (`headline`, `clips`, `lastUpdatedAt`).
 * @param {boolean} [props.isCompact=false] - Versão da Hoje.
 * @param {import("react").ReactNode} [props.moreLink] - Link no pé da versão compacta.
 * @param {"h1"|"h2"} [props.titleAs="h2"] - Nível do título do cartaz.
 * @returns {import("react").JSX.Element} O mural.
 */
function VibeWallInner({ vibe, isCompact = false, moreLink, titleAs = "h2" }) {
  const root = useRef(/** @type {HTMLElement|null} */ (null));
  useEffect(() => {
    // O efeito roda depois do mount, com a seção já na página.
    revealInCascade(
      /** @type {HTMLElement} */ (root.current).querySelectorAll(".vibe-wall__clips > li"),
      {
        interval: 70,
      },
    );
  }, []);
  const videos = /** @type {import("../../domain/vibe.js").VibePost[]} */ (
    [vibe.headline, ...vibe.clips].filter(Boolean)
  );
  const shownVideos = isCompact ? videos.slice(0, 3) : videos;

  return (
    // Na Hoje o cartaz sai e ficam só os vídeos: a seção leva o nome no rótulo, sem título na tela.
    <section
      className="vibe-wall"
      data-compacto={isCompact || undefined}
      aria-label={isCompact ? "Social Vibe" : undefined}
      aria-labelledby={isCompact ? undefined : "mural-vibe-rotulo"}
      ref={root}
    >
      {!isCompact && (
        <PosterPanel
          id="mural-vibe-rotulo"
          titleAs={titleAs}
          kicker="social vibe"
          titleLines={["Social", "Vibe"]}
          model="/models-3d/bolt-low-poly.glb"
        />
      )}
      <div className="vibe-wall__core relative mx-auto grid w-full max-w-[1080px] gap-7 pt-7 [padding-inline:var(--breath-side)]">
        {/* Na Hoje o mural mora dentro do "Também hoje" e usa o campo dele. */}
        {!isCompact && <DotField variant="estelar" />}
        {shownVideos.length > 0 && (
          <ol className="vibe-wall__clips">
            {shownVideos.map((post, i) => (
              <li key={post.url}>
                <Clip post={post} index={i + 1} />
              </li>
            ))}
            {Array.from({ length: isCompact ? 2 : 3 }, (_, i) => (
              <li key={"locked-" + i}>
                <LockedClip index={shownVideos.length + i + 1} label="Vídeo bloqueado" />
              </li>
            ))}
          </ol>
        )}
        {!isCompact && (
          <section className="vibe-wall__section grid gap-6" aria-labelledby="mural-vibe-travados">
            <h2 id="mural-vibe-travados">Shorts, notícias e playlists</h2>
            <ol className="vibe-wall__clips">
              {["Shorts", "Notícias de fisiculturismo", "Playlists de treino"].map((label, i) => (
                <li key={label}>
                  <LockedClip index={i + 1} label={label} />
                </li>
              ))}
            </ol>
          </section>
        )}
        {moreLink}
        {!isCompact && vibe.lastUpdatedAt && (
          <p className="m-[0] text-silver text-[13px]">
            Amostra de {formatDate(vibe.lastUpdatedAt)}. O vídeo abre fora da demo, em outra aba.
          </p>
        )}
      </div>
    </section>
  );
}

// Rede própria: se o mural quebra, some só ele; a tela fica.
/** @param {Parameters<typeof VibeWallInner>[0]} props */
export const VibeWall = (props) => (
  <PieceErrorBoundary>
    <VibeWallInner {...props} />
  </PieceErrorBoundary>
);

/**
 * Um recorte travado: sem título nem capa reais, só o cadeado.
 * @param {{index: number, label: string}} props
 */
function LockedClip({ index, label }) {
  return (
    <button
      type="button"
      className="vibe-wall__clip vibe-wall__clip--locked is-locked"
      onClick={() => openPaywall("vibe")}
    >
      <span className="vibe-wall__top">
        <span className="vibe-wall__index">[{padTwoDigits(index)}]</span>
      </span>
      <Icon name="cadeado" size={32} />
      <strong className="vibe-wall__clip-heading">{label}</strong>
      <span className="vibe-wall__foot">
        No app completo <span className="sr-only">(bloqueado)</span>
      </span>
    </button>
  );
}

const OUTSIDE_NOTE = <span className="sr-only"> (abre fora do app)</span>;
/** @param {import("../../domain/vibe.js").VibePost} post */
const renderSource = (post) => (
  <span className="vibe-wall__foot">
    {[post.source, post.date && formatDate(post.date)].filter(Boolean).join(" · ")}
    <span aria-hidden="true"> ↗</span>
    {OUTSIDE_NOTE}
  </span>
);

/**
 * O recorte: preso por fita, num ângulo; o par vira papel claro e pinta o próprio papel.
 * @param {{post: import("../../domain/vibe.js").VibePost, index: number}} props
 */
function Clip({ post, index }) {
  const [label, color] = VIBE_TYPES[post.type];
  return (
    <a className="vibe-wall__clip" href={post.url} target="_blank" rel="noopener noreferrer">
      {post.thumb && (
        <span className="vibe-wall__cover-box">
          <img className="vibe-wall__clip-cover" src={post.thumb} alt="" loading="lazy" />
        </span>
      )}
      <span className="vibe-wall__avatar" aria-hidden="true">
        {post.source?.[0]}
      </span>
      <span className="vibe-wall__top">
        <span className="vibe-wall__index">[{padTwoDigits(index)}]</span>
        <span className="vibe-wall__tag" data-cor={color}>
          {label}
        </span>
      </span>
      <strong className="vibe-wall__clip-heading">{post.title}</strong>
      {post.summary && (
        <span className="vibe-wall__summary max-w-[60ch] text-silver text-[15px] leading-[1.55]">
          {post.summary}
        </span>
      )}
      {renderSource(post)}
    </a>
  );
}

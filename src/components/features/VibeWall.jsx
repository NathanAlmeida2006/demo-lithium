import { Icon } from "../ui/Icon.jsx";
import { PosterPanel } from "../ui/PosterPanel.jsx";
import { PieceErrorBoundary } from "../../app/ScreenError.jsx";
import { openPaywall } from "../../demo/paywall-store.ts";

/** @typedef {import("../../data/demo-vibe.ts").DemoVibeCard} Card */

/**
 * O mural do Social Vibe na demo, com o desenho do app pago e o conteúdo da landing: vídeos, Shorts e notícias que
 * explicam o mural. Cada cartão leva ao Paywall, porque o mural de verdade é do app completo. `isCompact` é a versão
 * da Hoje: só os vídeos, sem o cartaz, e a capa mostra o cadeado de tempos em tempos.
 * @param {object} props
 * @param {import("../../data/demo-vibe.ts").DemoVibe} props.vibe - O conteúdo do mural.
 * @param {boolean} [props.isCompact=false] - Versão da Hoje.
 * @param {"h1"|"h2"} [props.titleAs="h2"] - Nível do título do cartaz.
 * @returns {import("react").JSX.Element} O mural.
 */
function VibeWallInner({ vibe, isCompact = false, titleAs = "h2" }) {
  return (
    <section
      className="vibe-wall"
      aria-label={isCompact ? "Social Vibe" : undefined}
      aria-labelledby={isCompact ? undefined : "mural-vibe-rotulo"}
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
      <div className="vibe-wall__core" data-compact={isCompact || undefined}>
        <div>
          {!isCompact && (
            <header className="today-section-heading">
              <h2>Vídeos</h2>
            </header>
          )}
          <ClipList posts={vibe.videos} hasLock={isCompact} />
        </div>
        {!isCompact && (
          <>
            <section aria-labelledby="mural-vibe-curtos">
              <header className="today-section-heading">
                <h2 id="mural-vibe-curtos">Shorts</h2>
              </header>
              <ClipList posts={vibe.shorts} isShorts />
            </section>
            <section aria-labelledby="mural-vibe-noticias">
              <header className="today-section-heading">
                <h2 id="mural-vibe-noticias">Notícias · fisiculturismo</h2>
              </header>
              <ul className="vibe-wall__news-list" role="list">
                {vibe.news.map((post) => (
                  <li key={post.title}>
                    <NewsCard post={post} />
                  </li>
                ))}
              </ul>
            </section>
          </>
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

const LOCKED_NOTE = <span className="sr-only"> (bloqueado)</span>;

/** @param {Card} post */
const coverStyle = (post) => ({ objectPosition: post.position });

/** @param {{posts: (Card & {avatar?: string})[], isShorts?: boolean, hasLock?: boolean}} props */
function ClipList({ posts, isShorts = false, hasLock = false }) {
  return (
    <ul className="vibe-wall__clips" data-shorts={isShorts || undefined} role="list">
      {posts.map((post, i) => (
        <li key={post.title} style={/** @type {import("react").CSSProperties} */ ({ "--i": i })}>
          <button
            type="button"
            className="vibe-wall__clip is-locked"
            onClick={() => openPaywall("vibe")}
          >
            <span className="vibe-wall__cover-box">
              <span className="vibe-wall__cover-art">
                <img
                  className="vibe-wall__clip-cover"
                  src={post.cover}
                  style={coverStyle(post)}
                  alt=""
                  loading="lazy"
                />
              </span>
              {!isShorts && <span className="vibe-wall__play" aria-hidden="true" />}
              {hasLock && (
                <span className="vibe-wall__lock" aria-hidden="true">
                  <Icon name="cadeado" size={32} />
                  <span className="vibe-wall__lock-cta">GARANTE SEU ACESSO</span>
                </span>
              )}
            </span>
            {post.avatar && (
              <img className="vibe-wall__avatar" src={post.avatar} alt="" loading="lazy" />
            )}
            <strong className="vibe-wall__clip-heading">{post.title}</strong>
            <span className="vibe-wall__foot">
              <span>{post.source}</span>
              {LOCKED_NOTE}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** @param {{post: Card & {summary: string}}} props */
function NewsCard({ post }) {
  return (
    <button type="button" className="vibe-wall__news is-locked" onClick={() => openPaywall("vibe")}>
      <img
        className="vibe-wall__news-photo"
        src={post.cover}
        style={coverStyle(post)}
        alt=""
        loading="lazy"
      />
      <span className="vibe-wall__news-copy">
        <span className="vibe-wall__news-meta">
          <b>{post.source}</b>
        </span>
        <strong className="vibe-wall__news-title">{post.title}</strong>
        <span className="copy-secondary">{post.summary}</span>
        <span className="vibe-wall__news-action" aria-hidden="true">
          Abrir <span>→</span>
        </span>
        {LOCKED_NOTE}
      </span>
    </button>
  );
}

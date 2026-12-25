import { PROFILE, SITE, WORK } from '../content/site.js'

export const external = { target: '_blank', rel: 'noopener noreferrer' }

export function Document({ page, assets, build, children }) {
  const url = SITE + page.path
  const image = `${SITE}/cards/${page.card ?? 'home'}.jpg`
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {assets.csp && <meta httpEquiv="Content-Security-Policy" content={assets.csp} />}
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <meta name="author" content={`${PROFILE.name} (${PROFILE.handle})`} />
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content="#0a0a0a" />
        {page.noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
        <meta property="og:type" content={page.type ?? 'website'} />
        <meta property="og:site_name" content="H4ch1.Net" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:image" content={image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {['archivo', 'geist'].map(font => (
          <link
            rel="preload"
            href={`/fonts/${font}-latin-var.woff2`}
            as="font"
            type="font/woff2"
            crossOrigin=""
            key={font}
          />
        ))}
        {assets.css.map(href => (
          <link rel="stylesheet" href={href} key={href} />
        ))}
        {page.jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(page.jsonLd).replace(/</g, '\\u003c') }}
          />
        )}
        <script type="module" src={assets.js} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header current={page.path} hasLogs={page.hasLogs} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer build={build} />
      </body>
    </html>
  )
}

function Header({ current, hasLogs }) {
  const home = current === '/' ? '' : '/'
  return (
    <header className="top">
      <div className="wrap top__in">
        <a className="brand" href="/" aria-label="H4ch1.Net, home">
          H4ch1.Net
        </a>
        <nav aria-label="Main">
          <a href={`${home}#work`}>Projects</a>
          <a className="top__extra" href={`${home}#results`}>
            Results
          </a>
          <a href={`${home}#background`}>Experience</a>
          {hasLogs && (
            <a className="top__extra" href="/logs/">
              Logs
            </a>
          )}
          <a href={`${home}#contact`}>Contact</a>
        </nav>
      </div>
    </header>
  )
}

function Footer({ build }) {
  return (
    <footer className="foot">
      <div className="wrap foot__in">
        <p>© {build.date.slice(0, 4)} H4ch1.Net</p>
        <p>
          Build {build.sha}, {build.date}.{' '}
          <a href={PROFILE.source} {...external}>
            Source
          </a>
        </p>
      </div>
    </footer>
  )
}

export const Assisted = ({ children = WORK.assisted }) => <span className="assisted">{children}</span>

// A capture from public/work/, made by scripts/make-shots.py.
export function Shot({ shot, sizes, eager, height = 1000 }) {
  return (
    <img
      className="shot"
      src={`/work/${shot.src}-1600.webp`}
      srcSet={`/work/${shot.src}-800.webp 800w, /work/${shot.src}-1600.webp 1600w`}
      sizes={sizes}
      width="1600"
      height={shot.height ?? height}
      alt={shot.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}

// A short clip without sound, made by scripts/make-clips.py. client/main.js plays
// it while it is on screen. Without JavaScript, or if the visitor asked for less
// motion, it waits for a click. The still is a separate picture so it can load late. morph:
// a project's id, on the clip that grows into the one on that project's page. glow:
// the color of its light on the floor. eager: the first picture on the page.
export function Clip({ src, alt, caption, morph, glow, eager }) {
  return (
    <figure className={glow ? `clip clip--${glow}` : 'clip'}>
      <div className="clip__frame" data-morph={morph}>
        <img
          src={`/work/${src}.webp`}
          width="960"
          height="720"
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
        />
        <video
          src={`/work/${src}.mp4`}
          width="960"
          height="720"
          aria-label={alt}
          controls
          muted
          loop
          playsInline
          preload="none"
        />
        <button type="button" hidden>
          <span />
        </button>
      </div>
      {glow && <div className="spill" />}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

// A render from public/render/, made by art/route.py. Behind text it only sets
// the scene, so it has no description unless one is given.
export function Photo({ name, widths, phone, width, height, eager, alt = '', sizes = '100vw' }) {
  const set = (n, all, type) => all.map(w => `/render/${n}-${w}.${type} ${w}w`).join(', ')
  return (
    <picture className="photo">
      {phone && <source media="(max-width: 799px)" type="image/avif" srcSet={set(`${name}-phone`, phone, 'avif')} />}
      {phone && <source media="(max-width: 799px)" type="image/webp" srcSet={set(`${name}-phone`, phone, 'webp')} />}
      <source type="image/avif" srcSet={set(name, widths, 'avif')} sizes={sizes} />
      <img
        src={`/render/${name}-${widths.at(-1)}.webp`}
        srcSet={set(name, widths, 'webp')}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
      />
    </picture>
  )
}

// Python, lightly colored. The pattern splits the text into comments, strings,
// keywords, numbers and everything else.
const PYTHON =
  /(#.*|"[^"]*"|\b(?:def|return|if|elif|else|for|while|in|not|and|or|is|None|True|False)\b|\b\d+(?:\.\d+)?\b)/
const tokenKind = t => (/^#/.test(t) ? 'c' : /^"/.test(t) ? 's' : /^\d/.test(t) ? 'n' : 'k')

export function Code({ text, label }) {
  return (
    <pre className="terminal code" tabIndex={0} aria-label={label}>
      <code>
        {text.split(PYTHON).map((t, i) =>
          i % 2 ? (
            <span key={i} className={`code__${tokenKind(t)}`}>
              {t}
            </span>
          ) : (
            t
          )
        )}
      </code>
    </pre>
  )
}

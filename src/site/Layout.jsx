import { PROFILE, SITE } from '../content/site.js'

// Runs before first paint so a saved theme never flashes.
export const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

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
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#f3f4f3" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#101213" media="(prefers-color-scheme: dark)" />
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
        <link rel="preload" href="/fonts/barlow-semi-condensed-600.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/barlow-400.woff2" as="font" type="font/woff2" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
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
          <Mark />
          <span>H4ch1.Net</span>
        </a>
        <nav aria-label="Main">
          <a href={`${home}#work`}>Projects</a>
          <a href={`${home}#experience`}>Experience</a>
          <a href={`${home}#results`}>Results</a>
          {hasLogs && <a href="/logs/">Logs</a>}
          <a href={`${home}#contact`}>Contact</a>
        </nav>
        <button type="button" className="lights" data-lights aria-pressed="false" hidden>
          <span className="lights__plate" aria-hidden="true">
            <span className="lights__rocker" />
          </span>
          <span className="lights__text">Lights</span>
        </button>
      </div>
    </header>
  )
}

// A network jack with its link light on.
function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <rect width="32" height="32" rx="5" className="mark__case" />
      <path d="M6 13h5V9h10v4h5v12H6z" className="mark__hole" />
      <path d="M11 25v-5M14.3 25v-5M17.7 25v-5M21 25v-5" className="mark__pins" />
      <rect x="22" y="5" width="5" height="3.4" rx="1" className="mark__led" />
    </svg>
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

export function Shot({ shot, sizes, eager, className = '' }) {
  const tall = shot.src === 'argus' ? 898 : 1000
  return (
    <img
      className={`shot ${className}`}
      src={`/work/${shot.src}-1600.webp`}
      srcSet={`/work/${shot.src}-800.webp 800w, /work/${shot.src}-1600.webp 1600w`}
      sizes={sizes}
      width="1600"
      height={tall}
      alt={shot.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}

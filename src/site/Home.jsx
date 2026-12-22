import { MORE_PROJECTS, PROJECTS } from '../content/projects.js'
import { AI_WORK, BACKGROUND, CONTACT, HERO, HONORS, PROFILE, RESULTS, SETUP_TOOL, WORK } from '../content/site.js'
import { Clip, Photo, Shot, external } from './Layout.jsx'

const inGroup = name => PROJECTS.filter(p => p.group === name)
const liveLink = p => p.links.find(l => /live/i.test(l.label))
const sourceLink = p => p.links.find(l => /source/i.test(l.label))

export function Home({ logs }) {
  return (
    <>
      <Hero />
      <Work />
      <Results />
      <Background />
      {logs.length > 0 && <LogsTeaser logs={logs} />}
      <Contact />
    </>
  )
}

/* Hero --------------------------------------------------------------- */

function Hero() {
  return (
    <section className="hero" aria-labelledby="title">
      <Photo name="hero" widths={[1200, 1800, 2400]} phone={[780, 1170]} width="2400" height="1350" eager />
      <div className="wrap hero__in">
        <div>
          <h1 id="title">{HERO.title}</h1>
          <p className="hero__lede">{HERO.lede}</p>
          <p className="actions">
            <a className="button" href={`mailto:${PROFILE.email}`}>
              Email me
            </a>
            <a className="button button--plain" href="#work">
              See the projects
            </a>
          </p>
        </div>
        <p className="hero__note">
          {HERO.note} <a href="/work/rover/">How it works</a>
        </p>
      </div>
    </section>
  )
}

/* Work --------------------------------------------------------------- */

function Work() {
  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="work-title">{WORK.title}</h2>
          <p>{WORK.lede}</p>
        </header>

        {inGroup('lead').map(p => (
          <article className="feature" key={p.id}>
            <div className="feature__text">
              <h3>
                <a href={`/work/${p.id}/`}>{p.name}</a>
              </h3>
              <p className="muted">
                {p.kind}, {p.year}
              </p>
              {p.home.map(t => (
                <p key={t}>{t}</p>
              ))}
              <p className="links">
                <a href={`/work/${p.id}/`}>How it works</a>
                <a href={sourceLink(p).href} {...external} aria-label={`${p.name} source on GitHub`}>
                  Source
                </a>
              </p>
            </div>
            {p.clip ? (
              <Clip {...p.clip} />
            ) : (
              <Shot shot={p.thumb} sizes="(min-width: 1340px) 670px, (min-width: 800px) 52vw, 94vw" />
            )}
          </article>
        ))}

        <SetupTool />

        <header className="section__head section__head--sub">
          <h3>{AI_WORK.title}</h3>
          <p>{AI_WORK.lede}</p>
        </header>
        <div className="cards">
          {inGroup('ai').map(p => (
            <Card key={p.id} project={p} />
          ))}
        </div>

        <ul className="more" aria-label="More projects">
          {inGroup('more').map(p => (
            <li key={p.id}>
              <a href={`/work/${p.id}/`}>{p.name}</a>
              <span>{p.kind}</span>
              <span className="muted">Built with AI</span>
            </li>
          ))}
          {MORE_PROJECTS.map(p => (
            <li key={p.name}>
              <a href={p.href} {...external}>
                {p.name}
              </a>
              <span>{p.kind}</span>
              <span className="muted">{p.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SetupTool() {
  const { name, kind, text, note, chart } = SETUP_TOOL
  return (
    <article className="feature">
      <div className="feature__text">
        <h3>{name}</h3>
        <p className="muted">{kind}</p>
        {text.map(t => (
          <p key={t}>{t}</p>
        ))}
        <p className="muted">{note}</p>
      </div>
      <figure className="runs">
        <figcaption>{chart.title}</figcaption>
        {[chart.before, chart.after].map(run => (
          <div className="runs__row" key={run.label}>
            <p>{run.label}</p>
            <div aria-hidden="true">
              {Array.from({ length: chart.of }, (_, i) => (
                <span key={i} className={i < run.count ? 'on' : undefined} />
              ))}
            </div>
          </div>
        ))}
      </figure>
    </article>
  )
}

function Card({ project: p }) {
  const live = liveLink(p)
  return (
    <article className="card">
      <Shot shot={p.thumb} height={960} sizes="(min-width: 1340px) 390px, (min-width: 800px) 30vw, 94vw" />
      <h3>
        <a href={`/work/${p.id}/`}>{p.name}</a>
      </h3>
      <p>{p.summary}</p>
      <p className="links">
        {live && (
          <a href={live.href} {...external} aria-label={`Open ${p.name}, live app`}>
            Live app
          </a>
        )}
        <a href={sourceLink(p).href} {...external} aria-label={`${p.name} source on GitHub`}>
          Source
        </a>
      </p>
    </article>
  )
}

/* Results ------------------------------------------------------------ */

function Results() {
  return (
    <section id="results" className="section" aria-labelledby="results-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="results-title">{RESULTS.title}</h2>
          <p>
            <a href="/results/">{RESULTS.more}</a>
          </p>
        </header>
        <ul className="honors">
          {HONORS.map(h => (
            <li key={h.title}>
              <p className="honors__mark">{h.mark}</p>
              <h3>{h.title}</h3>
              <p>
                {h.detail}{' '}
                {h.verify && (
                  <a href={h.verify} {...external} aria-label={`Verify ${h.title}`}>
                    Verify
                  </a>
                )}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* Background --------------------------------------------------------- */

function Background() {
  return (
    <section id="background" className="section" aria-labelledby="background-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="background-title">{BACKGROUND.title}</h2>
        </header>
        <ul className="jobs">
          {BACKGROUND.rows.map(row => (
            <li key={row.title}>
              <div>
                <h3>{row.title}</h3>
                {row.detail && <p className="muted">{row.detail}</p>}
              </div>
              <div className="points">
                {row.points.map(t => (
                  <p key={t}>{t}</p>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function LogsTeaser({ logs }) {
  return (
    <section className="section" aria-labelledby="logs-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="logs-title">Logs</h2>
          <p>Short, dated notes.</p>
        </header>
        <ul className="rows">
          {logs.slice(0, 5).map(l => (
            <li key={l.slug}>
              <a href={`/logs/#${l.slug}`}>{l.title}</a>
              <time dateTime={l.date}>{l.date}</time>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <Photo name="turn" widths={[1200, 1800, 2400]} width="2400" height="1100" />
      <div className="wrap contact__text">
        <h2 id="contact-title">{CONTACT.title}</h2>
        <div>
          <p>{CONTACT.lede}</p>
          <p className="contact__mail">
            <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
            <button type="button" className="button button--plain" data-copy={PROFILE.email} hidden>
              Copy
            </button>
          </p>
          <p className="links">
            <a href={PROFILE.github} {...external}>
              GitHub
            </a>
            <a href={PROFILE.linkedin} {...external}>
              LinkedIn
            </a>
            <span>{CONTACT.resume}</span>
          </p>
        </div>
      </div>
    </section>
  )
}

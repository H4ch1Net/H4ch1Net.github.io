import { MORE_PROJECTS, PROJECTS } from '../content/projects.js'
import {
  CERTS,
  COMPETITIONS,
  CONTACT,
  EDUCATION,
  EMPLOYER,
  EXPERIENCE,
  HERO,
  HONORS,
  IMAGING,
  LEADERSHIP,
  NCL_SEASONS,
  PROFILE,
  RESULTS,
  TIERS,
  TOOLBOX,
  WORK,
} from '../content/site.js'
import { rackSvg } from '../rack/markup.js'
import { createSession, prompt, run } from '../rack/ios.js'
import { Switch } from '../rack/switch.js'
import { Shot, external } from './Layout.jsx'

export function Home({ rack, logs }) {
  return (
    <>
      <Hero rack={rack} />
      <Work />
      <Experience />
      <Results />
      <Toolbox />
      {logs.length > 0 && <LogsTeaser logs={logs} />}
      <Contact />
    </>
  )
}

/* Hero --------------------------------------------------------------- */

const COMMANDS = ['show interfaces status', 'show version', 'show inventory', 'show cdp neighbors', '?']

function Hero({ rack }) {
  const sw = new Switch([...rack.cables, { ...rack.spare, loop: true }])
  const session = createSession(sw, rack.info)
  const first = `${prompt(session)}show interfaces status`
  const table = run(session, 'show interfaces status', 80).lines
  const picture = `${rackSvg(1240, rack.cables, rack.spare).replace('rack-svg', 'rack-svg rack-svg--wide')}${rackSvg(358, rack.cables, rack.spare).replace('rack-svg', 'rack-svg rack-svg--narrow')}`

  return (
    <section className="hero" aria-labelledby="title" data-rack-root>
      <div className="wrap hero__head">
        <h1 id="title">{HERO.title}</h1>
        <div className="hero__intro">
          <p>{HERO.lede}</p>
          <p>
            <strong>{HERO.seeking}</strong>
          </p>
          <p className="actions">
            <a className="button" href={`mailto:${PROFILE.email}`}>
              Email me
            </a>
            <a className="button button--plain" href="#work">
              See the projects
            </a>
          </p>
        </div>
      </div>

      <div className="closet">
        <div className="wrap">
          <div className="rack" data-rack dangerouslySetInnerHTML={{ __html: picture }} />
          <p className="caption" data-caption role="status">
            Each cable is a project. Pull one out, or follow a label to read about it.
          </p>
        </div>
      </div>

      <div className="wrap">
        <div className="console">
          <div className="console__screen">
            <div className="console__out" data-output role="log" aria-label="Switch console output" tabIndex={0}>
              <pre>{[first, ...table].join('\n')}</pre>
            </div>
            <form className="console__in" data-console>
              <label htmlFor="command" data-prompt>
                {prompt(session)}
              </label>
              <input
                id="command"
                name="command"
                type="text"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby="console-help"
              />
            </form>
          </div>
          <div className="console__chips" data-commands>
            <p id="console-help">This is a working console. Type a command, or try one of these.</p>
            {COMMANDS.map(c => (
              <button type="button" key={c} aria-label={c === '?' ? 'List all commands' : undefined}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
      <script
        type="application/json"
        data-rack-data=""
        dangerouslySetInnerHTML={{ __html: JSON.stringify(rack).replace(/</g, '\\u003c') }}
      />
    </section>
  )
}

/* Work --------------------------------------------------------------- */

// Wide cards take the full width; the rest sit in pairs.
const WIDE = new Set(['sentryd', 'argus', 'bagley'])

function Work() {
  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="work-title">{WORK.title}</h2>
          <p>{WORK.lede}</p>
        </header>
        <div className="cards">
          {PROJECTS.map((p, i) => (
            <Card key={p.id} project={p} wide={WIDE.has(p.id)} flip={p.id === 'argus'} eager={i === 0} />
          ))}
        </div>

        <h3 className="more__title">Also built</h3>
        <ul className="more">
          {MORE_PROJECTS.map(p => (
            <li key={p.name}>
              <div>
                <h4>
                  {p.href ? (
                    <a href={p.href} {...external}>
                      {p.name}
                    </a>
                  ) : (
                    p.name
                  )}
                </h4>
                <p className="muted">{p.kind}</p>
              </div>
              <p>{p.text}</p>
              <p className="muted">
                {p.stack}
                {p.note && <span>{p.note}</span>}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Card({ project: p, wide, flip }) {
  const live = p.links.find(l => /live/i.test(l.label))
  return (
    <article className={`card c-${p.id}${wide ? ' card--wide' : ''}${flip ? ' card--flip' : ''}`}>
      <div className="mat">
        <Shot shot={p.shot} sizes={wide ? '(min-width: 900px) 62vw, 92vw' : '(min-width: 900px) 46vw, 92vw'} />
      </div>
      <div className="card__text">
        <h3>
          <a href={`/work/${p.id}/`}>{p.name}</a>
        </h3>
        <p className="muted">
          {p.kind}, {p.year}
        </p>
        <p>{p.card}</p>
        <p className="card__links">
          <span className="card__more" aria-hidden="true">
            Read more
          </span>
          {live && (
            <a href={live.href} {...external}>
              {live.label}
            </a>
          )}
          <a
            href={p.links.find(l => /source/i.test(l.label)).href}
            {...external}
            aria-label={`${p.name} source on GitHub`}
          >
            Source
          </a>
        </p>
      </div>
    </article>
  )
}

/* Experience --------------------------------------------------------- */

function Experience() {
  return (
    <section id="experience" className="section section--tint" aria-labelledby="xp-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="xp-title">Experience</h2>
          <p>
            {EMPLOYER.program} at {EMPLOYER.name}, {EMPLOYER.blurb}
          </p>
        </header>
        <ol className="jobs">
          {EXPERIENCE.map(job => (
            <li key={job.role}>
              <div>
                <h3>{job.role}</h3>
                <p className="muted">{job.period}</p>
              </div>
              <div>
                <ul className="points">
                  {job.points.map(p => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {job.imaging && <Imaging />}
              </div>
            </li>
          ))}
          <li>
            <div>
              <h3>{LEADERSHIP.role}</h3>
              <p className="muted">
                {LEADERSHIP.org}, {LEADERSHIP.period}
              </p>
            </div>
            <ul className="points">
              {LEADERSHIP.points.map(p => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </li>
          {EDUCATION.map(e => (
            <li key={e.degree}>
              <div>
                <h3>{e.degree}</h3>
                <p className="muted">{e.period}</p>
              </div>
              <p>
                {e.school}. {e.note}.
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Imaging() {
  const row = (r, cls) => (
    <div className={`pcs ${cls}`}>
      <div className="pcs__row" aria-hidden="true">
        {Array.from({ length: r.count }, (_, i) => (
          <svg viewBox="0 0 26 24" key={i}>
            <rect x="1" y="1" width="24" height="16" rx="1.5" />
            <path d="M10 17h6l1 5H9z" />
          </svg>
        ))}
      </div>
      <p>{r.label}</p>
    </div>
  )
  return (
    <figure className="imaging">
      <figcaption>{IMAGING.title}</figcaption>
      {row(IMAGING.before, 'pcs--before')}
      {row(IMAGING.after, 'pcs--after')}
    </figure>
  )
}

/* Results ------------------------------------------------------------ */

function Results() {
  return (
    <section id="results" className="section" aria-labelledby="results-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="results-title">{RESULTS.title}</h2>
          <p>{RESULTS.lede}</p>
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

        <div className="ncl">
          <h3 id="ncl-title">National Cyber League, season by season</h3>
          <table aria-labelledby="ncl-title">
            <thead>
              <tr>
                <th scope="col">Season</th>
                <th scope="col">Team</th>
                <th scope="col">Individual</th>
              </tr>
            </thead>
            <tbody>
              {NCL_SEASONS.map(s => (
                <tr key={s.season}>
                  <th scope="row">{s.season}</th>
                  <Tier result={s.team} />
                  <Tier result={s.individual} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lists">
          <div>
            <h3>Certifications</h3>
            <ul className="rows">
              {CERTS.map(c => (
                <Row key={c.name} name={c.name} detail={c.detail} verify={c.verify} />
              ))}
            </ul>
          </div>
          <div>
            <h3>Other competitions</h3>
            <ul className="rows">
              {COMPETITIONS.map(c => (
                <Row key={c.name} name={c.name} detail={c.result} verify={c.verify} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

function Tier({ result }) {
  const level = TIERS.indexOf(result.tier) + 1
  return (
    <td>
      <a className="tier" href={result.verify} {...external}>
        <span className="tier__bar" aria-hidden="true">
          {TIERS.map((t, i) => (
            <span key={t} className={i < level ? 'on' : undefined} />
          ))}
        </span>
        <span className="tier__name">{result.label}</span>
        {result.pct && <span className="tier__pct">{result.pct}</span>}
      </a>
    </td>
  )
}

function Row({ name, detail, verify }) {
  return (
    <li>
      <span>
        {name}
        {detail && <span className="muted">{detail}</span>}
      </span>
      {verify && (
        <a href={verify} {...external} aria-label={`Verify ${name}`}>
          Verify
        </a>
      )}
    </li>
  )
}

function Toolbox() {
  return (
    <section className="section section--tint" aria-labelledby="tools-title">
      <div className="wrap">
        <header className="section__head">
          <h2 id="tools-title">Tools I use</h2>
        </header>
        <div className="tools">
          {TOOLBOX.map(col => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              {col.groups.map(g => (
                <p key={g}>{g}</p>
              ))}
            </div>
          ))}
        </div>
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
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <div className="wrap contact__in">
        <h2 id="contact-title">{CONTACT.title}</h2>
        <div>
          <p>{CONTACT.lede}</p>
          <p className="contact__mail">
            <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
            <button type="button" className="button button--plain" data-copy={PROFILE.email} hidden>
              Copy
            </button>
          </p>
          <p className="contact__links">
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

import { PROJECTS } from '../content/projects.js'
import { CERTS, COMPETITIONS, NCL_SEASONS, RESULTS, TIERS } from '../content/site.js'
import { Clip, Code, Photo, Shot, external } from './Layout.jsx'
import { RouteMap } from './RouteMap.jsx'

export function ProjectPage({ project: p }) {
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length]
  return (
    <article className="project">
      <header className="wrap project__head">
        <p className="back">
          <a href="/#work">All projects</a>
        </p>
        <h1>{p.name}</h1>
        <p className="project__summary">{p.summary}</p>
        <p className="actions">
          {p.links.map((l, i) => (
            <a className={`button${i ? ' button--plain' : ''}`} href={l.href} key={l.href} {...external}>
              {l.label}
            </a>
          ))}
        </p>
      </header>

      <figure className="wrap project__hero">
        {p.map ? <RouteMap {...p.map} /> : <Shot shot={p.shot} sizes="(min-width: 1340px) 1240px, 94vw" eager />}
        <figcaption>{(p.map ?? p.shot).caption}</figcaption>
      </figure>

      <div className="wrap project__body">
        <aside aria-label="Project facts">
          <dl>
            <dt>What</dt>
            <dd>{p.kind}</dd>
            <dt>When</dt>
            <dd>{p.year}</dd>
            <dt>Built with</dt>
            <dd>{p.stack.join(', ')}</dd>
            <dt>Credit</dt>
            <dd>{p.credit}</dd>
          </dl>
        </aside>
        <div className="prose">
          <p className="prose__lead">{p.intro}</p>
          {p.sections.map((s, i) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              {s.body.map(t => (
                <p key={t}>{t}</p>
              ))}
              {s.terminal && (
                <pre className="terminal" tabIndex={0} aria-label={`${p.name} terminal output`}>
                  {s.terminal}
                </pre>
              )}
              {s.code && <Code text={s.code} label={`${p.name} source code: ${s.title}`} />}
              {s.shot && (
                <figure>
                  <Shot shot={s.shot} sizes="(min-width: 900px) 700px, 92vw" />
                  <figcaption>{s.shot.caption}</figcaption>
                </figure>
              )}
              {s.clips && (
                <div className={s.clips.length > 1 ? 'pair' : undefined}>
                  {s.clips.map(c => (
                    <Clip key={c.src} {...c} />
                  ))}
                </div>
              )}
              {s.photo && (
                <figure>
                  <Photo {...s.photo} sizes="(min-width: 900px) 700px, 92vw" />
                  <figcaption>{s.photo.caption}</figcaption>
                </figure>
              )}
              {s.facts && (
                <dl className="facts">
                  {s.facts.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {i === 0 && p.extraShot && (
                <figure>
                  <Shot shot={p.extraShot} sizes="(min-width: 900px) 700px, 92vw" />
                  <figcaption>{p.extraShot.caption}</figcaption>
                </figure>
              )}
            </section>
          ))}
        </div>
      </div>

      <nav className="next" aria-label="Next project">
        <a className="wrap" href={`/work/${next.id}/`}>
          <span className="muted">Next project</span>
          <span className="next__name">{next.name}</span>
          <span>{next.summary}</span>
        </a>
      </nav>
    </article>
  )
}

export function ResultsPage() {
  return (
    <div className="wrap project__head">
      <p className="back">
        <a href="/#results">Home</a>
      </p>
      <h1>{RESULTS.page.title}</h1>
      <p className="project__summary">{RESULTS.page.lede}</p>

      <section className="ncl">
        <h2 id="ncl-title">National Cyber League, season by season</h2>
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
      </section>

      <div className="lists">
        <section>
          <h2>Certifications</h2>
          <ul className="rows">
            {CERTS.map(c => (
              <Row key={c.name} name={c.name} detail={c.detail} verify={c.verify} />
            ))}
          </ul>
        </section>
        <section>
          <h2>Other competitions</h2>
          <ul className="rows">
            {COMPETITIONS.map(c => (
              <Row key={c.name} name={c.name} detail={c.result} verify={c.verify} />
            ))}
          </ul>
        </section>
      </div>
    </div>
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

export function LogsPage({ logs }) {
  return (
    <div className="wrap project__head">
      <h1>Logs</h1>
      <ol className="logs">
        {logs.map(l => (
          <li key={l.slug} id={l.slug}>
            <div>
              <time dateTime={l.date}>{l.date}</time>
              <p className="muted">{l.tags.join(', ')}</p>
            </div>
            <div className="prose">
              <h2>{l.title}</h2>
              {l.paragraphs.map(t => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="wrap missing">
      <h1>Page not found</h1>
      <p className="project__summary">This page does not exist, or it has moved.</p>
      <p className="actions">
        <a className="button" href="/">
          Go home
        </a>
        <a className="button button--plain" href="/#work">
          See the projects
        </a>
      </p>
    </div>
  )
}

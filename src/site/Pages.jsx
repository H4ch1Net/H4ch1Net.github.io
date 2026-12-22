import { PROJECTS } from '../content/projects.js'
import { Shot, external } from './Layout.jsx'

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
        <Shot shot={p.shot} sizes="(min-width: 1340px) 1240px, 94vw" eager />
        <figcaption>{p.shot.caption}</figcaption>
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

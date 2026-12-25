import { PROJECTS } from '../content/projects.js'
import { CERTS, COMPETITIONS, RESULTS } from '../content/site.js'
import { Honors, Seasons } from './Home.jsx'
import { Assisted, Clip, Code, Shot, external } from './Layout.jsx'
import { RouteViewer } from './RouteViewer.jsx'

export function ProjectPage({ project: p }) {
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length]
  const opener = p.loop ?? p.clips?.find(c => c.src === p.opener)
  return (
    <article className="project">
      <header className="wrap project__head">
        <p className="back">
          <a href="/#work">All projects</a>
        </p>
        <h1>{p.name}</h1>
        <p className="project__kind">
          {p.kind} {p.group !== 'lead' && <Assisted />}
        </p>
        <p className="project__summary">{p.summary}</p>
        <p className="actions">
          {p.links.map((l, i) => (
            <a className={`button${i ? ' button--plain' : ''}`} href={l.href} key={l.href} {...external}>
              {l.label}
            </a>
          ))}
        </p>
      </header>

      <div className="wrap project__open">
        {opener ? (
          <Clip {...opener} morph={p.id} eager />
        ) : (
          <figure>
            <div data-morph={p.id}>
              <Shot shot={p.shot} sizes="(min-width: 1340px) 820px, 94vw" eager />
            </div>
            <figcaption>{p.shot.caption}</figcaption>
          </figure>
        )}
        <div>
          <p className="project__lead">{p.intro}</p>
          <dl className="project__facts">
            <dt>When</dt>
            <dd>{p.year}</dd>
            <dt>Built with</dt>
            <dd>{p.stack.join(', ')}</dd>
            <dt>Credit</dt>
            <dd>{p.credit}</dd>
          </dl>
        </div>
      </div>

      <div className="wrap project__body">
        {p.sections.map((s, i) => (
          <Part key={s.title} {...s} name={p.name} shots={s.shots ?? (i === 0 ? extras(p, opener) : undefined)} />
        ))}
      </div>

      <nav className="next" aria-label="Next project">
        <a className="wrap" href={`/work/${next.id}/`}>
          <span className="muted">Next project</span>
          <span className="next__name">{next.name}</span>
          <span className="next__text">{next.summary}</span>
          <span className="next__picture" data-morph={next.id}>
            <Shot shot={next.thumb} height={960} sizes="(min-width: 800px) 46vw, 92vw" />
          </span>
        </a>
      </nav>
    </article>
  )
}

/** The captures that do not open the page go under its first section. */
function extras(p, opener) {
  const shots = [opener && p.shot, p.extraShot].filter(Boolean)
  return shots.length ? shots : undefined
}

function Part({ title, body, terminal, code, facts, clips = [], shots = [], note, viewer, name }) {
  const source = code && <Code text={code} label={`${name} source code: ${title}`} />
  const beside = source && clips.length === 1
  const media = [
    ...shots.map(shot => (
      <figure key={shot.src}>
        <Shot
          shot={shot}
          sizes={shots.length > 1 ? '(min-width: 800px) 56vw, 92vw' : '(min-width: 1340px) 1240px, 94vw'}
        />
        <figcaption>{shot.caption}</figcaption>
      </figure>
    )),
    ...clips.map(c => <Clip key={c.src} {...c} />),
  ]
  return (
    <section className="part">
      <h2>{title}</h2>
      <div className="prose">
        {body.map(t => (
          <p key={t}>{t}</p>
        ))}
        {terminal && (
          <pre className="terminal" tabIndex={0} aria-label={`${name} terminal output`}>
            {terminal}
          </pre>
        )}
        {!beside && source}
        {facts && (
          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {viewer && <RouteViewer />}
      {media.length > 0 && (
        <div className={`part__media part__media--${beside ? 'code' : media.length}`}>
          {media}
          {beside && source}
        </div>
      )}
      {note && <p className="part__note">{note}</p>}
    </section>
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
      <Honors heading="h2" />
      <Seasons heading="h2" season="h3" />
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

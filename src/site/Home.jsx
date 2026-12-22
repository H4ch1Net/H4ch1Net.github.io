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
import { Photo, Shot, external } from './Layout.jsx'

export function Home({ logs }) {
  return (
    <>
      <Hero />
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

function Hero() {
  return (
    <section className="hero" aria-labelledby="title" data-lights>
      <Photo name="hero" widths={[1200, 1800, 2400]} phone={[780, 1170]} width="2400" height="1350" eager />
      <div className="wrap hero__text">
        <h1 id="title">{HERO.title}</h1>
        <p className="hero__lede">{HERO.lede}</p>
        <p className="hero__lede">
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
        <div className="cards">
          {PROJECTS.map((p, i) => (
            <Card key={p.id} project={p} wide={i === 0} />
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

function Card({ project: p, wide }) {
  const live = p.links.find(l => /live/i.test(l.label))
  const source = p.links.find(l => /source/i.test(l.label))
  return (
    <article className={`card${wide ? ' card--wide' : ''}`}>
      <Shot
        shot={p.thumb}
        height={wide ? 667 : 960}
        sizes={wide ? '(min-width: 1340px) 1240px, 94vw' : '(min-width: 1340px) 604px, (min-width: 760px) 46vw, 94vw'}
      />
      <div className="card__text">
        <div>
          <h3>
            <a href={`/work/${p.id}/`}>{p.name}</a>
          </h3>
          <p className="muted">
            {p.kind}, {p.year}
          </p>
        </div>
        <div>
          <p>{p.summary}</p>
          <p className="links">
            {live && (
              <a href={live.href} {...external} aria-label={`Open ${p.name}, live app`}>
                Live app
              </a>
            )}
            <a href={source.href} {...external} aria-label={`${p.name} source on GitHub`}>
              Source
            </a>
          </p>
        </div>
      </div>
    </article>
  )
}

/* Experience --------------------------------------------------------- */

function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="xp-title">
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
  const most = IMAGING.after.count
  return (
    <figure className="imaging">
      <figcaption>{IMAGING.title}</figcaption>
      {[IMAGING.before, IMAGING.after].map(r => (
        <div className="imaging__row" key={r.label}>
          <svg viewBox={`0 0 ${most} 1`} preserveAspectRatio="none" aria-hidden="true">
            <rect width={r.count} height="1" />
          </svg>
          <p>{r.label}</p>
        </div>
      ))}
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
    <section className="section" aria-labelledby="tools-title">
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
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <Photo name="close" widths={[1200, 1800, 2400]} width="2400" height="1100" />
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

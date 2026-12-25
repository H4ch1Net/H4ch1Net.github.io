import { MORE_PROJECTS, PROJECTS } from '../content/projects.js'
import route from '../content/route.json'
import {
  BACKGROUND,
  CERTS,
  CONTACT,
  HERO,
  HONORS,
  NCL_SEASONS,
  PROFILE,
  RESULTS,
  RESUME,
  SETUP_TOOL,
  STORY,
  WORK,
  tierMedal,
} from '../content/site.js'
import { Assisted, Clip, Photo, Shot, external } from './Layout.jsx'
import { Medal } from './Medal.jsx'
import { FieldLabels } from './RouteViewer.jsx'

const inGroup = name => PROJECTS.filter(p => p.group === name)
const liveLink = p => p.links.find(l => /live/i.test(l.label))
const sourceLink = p => p.links.find(l => /source/i.test(l.label))

export function Home({ logs }) {
  return (
    <>
      <Hero />
      <Work />
      <Results />
      <Experience />
      <More />
      {logs.length > 0 && <LogsTeaser logs={logs} />}
      <Contact />
    </>
  )
}

/* Hero --------------------------------------------------------------- */

// Without JavaScript, or if the visitor asked for less motion, this is a photo
// with words on it. Otherwise client/scene/hero.js brings it to life.
function Hero() {
  return (
    <section className="stage" aria-labelledby="title" data-step="0">
      <div className="stage__pin">
        <Photo name="hero" widths={[1200, 1800, 2400]} phone={[780, 1170]} width="2400" height="1350" eager />
        <canvas aria-hidden="true" />
        <div className="stage__shade" />
        <div className="wrap stage__first">
          <div className="stage__words">
            <h1 id="title">
              {HERO.title.map(line => (
                <span key={line}>{line} </span>
              ))}
            </h1>
            <p className="stage__lede">{HERO.lede}</p>
            <p className="stage__stack">{HERO.stack.join(', ')}</p>
            <p className="actions">
              <a className="button" href={`mailto:${PROFILE.email}`}>
                Email me
              </a>
              <a className="button button--plain" href={RESUME}>
                Résumé
              </a>
              <a className="button button--bare" href={PROFILE.github} {...external}>
                GitHub
              </a>
            </p>
          </div>
          <ul className="proof" aria-label="Top results">
            {HONORS.map(h => (
              <li key={h.title}>
                <a href="#results">
                  <Medal {...h.medal} size={96} />
                  <span>
                    <strong>{h.short[0]}</strong> <span className="proof__where">{h.short[1]}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <FieldLabels />
        <div className="wrap stage__story">
          <div className="stage__steps" aria-hidden="true">
            {STORY.steps.map(([title, text]) => (
              <div key={title}>
                <p>{title}</p>
                <p>{text}</p>
              </div>
            ))}
          </div>
          <div className="moves" aria-hidden="true">
            <p>{STORY.list}</p>
            <ol>
              {route.map(([kind, value], i) => (
                <li key={i}>
                  {kind} {value}
                </li>
              ))}
            </ol>
          </div>
          <div className="drive" role="group" aria-label={STORY.drive.label} inert>
            {STORY.drive.buttons.map(([kind, name]) => (
              <button className="button button--plain" type="button" data-kind={kind} key={kind}>
                {name}
              </button>
            ))}
            <p role="status">{STORY.drive.note}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Work --------------------------------------------------------------- */

function Work() {
  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="wrap">
        <h2 id="work-title">{WORK.title}</h2>
        {inGroup('lead').map(p => (
          <Rover key={p.id} project={p} />
        ))}
        <SetupTool />
        {inGroup('ai').map(p => (
          <Screen key={p.id} project={p} />
        ))}
      </div>
    </section>
  )
}

function ProjectLinks({ project: p }) {
  const live = liveLink(p)
  return (
    <p className="links">
      <a href={`/work/${p.id}/`} aria-label={`How it works: ${p.name}`}>
        How it works
      </a>
      {live && (
        <a href={live.href} {...external} aria-label={`Open ${p.name}, live app`}>
          Live app
        </a>
      )}
      <a href={sourceLink(p).href} {...external} aria-label={`${p.name} source on GitHub`}>
        Source
      </a>
    </p>
  )
}

// Two clips of the real rover, each next to what it shows.
function Rover({ project: p }) {
  const [[edge, edgeText], [turn, turnText]] = p.home
  return (
    <article className="real">
      <Clip {...p.clips[0]} morph={p.id} />
      <div className="real__text">
        <h3>
          <a href={`/work/${p.id}/`}>{p.name}</a>
        </h3>
        <p className="muted">
          {p.kind}, {p.year}
        </p>
        <h4>{edge}</h4>
        <p>{edgeText}</p>
      </div>
      <Clip {...p.clips[1]} />
      <div className="real__text">
        <h4>{turn}</h4>
        <p>{turnText}</p>
        <ProjectLinks project={p} />
      </div>
    </article>
  )
}

// One project per screen, with a recording of it in use.
function Screen({ project: p }) {
  const [text, number, unit] = p.part
  return (
    <article className="screen" id={p.id}>
      <Clip {...p.loop} morph={p.id} />
      <div className="screen__text">
        <h3>
          <a href={`/work/${p.id}/`}>{p.name}</a>
        </h3>
        <p className="screen__kind">
          {p.kind} <Assisted />
        </p>
        <p>{text}</p>
        <p className="screen__number">
          <strong>{number}</strong> {unit}
        </p>
        <p className="muted">{p.stack.join(', ')}</p>
        <ProjectLinks project={p} />
      </div>
    </article>
  )
}

// The chart runs through one working day when it comes into view.
function SetupTool() {
  const { name, kind, text, note, chart } = SETUP_TOOL
  return (
    <article className="day">
      <div className="day__text">
        <h3>{name}</h3>
        <p className="muted">{kind}</p>
        {text.map(t => (
          <p key={t}>{t}</p>
        ))}
        <p className="muted">{note}</p>
      </div>
      <figure className="day__chart" data-reveal>
        <figcaption>{chart.title}</figcaption>
        {['before', 'after'].map(key => (
          <div className={`day__row day__row--${key}`} key={key}>
            <p>
              <span>{chart[key].label}</span> <strong>{chart[key].result}</strong>
            </p>
            <div className="day__desks" aria-hidden="true">
              {Array.from({ length: chart.of }, (_, i) => (
                <span key={i} className={i < chart[key].count ? 'on' : undefined} />
              ))}
            </div>
          </div>
        ))}
        <div className="day__clock" aria-hidden="true">
          <span />
          <ol>
            {[0, 2, 4, 6, 8].map(h => (
              <li key={h}>{h} h</li>
            ))}
          </ol>
        </div>
      </figure>
    </article>
  )
}

/* Results ------------------------------------------------------------ */

function Results() {
  const cert = CERTS[0]
  return (
    <section id="results" className="section results" aria-labelledby="results-title">
      <div className="wrap">
        <h2 id="results-title">{RESULTS.title}</h2>
        <Honors />
        <Seasons />
        <p className="results__more">
          <span>
            {cert.name}, {cert.detail.replace('Certified', 'certified')}.
          </span>
          <a href="/results/">{RESULTS.more}</a>
        </p>
      </div>
    </section>
  )
}

export function Honors({ heading: H = 'h3' }) {
  return (
    <ul className="honors">
      {HONORS.map((h, i) => (
        <li key={h.id}>
          <Medal {...h.medal} size={480} wait={i * 160} />
          <H className="honors__name">{h.title}</H>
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
  )
}

/** Every National Cyber League season, as badges. Each one opens its record. */
export function Seasons({ heading: H = 'h3', season: S = 'h4' }) {
  return (
    <section className="league" aria-labelledby="league-title">
      <H id="league-title" className="league__name">
        {RESULTS.league}
      </H>
      <p className="muted">{RESULTS.leagueNote}</p>
      <ol>
        {NCL_SEASONS.map((s, i) => (
          <li key={s.season}>
            <S className="league__season">{s.season}</S>
            {[
              ['Team', s.team],
              ['Individual', s.individual],
            ].map(([who, { label, pct, verify, tier }]) => (
              <a href={verify} {...external} key={who}>
                <Medal {...tierMedal({ tier, label })} size={160} wait={i * 90} />
                <span>
                  <strong>{label}</strong> {who}
                  {pct && `, ${pct}`}
                </span>
              </a>
            ))}
          </li>
        ))}
      </ol>
    </section>
  )
}

/* Experience --------------------------------------------------------- */

function Experience() {
  return (
    <section id="background" className="section" aria-labelledby="background-title">
      <div className="wrap">
        <h2 id="background-title">{BACKGROUND.title}</h2>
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

// Pointing at a row shows its picture beside the list.
function More() {
  return (
    <section className="section" aria-labelledby="more-title">
      <div className="wrap more">
        <h2 id="more-title">{WORK.more}</h2>
        <ul>
          {inGroup('more').map(p => (
            <li key={p.id}>
              <a href={`/work/${p.id}/`}>{p.name}</a>
              <span>
                {p.kind} <Assisted />
              </span>
              <Shot shot={p.thumb} height={960} sizes="(min-width: 1000px) 460px, 1px" />
            </li>
          ))}
          {MORE_PROJECTS.map(p => (
            <li key={p.name}>
              <a href={p.href} {...external}>
                {p.name}
              </a>
              <span>
                {p.kind} <Assisted>{p.note}</Assisted>
              </span>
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
        <h2 id="logs-title">Logs</h2>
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
      <Photo name="home" widths={[1200, 1800, 2400]} width="2400" height="1200" />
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
            <a href={RESUME}>Résumé (PDF)</a>
          </p>
        </div>
      </div>
    </section>
  )
}

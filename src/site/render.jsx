// Turns a route into a complete HTML page. Used by the dev server and by the
// build; nothing in here runs in the browser.
import { renderToStaticMarkup } from 'react-dom/server'
import { PROJECTS } from '../content/projects.js'
import { META, PROFILE, RESULTS, SITE } from '../content/site.js'
import { loadLogs } from '../lib/logs.js'
import { Document } from './Layout.jsx'
import { Home } from './Home.jsx'
import { LogsPage, NotFound, ProjectPage, ResultsPage } from './Pages.jsx'

export { SITE }

const files = import.meta.glob('/src/content/logs/*.md', { eager: true, query: '?raw', import: 'default' })

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: PROFILE.name,
  alternateName: PROFILE.handle,
  url: `${SITE}/`,
  email: `mailto:${PROFILE.email}`,
  sameAs: [PROFILE.github, PROFILE.linkedin],
  knowsAbout: ['Software engineering', 'Python', 'JavaScript', 'Network security'],
}

export function routes() {
  const logs = loadLogs(files)
  const pages = [
    {
      path: '/',
      title: META.title,
      description: META.description,
      jsonLd: person,
      body: <Home logs={logs} />,
    },
    ...PROJECTS.map(p => ({
      path: `/work/${p.id}/`,
      title: `${p.name}: ${p.kind} · H4ch1.Net`,
      description: p.summary,
      type: 'article',
      card: p.id,
      body: <ProjectPage project={p} />,
    })),
    {
      path: '/results/',
      title: `${RESULTS.page.title} · H4ch1.Net`,
      description: RESULTS.page.lede,
      body: <ResultsPage />,
    },
    {
      path: '/404.html',
      title: 'Page not found · H4ch1.Net',
      description: 'This page does not exist.',
      noindex: true,
      body: <NotFound />,
    },
  ]
  if (logs.length)
    pages.push({
      path: '/logs/',
      title: 'Logs · H4ch1.Net',
      description: 'Short, dated notes.',
      body: <LogsPage logs={logs} />,
    })
  return pages.map(p => ({ ...p, hasLogs: logs.length > 0 }))
}

export function render(page, { assets, build }) {
  return `<!doctype html>${renderToStaticMarkup(
    <Document page={page} assets={assets} build={build}>
      {page.body}
    </Document>
  )}\n`
}

// Vite plugin that renders every page to plain HTML. In dev it renders on each
// request; in a build it writes the files into dist/ after the client bundle.
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createServer } from 'vite'

const RENDER = '/src/site/render.jsx'
const ENTRY = 'src/client/main.js'
const STYLES = ['base', 'rack', 'pages'].map(n => `/src/styles/${n}.css`)

// Short commit hash and date for the footer.
function buildInfo(now) {
  let sha = process.env.GITHUB_SHA?.slice(0, 7)
  try {
    sha ??= execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    // Not a git checkout.
  }
  return { sha: sha ?? 'local', date: now.toISOString().slice(0, 10) }
}

// GitHub Pages cannot send headers, so the policy goes in a meta tag. The only
// inline script allowed to run is the one that sets the theme.
function policy(inline) {
  const hash = createHash('sha256').update(inline).digest('base64')
  return [
    "default-src 'none'",
    `script-src 'self' 'sha256-${hash}'`,
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
  ].join('; ')
}

const context = () => {
  const now = new Date()
  return { now, build: buildInfo(now) }
}

export function staticPages() {
  let config

  return {
    name: 'static-pages',
    configResolved(resolved) {
      config = resolved
    },

    configureServer(server) {
      return () =>
        server.middlewares.use(async (req, res, next) => {
          const path = new URL(req.originalUrl, 'http://localhost').pathname
          if (!path.endsWith('/') && path !== '/404.html') return next()
          try {
            const { routes, render } = await server.ssrLoadModule(RENDER)
            const ctx = context()
            const pages = routes(ctx)
            const page = pages.find(p => p.path === path) ?? pages.find(p => p.path === '/404.html')
            const html = render(page, { assets: { js: `/${ENTRY}`, css: STYLES }, build: ctx.build })
            res.statusCode = page.path === '/404.html' ? 404 : 200
            res.setHeader('Content-Type', 'text/html')
            res.end(await server.transformIndexHtml(path, html))
          } catch (error) {
            server.ssrFixStacktrace(error)
            next(error)
          }
        })
    },

    async writeBundle() {
      const out = config.build.outDir
      const manifestPath = join(out, 'assets.json')
      const entry = JSON.parse(await readFile(manifestPath, 'utf8'))[ENTRY]
      await rm(manifestPath)

      // A throwaway server gives us Vite's module loading for the JSX.
      const server = await createServer({
        configFile: false,
        root: config.root,
        oxc: config.oxc,
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, ws: false, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true },
      })
      try {
        const { SITE, THEME_SCRIPT, render, routes } = await server.ssrLoadModule(RENDER)
        const ctx = context()
        const assets = {
          js: `/${entry.file}`,
          css: entry.css.map(f => `/${f}`),
          csp: policy(THEME_SCRIPT),
        }
        const pages = routes(ctx)
        for (const page of pages) {
          const file = join(out, page.path.endsWith('/') ? `${page.path}index.html` : page.path)
          await mkdir(dirname(file), { recursive: true })
          await writeFile(file, render(page, { assets, build: ctx.build }))
        }
        const urls = pages.filter(p => !p.noindex).map(p => `  <url><loc>${SITE}${p.path}</loc></url>`)
        await writeFile(
          join(out, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
        )
        await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
        config.logger.info(`rendered ${pages.length} pages`)
      } finally {
        await server.close()
      }
    },
  }
}

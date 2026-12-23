// Draws the link-preview cards (public/cards/) and the raster icons. Run it
// after adding a project or changing a title:
//
//   npm install --no-save playwright    (once)
//   node scripts/make-images.js
//
// Playwright is only needed here, so it is not a dependency of the site.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const server = await createServer({ logLevel: 'error', server: { port: 5190 } })
await server.listen()
const { PROJECTS } = await server.ssrLoadModule('/src/content/projects.js')
const { HERO } = await server.ssrLoadModule('/src/content/site.js')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'dark' })
await page.goto('http://localhost:5190/404.html')

const styles = `
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #0a0a0a }
  h1 { position: absolute; left: 64px; bottom: 60px; width: 640px; font-size: 76px }
  .back { position: absolute; inset: 0; width: 1200px; height: 675px; max-width: none }
  .shade { position: absolute; inset: 0; background: radial-gradient(90% 100% at 10% 100%, rgb(10 10 10 / .85), transparent 75%) }
  .work h1 { left: 64px; top: 52px; bottom: auto; width: auto; font-size: 68px; white-space: nowrap }
  .work p { position: absolute; left: 64px; right: 64px; top: 138px; font-size: 27px }
  .work .site { left: auto; color: var(--ink) }
  .work .shot { position: absolute; left: 64px; top: 212px; width: 1072px; max-width: none }`

async function draw(body, file) {
  await page.setContent(
    `<link rel="stylesheet" href="/src/styles/base.css"><style>${styles}</style><body>${body}</body>`,
    { waitUntil: 'networkidle' }
  )
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 })
}

await mkdir('public/cards', { recursive: true })
await draw(
  `<img class="back" src="/render/hero-1200.webp"><div class="shade"></div><h1>${HERO.title[0]}<br>${HERO.title.slice(1).join(' ')}</h1>`,
  'public/cards/home.jpg'
)
for (const p of PROJECTS) {
  await draw(
    `<div class="work"><h1>${p.name}</h1><p>${p.kind}</p><p class="site">h4ch1.net</p><img class="shot" src="/work/${p.thumb.src}-1600.webp"></div>`,
    `public/cards/${p.id}.jpg`
  )
}

// Icons: a square PNG for iOS, and the same art in an .ico wrapper.
async function icon(size, square) {
  const svg = (await readFile('public/favicon.svg', 'utf8')).replace(' rx="7"', square ? '' : ' rx="7"')
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${svg}`)
  return page.screenshot({ omitBackground: true })
}
await writeFile('public/apple-touch-icon.png', await icon(180, true))
const png = await icon(32, false)
const head = Buffer.alloc(22)
head.writeUInt16LE(1, 2) // type: icon
head.writeUInt16LE(1, 4) // one image
head.writeUInt8(32, 6)
head.writeUInt8(32, 7)
head.writeUInt16LE(1, 10)
head.writeUInt16LE(32, 12)
head.writeUInt32LE(png.length, 14)
head.writeUInt32LE(22, 18)
await writeFile('public/favicon.ico', Buffer.concat([head, png]))

await browser.close()
await server.close()

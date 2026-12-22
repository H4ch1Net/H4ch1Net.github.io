// Draws the link-preview cards (public/cards/) and the raster icons. Run it
// after adding a project or changing a title:
//
//   npx -y -p playwright node scripts/make-images.js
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
const { rackSvg } = await server.ssrLoadModule('/src/rack/markup.js')
const { rackData } = await server.ssrLoadModule('/src/site/rackData.js')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'dark' })
await page.goto('http://localhost:5190/404.html')

const styles = `
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden }
  .home { height: 630px; background: #08090a; padding: 34px 30px 0 }
  .home h1 { font-size: 64px; margin: 0 22px 26px; white-space: nowrap }
  .home .rack-svg { height: 432px; width: 1140px }
  .work { height: 630px; background: var(--c); color: #111; padding: 40px 60px 0 }
  .work h1 { font-size: 76px; line-height: 1 }
  .work p { font: 400 30px/1.3 var(--sans); margin: 8px 0 28px; display: flex; justify-content: space-between }
  .work.on-dark { color: #fff }
  .work .shot { width: 1080px; border-radius: 8px 8px 0 0 }`

async function draw(body, file) {
  await page.setContent(
    `<link rel="stylesheet" href="/src/styles/base.css"><link rel="stylesheet" href="/src/styles/rack.css"><style>${styles}</style>${body}`,
    { waitUntil: 'networkidle' }
  )
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 })
}

await mkdir('public/cards', { recursive: true })
const { cables, spare } = rackData({ now: new Date(), build: { sha: '', date: '' } })
await draw(`<div class="home"><h1>${HERO.title}</h1>${rackSvg(1140, cables, spare)}</div>`, 'public/cards/home.jpg')

const lightText = new Set(['sentryd', 'switch-vis', 'ks-light'])
for (const p of PROJECTS) {
  await draw(
    `<div class="work c-${p.id} ${lightText.has(p.id) ? 'on-dark' : ''}"><h1>${p.name}</h1><p><span>${p.kind}</span><span>h4ch1.net</span></p><img class="shot" src="/work/${p.shot.src}-1600.webp"></div>`,
    `public/cards/${p.id}.jpg`
  )
}

// Icons: a square PNG for iOS, and the same art in an .ico wrapper.
async function icon(size, square) {
  const svg = (await readFile('public/favicon.svg', 'utf8')).replace(' rx="5"', square ? '' : ' rx="5"')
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

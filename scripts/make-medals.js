// Save a still of every badge, for visitors without WebGL or who want less motion.
//
//   npm install --no-save playwright    (once)
//   node scripts/make-medals.js
//
// Draws them with src/client/medals.js, the same code the site runs. Writes
// public/medals/. Run it after adding a badge or changing how they look.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')

const OUT = new URL('../public/medals/', import.meta.url).pathname
const server = await createServer({ server: { port: 4199 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } })
// The badges are not drawn without a graphics chip, unless told that there is one.
await page.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    return get.call(this, kind, options && { ...options, failIfMajorPerformanceCaveat: false })
  }
})
const found = new Map()

for (const path of ['/', '/results/']) {
  await page.goto(`http://localhost:4199${path}`)
  const medals = await page.locator('.medal').evaluateAll(all =>
    all.map(el => {
      const img = el.querySelector('img')
      return { src: img.getAttribute('src'), size: Number(img.getAttribute('width')), data: { ...el.dataset } }
    })
  )
  for (const m of medals) if (!(found.get(m.src)?.size >= m.size)) found.set(m.src, m)
}

await rm(OUT, { recursive: true, force: true })
await mkdir(OUT, { recursive: true })
await page.emulateMedia({ reducedMotion: 'reduce' }) // keep the page itself still
await page.goto('http://localhost:4199/404.html')
for (const { src, size, data } of found.values()) {
  const image = await page.evaluate(
    async ([size, data]) => {
      const el = document.createElement('div')
      Object.assign(el.dataset, data)
      Object.assign(el.style, {
        position: 'fixed',
        top: '620px', // below the light, which stands where the visitor's pointer would
        left: '620px',
        width: `${size}px`,
        height: `${size}px`,
      })
      document.body.append(el)
      const { startMedals } = await import('/src/client/medals.js')
      await startMedals([el])
      while (!el.querySelector('canvas')) await new Promise(requestAnimationFrame)
      await new Promise(done => setTimeout(done, 1900)) // the light has run across
      const image = el.querySelector('canvas').toDataURL('image/webp', 0.88)
      el.remove()
      return image
    },
    [Math.max(size, 160), data]
  )
  await writeFile(OUT + src.split('/').pop(), Buffer.from(image.split(',')[1], 'base64'))
  console.log(src, size)
}
await browser.close()
await server.close()

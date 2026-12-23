// Opens the built site in a real browser and checks what the other checks cannot
// see: no errors, the live scene and the badges are drawn, and visitors who ask
// for less motion are not sent any of it. Build first, then:
//
//   npm install --no-save playwright    (once)
//   node scripts/smoke.js
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')
const server = await preview({ preview: { port: 4197 }, logLevel: 'error' })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

/** The scene is not drawn without a graphics chip. There is none here, so say that there is, or not. */
function graphics(chip) {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    if (options?.failIfMajorPerformanceCaveat && !chip) return null
    return get.call(this, kind, options && { ...options, failIfMajorPerformanceCaveat: false })
  }
}

/** Open a page and report the problems it had and the files it asked for. */
async function open(path, { live, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 }, ...options })
  if (options.javaScriptEnabled !== false) await context.addInitScript(graphics, !!live)
  const page = await context.newPage()
  const problems = []
  const files = []
  page.on('pageerror', e => problems.push(e.message))
  page.on(
    'console',
    m => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && problems.push(m.text())
  )
  page.on('request', r => files.push(new URL(r.url()).pathname))
  await page.goto(`http://localhost:4197${path}`)
  return { page, problems, files, close: () => context.close() }
}

/** How many different colors a sample of the canvas has. */
const colors = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate(async canvas => {
      const small = document.createElement('canvas')
      small.width = small.height = 24
      const flat = small.getContext('2d')
      await new Promise(requestAnimationFrame) // copy in the same frame it is drawn,
      await new Promise(requestAnimationFrame) // which is after the page's own drawing
      flat.drawImage(canvas, 0, 0, 24, 24)
      return new Set(new Uint32Array(flat.getImageData(0, 0, 24, 24).data.buffer)).size
    })

const checks = {
  async 'the home page plays its scene and badges'() {
    const { page, problems, close } = await open('/', { live: true })
    await page.waitForSelector('.stage canvas.is-live', { timeout: 20000 })
    assert.ok((await colors(page, '.stage__pin > canvas')) > 50, 'the scene is blank')
    await page.waitForSelector('.proof .medal canvas')
    assert.ok((await colors(page, '.proof .medal canvas')) > 20, 'the badges are blank')
    await page.evaluate(() => scrollTo({ top: innerHeight * 1.4, behavior: 'instant' }))
    await page.waitForSelector('.stage[data-step="3"]')
    assert.deepEqual(problems, [])
    await close()
  },
  async 'the rover can be driven, stops at the tape and goes home'() {
    const { page, problems, close } = await open('/', { live: true })
    await page.waitForSelector('.stage canvas.is-live', { timeout: 20000 })
    await page.evaluate(() => scrollTo({ top: innerHeight * 2, behavior: 'instant' }))
    await page.waitForSelector('.stage[data-step="4"] .drive:not([inert])')
    // With the keyboard: Playwright may scroll the page to click, and that moves the scene.
    const press = name => page.getByRole('button', { name, exact: true }).press('Enter')
    await press('Right')
    for (let i = 0; i < 2; i++) await press('Forward')
    await page.getByText('Blue tape ahead. It stops here.').waitFor()
    await press('Go home')
    await page.waitForFunction(() => !document.querySelector('.moves li'))
    assert.deepEqual(problems, [])
    await close()
  },
  async 'without a graphics chip the picture stays'() {
    const { page, problems, close } = await open('/')
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('.stage canvas.is-live').count(), 0)
    assert.ok(await page.locator('.stage .photo img').isVisible())
    assert.deepEqual(problems, [])
    await close()
  },
  async 'the rover page plays its run'() {
    const { page, problems, close } = await open('/work/rover/', { live: true })
    await page.locator('.run').scrollIntoViewIfNeeded()
    await page.waitForSelector('.run.is-live', { timeout: 20000 })
    assert.ok((await colors(page, '.run canvas')) > 50, 'the run is blank')
    await page.getByRole('slider').fill('1000')
    await page.getByText('Undo 1: drive -3604').waitFor()
    assert.deepEqual(problems, [])
    await close()
  },
  async 'less motion means stills, and none of the scene is loaded'() {
    for (const path of ['/', '/work/rover/', '/results/']) {
      const { page, problems, files, close } = await open(path, { reducedMotion: 'reduce' })
      await page.waitForLoadState('networkidle')
      assert.deepEqual(
        files.filter(f => /rover-.*bin|hero-.*js|viewer|medals.*js|\.mp4/.test(f)),
        [],
        path
      )
      assert.equal(await page.locator('.is-live, .medal canvas').count(), 0)
      assert.deepEqual(problems, [])
      await close()
    }
  },
  async 'every page reads the same without JavaScript'() {
    const { page, close } = await open('/', { javaScriptEnabled: false })
    for (const name of ['Projects', 'Results', 'Experience', 'Get in touch'])
      assert.ok(await page.getByRole('heading', { name, exact: true }).isVisible(), name)
    await close()
  },
}

let failed = 0
await Promise.all(
  Object.entries(checks).map(async ([name, check]) => {
    try {
      await check()
      console.log(`ok    ${name}`)
    } catch (error) {
      failed++
      console.error(`FAIL  ${name}\n${error.message}`)
    }
  })
)
await browser.close()
await server.close()
process.exitCode = failed ? 1 : 0

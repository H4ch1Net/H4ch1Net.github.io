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

/** How many pixels of a small copy of the canvas are the green of the route. */
const greens = (page, selector) =>
  page.locator(selector).evaluate(async canvas => {
    const flat = Object.assign(document.createElement('canvas'), { width: 96, height: 54 }).getContext('2d')
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    flat.drawImage(canvas, 0, 0, 96, 54)
    const { data } = flat.getImageData(0, 0, 96, 54)
    let count = 0
    for (let i = 0; i < data.length; i += 4) if (data[i + 1] > 90 && data[i + 1] > 1.6 * data[i]) count++
    return count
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
    assert.deepEqual(await page.locator('.moves li').allTextContents(), ['turnR', 'drive 110'])
    await press('Go home')
    await page.waitForFunction(() => !document.querySelector('.moves li'))
    // The planned route is back when the visitor scrolls up again.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForSelector('.stage[data-step="0"]')
    await page.waitForTimeout(2000)
    assert.ok((await greens(page, '.stage__pin > canvas')) > 40, 'the route is gone')
    assert.deepEqual(problems, [])
    await close()
  },
  async 'without a graphics chip the picture stays'() {
    const { page, problems, close } = await open('/')
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('.stage canvas.is-live').count(), 0)
    assert.ok(await page.locator('.stage .photo img').isVisible())
    assert.equal(await page.locator('.medal canvas').count(), 0)
    assert.deepEqual(problems, [])
    await close()
  },
  async 'a link to a section lands on it, with or without the scene'() {
    for (const live of [true, false]) {
      const { page, close } = await open('/#results', { live })
      await page.waitForLoadState('networkidle')
      const top = () => page.locator('#results').evaluate(el => el.getBoundingClientRect().top)
      let [last, now] = [NaN, await top()]
      while (now !== last) {
        await page.waitForTimeout(400)
        ;[last, now] = [now, await top()]
      }
      assert.ok(now >= 0 && now < 200, `${live ? 'with' : 'without'} the scene: ${now}px from the top`)
      await close()
    }
  },
  async 'the menu can be used in a low window, and pages fit a phone'() {
    const { page, close } = await open('/', { viewport: { width: 844, height: 390 } })
    await page.getByRole('link', { name: 'Projects', exact: true }).click({ timeout: 3000 })
    await page.waitForURL('**/#work')
    await page.setViewportSize({ width: 390, height: 664 })
    for (const path of ['/', '/work/rover/', '/work/recurse/', '/work/bagley/', '/results/']) {
      await page.goto(`http://localhost:4197${path}`)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, path)
    }
    await close()
  },
  async 'clips play when seen, and the email address can be copied'() {
    const { page, problems, close } = await open('/', { permissions: ['clipboard-read', 'clipboard-write'] })
    await page.locator('.real video').first().scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('.real video').currentTime > 0)
    await page.getByRole('button', { name: 'Copy' }).click()
    await page.getByText('Copied').waitFor()
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^\S+@\S+$/)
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

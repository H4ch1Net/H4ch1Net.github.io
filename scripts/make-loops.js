// Record short loops of the real apps for the home page. Each app has to be
// running locally first, on the port given below:
//
//   npm install --no-save playwright    (once)
//   node scripts/make-loops.js [name ...]
//
// The clock of each page is stepped by hand, one frame at a time, so the loops are
// smooth on a slow computer too. Writes public/work/<name>.mp4 and its poster,
// <name>.webp. Needs ffmpeg.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { once } from 'node:events'

const { chromium } = createRequire(import.meta.url)('playwright')

const FPS = 25
const OUT = new URL('../public/work/', import.meta.url).pathname

// box: the part of the page to keep, always 4:3. poster: which frame is the still.
const LOOPS = {
  'loop-lunar': {
    url: 'http://localhost:5201/',
    view: [860, 800],
    box: [16, 151, 828, 621],
    poster: 60,
    async run({ page, hold }) {
      await page.getByText('Hide', { exact: true }).click()
      await page.getByRole('button', { name: '0.5x' }).click()
      await hold(10)
      await page.getByRole('button', { name: 'Play the mission window' }).click()
      await hold(215)
    },
  },
  'lunar-map': {
    url: 'http://localhost:5201/',
    view: [860, 645],
    box: [0, 0, 860, 645],
    poster: 74,
    async before(page) {
      await page.getByText('Hide', { exact: true }).click()
      await page.getByText('Pick on the south pole map').click()
      await page.waitForTimeout(1500)
    },
    async run({ page, hold, point }) {
      await point([700, 520], [470, 350], 16)
      for (let i = 0; i < 9; i++) {
        await page.mouse.wheel(0, -60)
        await hold(4, 'real')
      }
      await point([470, 350], [508, 372], 14)
      await hold(4)
      await page.mouse.click(508, 372)
      await hold(12, 'real')
      const use = await page.getByText('Use this point').boundingBox()
      const at = [use.x + use.width / 2, use.y + use.height / 2]
      await point([508, 372], at, 20)
      await page.mouse.click(...at)
      await hold(3, 'real')
      const chart = page.getByText(/^horizon at/i).first()
      await chart.evaluate(el => scrollBy({ top: el.getBoundingClientRect().top - 118, behavior: 'instant' }))
      await hold(75)
    },
  },
  'loop-sentryd': {
    url: 'http://localhost:8011/#/cases',
    view: [880, 660],
    box: [0, 0, 880, 660],
    poster: 110,
    async run({ page, hold }) {
      await hold(22)
      await page.locator('input[type=file]').first().setInputFiles(process.env.PCAP)
      await hold(38, 'real')
      await page.getByText('Open case').click()
      await hold(60, 'real')
      await page.mouse.move(600, 400)
      for (let i = 0; i < 40; i++) {
        await page.mouse.wheel(0, 32 * Math.sin((Math.PI * i) / 40))
        await hold(1, 'real')
      }
      await hold(45, 'real')
    },
  },
  'loop-recurse': {
    url: 'http://localhost:5202/',
    view: [1000, 830],
    box: [16, 84, 968, 726],
    poster: 176,
    async before(page) {
      await page.getByText('Skip setup').click()
      await page.waitForTimeout(800)
      await page.goto('http://localhost:5202/practice/lab/cl-d2-vlans')
      await page.waitForTimeout(2500)
      await page.locator('input[aria-label^="IOS command"]').click()
      await page
        .getByText('Interactive', { exact: false })
        .first()
        .evaluate(el => {
          scrollBy({ top: el.getBoundingClientRect().top - 108, behavior: 'instant' })
        })
    },
    async run({ page, hold }) {
      await hold(10)
      const type = async (line, pace) => {
        for (const letter of line) {
          await page.keyboard.type(letter)
          await hold(pace)
        }
        await page.keyboard.press('Enter')
        await hold(4)
      }
      const lines = ['en', 'conf t', 'vlan 10', 'name SALES', 'vlan 20', 'name ENG', 'int g0/1', 'sw mode access']
      lines.push('sw access vlan 10', 'int g0/2', 'sw mode access', 'sw access vlan 20')
      for (const line of lines) await type(line, 1)
      await hold(50)
    },
  },
  'recurse-code': {
    url: 'http://localhost:5202/',
    view: [760, 700],
    box: [0, 65, 760, 570],
    poster: 205,
    async before(page) {
      await page.getByText('Skip setup').click()
      await page.waitForTimeout(800)
      await page.goto('http://localhost:5202/practice/challenge/maximum-subarray')
      await page.waitForTimeout(2500)
      const code = page.locator('textarea')
      await page.addStyleTag({ content: 'body { padding-bottom: 400px }' })
      await code.evaluate(el => scrollBy({ top: el.getBoundingClientRect().top - 122, behavior: 'instant' }))
      await code.click()
      await page.keyboard.press('Control+A')
      await page.keyboard.press('Delete')
    },
    async run({ page, hold }) {
      const code = page.locator('textarea')
      const lines = ['function maxSubArray(nums) {', '  let best = 0', '  let sum = 0', '  for (const n of nums) {']
      lines.push('    sum = Math.max(n, sum + n)', '    best = Math.max(best, sum)', '  }', '  return best', '}')
      let text = ''
      const write = async (letters, pace) => {
        for (const letter of letters) {
          text += letter
          await code.fill(text)
          if (text.length % 2) await hold(pace)
        }
      }
      await hold(8)
      await write(lines.join('\n'), 1)
      await hold(8)
      // A first try that is wrong when every number is negative, then the fix.
      await page.keyboard.press('Control+Enter')
      await hold(45, 'real')
      text = lines.join('\n').replace('best = 0', 'best = nums[0]')
      await code.fill(text)
      await hold(14)
      await page.keyboard.press('Control+Enter')
      await hold(60, 'real')
    },
  },
}

function encoder(name, [, , width, height]) {
  const size = `${2 * Math.round((width * 1.5) / 2)}:${2 * Math.round((height * 1.5) / 2)}`
  const args = `-v error -y -f image2pipe -c:v mjpeg -r ${FPS} -i - -vf scale=${size}:flags=lanczos -c:v libx264`
  const more = '-preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart -an'
  return spawn('ffmpeg', [...args.split(' '), ...more.split(' '), `${OUT}${name}.mp4`], {
    stdio: ['pipe', 'inherit', 'inherit'],
  })
}

const browser = await chromium.launch()
const names = process.argv.slice(2)
await Promise.all(
  Object.entries(LOOPS)
    .filter(([name]) => !names.length || names.includes(name))
    .map(async ([name, { url, view, box, poster, before, run }]) => {
      const page = await browser.newPage({
        viewport: { width: view[0], height: view[1] },
        deviceScaleFactor: 2,
        colorScheme: 'dark',
      })
      await page.clock.install()
      await page.goto(url)
      await page.waitForTimeout(2500)
      await before?.(page)
      const [x, y, width, height] = box
      const video = encoder(name, box)
      let frame = 0
      let picture
      // 'real' also lets some real time pass, for work done outside the page.
      const hold = async (frames, pace) => {
        for (let i = 0; i < frames; i++) {
          if (pace === 'real') await page.waitForTimeout(15)
          await page.clock.runFor(1000 / FPS)
          const shot = await page.screenshot({ clip: { x, y, width, height }, type: 'jpeg', quality: 95 })
          if (frame++ === poster) picture = shot
          if (!video.stdin.write(shot)) await once(video.stdin, 'drain')
        }
      }
      // Screenshots leave out the pointer, so this draws one where the mouse is.
      const point = async (from, to, frames) => {
        for (let i = 1; i <= frames; i++) {
          const t = (i / frames) ** 2 * (3 - (2 * i) / frames)
          const at = from.map((v, k) => v + (to[k] - v) * t)
          await page.mouse.move(...at)
          await page.evaluate(([x, y]) => {
            const arrow = document.querySelector('#pointer') ?? document.body.appendChild(document.createElement('div'))
            arrow.id = 'pointer'
            arrow.style.cssText = `position:fixed;z-index:9999;left:${x}px;top:${y}px;width:15px;height:22px;pointer-events:none;background:#fff;filter:drop-shadow(0 0 1px #000) drop-shadow(0 1px 2px #000);clip-path:polygon(0 0,0 76%,27% 60%,46% 100%,64% 93%,45% 54%,80% 54%)`
          }, at)
          await hold(1)
        }
      }
      await run({ page, hold, point })
      video.stdin.end()
      await once(video, 'close')
      const still = spawn('ffmpeg', [...'-v error -y -i - -vf scale=1200:-2 -q:v 82'.split(' '), `${OUT}${name}.webp`])
      still.stdin.end(picture ?? Buffer.alloc(0))
      await once(still, 'close')
      console.log(name, (frame / FPS).toFixed(1), 'seconds')
      await page.close()
    })
)
await browser.close()

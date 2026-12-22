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
      await run({ page, hold })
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

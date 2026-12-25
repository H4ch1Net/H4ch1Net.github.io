// The top of the home page. It starts as the photo behind it, art/route.py's
// "hero": the lights come up and the route burns in. Scrolling then drives the
// rover home while the camera rises over the field. Once it is parked, the
// visitor can drive it.
import { clamp, smooth } from '../../lib/run.js'
import { mix } from './gl.js'
import { ease, framed, goLive, labels, orbit } from './live.js'
import { journey, route, wheels } from './route.js'

// The two photos, as in VIEWS there: size, camera, target, and half the angle of
// the lens up and down.
const PHOTOS = {
  wide: { size: [2400, 1350], eye: [-7.6, 18.5, 2.5], target: [3.6, 15.3, 0.35], tan: 0.5 * (1350 / 2400) },
  phone: { size: [1170, 1270], eye: [-7.6, 18.7, 2.9], target: [3.6, 13.65, -0.35], tan: 18 / 47 },
}
const FIELD = { west: -2.45, south: -2.45, east: 38.95, north: 17.45 }
const REACH = 1.3 // from the wheels to the sensor in front, and a little more
const FORWARD = 600 // mm, one tile
const MOST = 20 // moves
const STEPS = [0.075, 0.34, 0.5, 0.84] // how far through the scene each caption starts
const HOLD = 0.3 // screens of scrolling left at the end, for driving it (styles/pages.css)
const PARKED = { azimuth: 212, elevation: 20, lens: 2.6 }

/** The photo's camera, set so that the scene covers the photo exactly. */
function photoCamera(photo, img, { width, height }) {
  const [w, h] = photo.size
  const box = img.getBoundingClientRect()
  const frame = img.closest('.stage__pin').getBoundingClientRect()
  const [px, py] = getComputedStyle(img)
    .objectPosition.split(' ')
    .map(v => parseFloat(v) / 100)
  const scale = Math.max(box.width / w, box.height / h)
  const x = box.left - frame.left + (box.width - w * scale) * px + (w * scale) / 2
  const y = box.top - frame.top + (box.height - h * scale) * py + (h * scale) / 2
  const away = photo.eye.map((v, i) => v - photo.target[i])
  const distance = Math.hypot(...away)
  return {
    target: photo.target,
    azimuth: (Math.atan2(away[1], away[0]) * 180) / Math.PI,
    elevation: (Math.asin(away[2] / distance) * 180) / Math.PI,
    distance,
    lens: (h * scale) / height / photo.tan,
    shift: [(x / width) * 2 - 1, 1 - (y / height) * 2],
  }
}

/** The whole field, beside the words or, on a phone, between them. */
function mapCamera(stage, size) {
  const { width, height } = size
  const frame = stage.querySelector('.stage__pin').getBoundingClientRect()
  const steps = stage.querySelector('.stage__steps')
  const words = steps.getBoundingClientRect()
  const list = stage.querySelector('.moves').getBoundingClientRect()
  const { west, south, east, north } = FIELD
  const spots = [west, east].flatMap(x => [south, north].map(y => [x, y]))
  const target = [(west + east) / 2, (south + north) / 2, 0]
  if (words.width > width * 0.6)
    return framed({ target, azimuth: 184, elevation: 56, lens: 2.6 }, spots, size, [
      width * 0.04,
      words.top - frame.top + Math.max(...[...steps.children].map(el => el.offsetHeight)) - 8,
      width * 0.96,
      list.top - frame.top - 20,
    ])
  // Its far corner runs off the screen a little.
  const left = words.right - frame.left + 48
  return framed({ target, azimuth: 254, elevation: 50, lens: 2.3 }, spots, size, [left, 84, width * 1.03, height - 40])
}

export async function startHero(stage, lost) {
  const canvas = stage.querySelector('canvas')
  const img = stage.querySelector('.photo img')
  const words = stage.querySelector('.stage__first')
  const list = stage.querySelector('.moves ol')
  const rows = [...list.children]
  const label = labels(stage.querySelector('.field'))
  const wheel = wheels()
  const pointer = [0, 0]
  const lean = [0, 0]
  const start = route.at(route.outTime)
  let cameras
  let progress = -1
  let clock = 0
  let born = 0
  let fresh = true
  let step
  let quiet = 0 // seconds since the visitor did something
  let calm = 0
  let wave = 9 // seconds since the last wave of light set off
  let live

  try {
    fresh = !sessionStorage.getItem('lit')
    sessionStorage.setItem('lit', 'yes')
  } catch {
    // Storage is off: play the opening again.
  }

  const stir = () => {
    quiet = 0
    live?.wake()
  }
  addEventListener('scroll', stir, { passive: true })
  if (matchMedia('(hover: hover)').matches)
    stage.addEventListener('pointermove', e => {
      pointer[0] = (e.clientX / innerWidth) * 2 - 1
      pointer[1] = (e.clientY / innerHeight) * 2 - 1
      stir()
    })

  const drive = startDrive(stage.querySelector('.drive'), points => live.setLine(points), stir)

  function layout(size) {
    const photo = matchMedia('(max-width: 799px)').matches ? PHOTOS.phone : PHOTOS.wide
    cameras = [photoCamera(photo, img, size), mapCamera(stage, size)]
  }

  function tell(p, pose, undoing) {
    const now = STEPS.filter(from => p >= from).length
    if (now !== step) {
      stage.dataset.step = step = now
      drive.turn(now === 4)
      if (now < 4) list.replaceChildren(...rows)
    }
    words.style.opacity = clamp(1 - p / 0.065)
    words.style.translate = `0 ${-p * 300}px`
    words.inert = p > 0.065
    if (now === 4) drive.list(list)
    const left = !undoing || pose.head > 0.001 || pose.done < 0.99 ? pose.move : -1
    const key = `${left} ${undoing} ${list.children.length}`
    if (list.dataset.key === key) return
    list.dataset.key = key
    list.dataset.left = left
    list.style.setProperty('--left', left)
    ;[...list.children].forEach(
      (row, i) => (row.className = i > left ? 'gone' : i === left ? (undoing ? 'now' : 'last') : '')
    )
  }

  live = await goLive(
    canvas,
    route.line,
    (passed, size) => {
      if (size.resized) {
        layout(size)
        canvas.classList.add('is-live')
        step = undefined
      }
      const { top, height } = stage.getBoundingClientRect()
      const goal = clamp(-top / (height - size.height * (1 + HOLD) || 1))
      if (!born) {
        born = performance.now()
        // Late, or already scrolled: the photo has its lights on by now.
        if (born > 1800 || goal > 0.02) fresh = false
      }
      progress = progress < 0 ? goal : ease(progress, goal, 7, passed)
      if (Math.abs(progress - goal) < 1e-5) progress = goal
      clock += passed
      quiet += passed
      wave += passed

      // The opening: the route burns in, then the lamps come up.
      const p = progress
      const opening = fresh ? Math.max((performance.now() - born) / 1000, p * 60) : 9
      const burn = smooth((opening - 0.25) / 1.7)
      const lamps = 0.09 + 0.91 * smooth((opening - 1.3) / 0.8) + 0.35 * Math.exp(-(((opening - 1.95) / 0.22) ** 2))
      if (opening > 4 && wave > 7 && quiet < 5) wave = 0

      // Nobody is doing anything: come to rest, and save the battery.
      calm = ease(calm, quiet > 4 ? 1 : 0, 1.6, passed)
      if (calm > 0.99 && wave > 3.2 && progress === goal && opening > 4 && !drive.busy() && !size.resized) return

      // The drive: slow while the camera is close, then a time-lapse.
      const gone = clamp((p - 0.035) / 0.785)
      const land = smooth((p - 0.82) / 0.15)
      const driven = land > 0 && drive.pose(passed)
      const pose =
        driven ||
        route.at(route.outTime + (route.total - route.outTime) * (0.1 * gone + 0.9 * smooth(gone) * gone ** 0.4))
      const rise = smooth((p - 0.03) / 0.5)
      const [from, map] = cameras
      const near = 1 - rise
      // The camera goes along with the rover until it is high enough to see it all.
      const follow = [
        from.target[0] + (pose.x - start.x) * 0.8,
        from.target[1] + (pose.y - start.y) * 0.8,
        from.target[2],
      ]
      pointer.forEach((v, i) => (lean[i] = ease(lean[i], v, 3, passed)))
      const swing = near + land
      const above = {
        target: mix(follow, map.target, smooth(rise * 1.1)),
        azimuth: mix(from.azimuth, map.azimuth, smooth(rise)),
        elevation: mix(from.elevation, map.elevation, rise ** 0.8),
        distance: from.distance * (map.distance / from.distance) ** smooth(rise ** 0.85),
        lens: mix(from.lens, map.lens, rise),
        shift: mix(from.shift, map.shift, rise),
      }
      const parked = { ...PARKED, ...drive.view(size, passed) }
      const camera = orbit({
        target: mix(above.target, parked.target, land),
        azimuth:
          mix(above.azimuth, parked.azimuth, land) +
          swing * (lean[0] * -2.4 + Math.sin(clock * 0.25) * 0.5 * burn * (1 - calm)),
        elevation: mix(above.elevation, parked.elevation, land) + swing * lean[1] * 0.9,
        distance: above.distance * (parked.distance / above.distance) ** land,
        lens: mix(above.lens, parked.lens, land),
        shift: mix(above.shift, parked.shift, land),
      })
      const high = rise * (1 - land)
      // On a phone the first caption is above the rover, not beside it: make room.
      if (size.width < 800) camera.shift[1] -= 0.34 * smooth((p - 0.03) / 0.07) * (1 - smooth((p - 0.27) / 0.12))
      tell(p, pose, pose.home)
      const chart = smooth(rise * 2.2 - 1.2) * (1 - smooth(land * 2))
      label(camera, size, chart)

      return {
        camera,
        rover: { ...pose, wheels: wheel(pose) },
        head: p > 0.035 ? pose.head : route.lineEnd * burn,
        ghost: 0.035 * smooth(p * 14) * (1 - land),
        pulse: wave < 3.2 && p < 0.035 ? route.lineEnd * (wave / 3.2) ** 1.4 : -99,
        lamps: lamps * mix(1, 0.62, high),
        sky: 0.42 * smooth(high * 1.4 - 0.4),
        polish: (1 - 0.95 * smooth(high * 2.2 - 0.2)) * (1 - 0.72 * land),
        overhead: Math.max(smooth(rise * 1.6 - 0.5) * (1 - land), 0.75 * land),
        chart,
        fade: 62 + camera.eye[2] * 1.6,
        width: 1 + high * 2.6 + land * 0.5,
        lift: 0.3 * (1 - 0.95 * Math.max(high, land)),
        soften: 0.8 * near,
      }
    },
    lost
  )
  return live
}

/** The buttons, and the moves the visitor made with them. */
function startDrive(box, setLine, stir) {
  const note = box.querySelector('p')
  const hint = note.textContent
  const buttons = [...box.querySelectorAll('button')]
  let mine = journey([])
  let time = 0
  let undoing = false
  let shown // the list on the page
  let far = 0

  function forget() {
    if (!mine.moves.length) return
    setLine(route.line)
    mine = journey([])
    time = 0
    undoing = false
  }

  /** How far it can go before the sensor in front reaches the tape, in mm. */
  function room({ x, y, heading }) {
    const [dx, dy] = [Math.round(Math.cos(heading)), Math.round(Math.sin(heading))]
    const { west, south, east, north } = FIELD
    const space = dx ? (dx > 0 ? east - x : x - west) : dy > 0 ? north - y : y - south
    return Math.floor((space - REACH) * 10) * 10
  }

  for (const button of buttons)
    button.addEventListener('click', () => {
      stir()
      const { kind } = button.dataset
      note.textContent = hint
      if (undoing) return
      if (kind === 'home') {
        undoing = mine.moves.length > 0
        return
      }
      if (mine.moves.length === MOST) {
        note.textContent = 'That is enough moves. Send it home.'
        return
      }
      const move = [kind]
      if (kind === 'drive') {
        const space = room(mine.end)
        if (space < FORWARD) note.textContent = 'Blue tape ahead. It stops here.'
        if (space < 50) return
        move.push(Math.min(FORWARD, space))
      }
      mine = journey([...mine.moves, move])
      setLine(mine.line)
    })

  return {
    busy: () => undoing || time < mine.outTime,
    turn(on) {
      box.inert = !on
      if (on) return
      forget()
      note.textContent = hint
    },
    /** Where the rover is now, or nothing if the visitor has not moved it. */
    pose(passed) {
      if (!mine.moves.length) return
      const { moves, outTime, total } = mine
      const turning = moves[mine.at(time).move][0] !== 'drive'
      time += passed * (turning ? 2 : 3.2) * (undoing ? 1.7 : 1)
      if (undoing && time >= total) forget()
      else if (!undoing) time = Math.min(time, outTime)
      return mine.at(time)
    },
    /** What the camera looks at: the rover, and what it has drawn so far. */
    view({ width, height }, passed) {
      const xs = mine.line.map(p => p[0]).concat(0)
      const ys = mine.line.map(p => p[1]).concat(0)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const size = Math.max(x1 - x0, y1 - y0)
      this.spot = [(x0 + x1) / 2, (y0 + y1) / 2, 0.6].map((v, i) => ease(this.spot?.[i] ?? v, v, 2.4, passed))
      far = ease(far, size, 2.4, passed)
      const slim = Math.max(1, 1.25 / (width / height))
      return {
        target: this.spot,
        distance: (11.5 + far * 1.05) * slim ** 0.7,
        elevation: PARKED.elevation + 26 * clamp(far / 14),
        shift: width < height ? [0, 0] : [0.3, -0.12],
      }
    },
    list(list) {
      if (shown === mine && list.children.length === mine.moves.length) return
      shown = mine
      list.replaceChildren(
        ...mine.moves.map(move => {
          const row = document.createElement('li')
          row.textContent = move.join(' ')
          return row
        })
      )
    },
  }
}

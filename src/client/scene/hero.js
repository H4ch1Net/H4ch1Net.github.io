// The top of the home page. It starts as the photo behind it, art/route.py's
// "hero": the lights come up and the route burns in. Scrolling then drives the
// rover home while the camera rises until the floor is a map.
import { clamp, smooth } from '../../lib/run.js'
import { mix } from './gl.js'
import { ease, goLive, orbit } from './live.js'
import { at, homeTime, lineEnd, outTime, wheels } from './route.js'

// The two photos, as in VIEWS there: size, camera, target, and half the angle of
// the lens up and down.
const PHOTOS = {
  wide: { size: [2400, 1350], eye: [-7.6, 18.5, 2.5], target: [3.6, 15.3, 0.35], tan: 0.5 * (1350 / 2400) },
  phone: { size: [1170, 1270], eye: [-7.6, 18.7, 2.9], target: [3.6, 13.65, -0.35], tan: 18 / 47 },
}
const FIELD = { middle: [18.25, 7.5, 0], long: 41.7, short: 20.2 }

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

/** Straight down on the whole field, beside the words. */
function mapCamera({ width, height }) {
  const upright = width < height
  const lens = 3.2
  const [across, up] = upright ? [FIELD.short, FIELD.long] : [FIELD.long, FIELD.short]
  const [wide, tall] = upright ? [0.6, 0.62] : [0.6, 0.78] // the share of the screen it may use
  const distance = lens * Math.max((across / wide / 2) * (height / width), up / tall / 2)
  const share = (lens * across * height) / (2 * distance * width)
  return {
    target: FIELD.middle,
    azimuth: upright ? 180 : 270,
    elevation: 89,
    distance,
    lens,
    shift: upright ? [0.92 - share, -0.2] : [0.94 - share, 0.02],
  }
}

export async function startHero(stage) {
  const canvas = stage.querySelector('canvas')
  const img = stage.querySelector('.photo img')
  const words = stage.querySelector('.stage__first')
  const list = stage.querySelector('.moves ol')
  const roll = wheels()
  const pointer = [0, 0]
  const lean = [0, 0]
  const start = at(outTime)
  let cameras
  let progress = -1
  let clock = 0
  let shown = false
  let fresh = true
  let step

  try {
    fresh = !sessionStorage.getItem('lit')
    sessionStorage.setItem('lit', 'yes')
  } catch {
    // Storage is off: play the opening again.
  }

  if (matchMedia('(hover: hover)').matches)
    stage.addEventListener('pointermove', e => {
      pointer[0] = (e.clientX / innerWidth) * 2 - 1
      pointer[1] = (e.clientY / innerHeight) * 2 - 1
    })

  function layout(size) {
    const photo = matchMedia('(max-width: 799px)').matches ? PHOTOS.phone : PHOTOS.wide
    cameras = [photoCamera(photo, img, size), mapCamera(size)]
  }

  function tell(p, pose) {
    const now = p < 0.1 ? 0 : p < 0.4 ? 1 : p < 0.68 ? 2 : 3
    if (now !== step) stage.dataset.step = step = now
    words.style.opacity = clamp(1 - p / 0.09)
    words.style.translate = `0 ${-p * 420}px`
    words.inert = p > 0.09
    const left = pose.head > 0.01 ? pose.move : -1
    if (list.dataset.left === String(left)) return
    list.dataset.left = left
    list.style.setProperty('--left', left)
    ;[...list.children].forEach((row, i) => (row.className = i > left ? 'gone' : i === left ? 'now' : ''))
  }

  await goLive(canvas, (passed, size) => {
    if (size.resized) layout(size)
    const { top, height } = stage.getBoundingClientRect()
    const goal = clamp(-top / (height - size.height || 1))
    progress = progress < 0 ? goal : ease(progress, goal, 7, passed)
    if (Math.abs(progress - goal) < 1e-5) progress = goal
    clock += passed
    if (!shown) {
      shown = true
      if (goal > 0.02) fresh = false
      canvas.classList.add('is-live')
    }

    // The opening: the route burns in, then the lamps come up.
    const opening = fresh ? Math.max(clock, progress * 40) : 9
    const burn = smooth((opening - 0.35) / 2)
    const lamps = 0.07 + 0.93 * smooth((opening - 1.7) / 0.9) + 0.35 * Math.exp(-(((opening - 2.45) / 0.22) ** 2))

    // The drive: slow while the camera is close, then a time-lapse.
    const p = progress
    const drive = clamp((p - 0.05) / 0.89)
    const pose = at(outTime + homeTime * (0.12 * drive + 0.88 * smooth(drive) * drive ** 0.4))
    const rise = smooth((p - 0.04) / 0.62)
    const [from, to] = cameras
    const near = 1 - rise
    // The camera goes along with the rover until it is high enough to see it all.
    const follow = [
      from.target[0] + (pose.x - start.x) * 0.8,
      from.target[1] + (pose.y - start.y) * 0.8,
      from.target[2],
    ]
    pointer.forEach((v, i) => (lean[i] = ease(lean[i], v, 3, passed)))
    const camera = orbit({
      target: mix(follow, to.target, smooth(rise * 1.1)),
      azimuth:
        mix(from.azimuth, to.azimuth, smooth(rise)) + near * (lean[0] * -2.4 + Math.sin(clock * 0.25) * 0.5 * burn),
      elevation: mix(from.elevation, to.elevation, rise ** 0.8) + near * lean[1] * 0.9,
      distance: from.distance * (to.distance / from.distance) ** smooth(rise ** 0.85),
      lens: mix(from.lens, to.lens, rise),
      shift: mix(from.shift, to.shift, rise),
    })
    tell(p, pose)

    const wave = (clock % 7) / 3.2
    return {
      camera,
      rover: { ...pose, wheels: roll(pose) },
      head: p > 0.05 ? pose.head : lineEnd * burn,
      ghost: 0.03 * smooth(p * 12),
      pulse: opening > 4 && wave < 1 ? lineEnd * wave ** 1.4 : -99,
      lamps: lamps * mix(1, 0.3, rise),
      sky: 0.85 * smooth(rise * 1.4 - 0.4),
      polish: 1 - smooth(rise * 1.3 - 0.2),
      fade: 62 + camera.eye[2] * 1.6,
      width: 1 + rise * 3.2,
      soften: 0.8 * near,
    }
  })
}

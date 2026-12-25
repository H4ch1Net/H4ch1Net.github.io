// Starts the scene in a canvas and draws only while there is something to see.
import { lookAt, multiply, project } from './gl.js'
import { createScene } from './index.js'

const PHONE = matchMedia('(max-width: 799px)').matches
const MOST = PHONE ? 1.1e6 : 1.9e6 // pixels

/**
 * frame(seconds since the last one, the canvas's size) gives what to draw, or
 * nothing when the picture has come to rest; wake() starts it again.
 */
export async function goLive(canvas, line, frame, lost) {
  const scene = await createScene(canvas, line)
  let quality = 1
  let on = true
  let seen = false
  let last = 0
  let request = 0
  let slow = 0
  let resized = true

  // Resizing clears the canvas, so it is done right before a frame is drawn.
  function fit(w, h) {
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MOST / (w * h))) * quality
    scene.resize(Math.round(w * ratio), Math.round(h * ratio))
  }

  function tick(now) {
    request = 0
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    if (resized) fit(width, height)
    const passed = last ? (now - last) / 1000 : 1 / 60
    const state = frame(Math.min(passed, 0.1), { width, height, resized })
    last = state ? now : 0
    if (!state) return
    resized = false
    scene.draw(state)
    request = requestAnimationFrame(tick)
    // Many slow frames in a row: draw fewer pixels, sooner if they are very slow. A
    // steady 30 a second is a phone saving power, not a slow one.
    slow = passed > 0.036 ? slow + Math.min(5, Math.ceil(passed * 10)) : Math.max(0, slow - 2)
    if (slow > 24 && quality > 0.5) {
      quality *= 0.8
      slow = 0
      resized = true
    }
  }

  function wake() {
    if (on && seen && !document.hidden) request ||= requestAnimationFrame(tick)
  }
  function rest() {
    cancelAnimationFrame(request)
    request = last = 0
  }

  new ResizeObserver(() => {
    resized = true
    wake()
  }).observe(canvas)
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    seen ? wake() : rest()
  }).observe(canvas)
  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : wake()))
  canvas.addEventListener('webglcontextlost', () => {
    turn(false)
    lost()
  })

  function turn(to) {
    on = to
    on ? wake() : rest()
  }
  return { wake, turn, setLine: scene.setLine }
}

/** The camera, from what it looks at, its angles in degrees and its distance. */
export function orbit({ target, azimuth, elevation, distance, lens, shift }) {
  const [a, e] = [(azimuth * Math.PI) / 180, (elevation * Math.PI) / 180]
  const flat = Math.cos(e) * distance
  const eye = [target[0] + Math.cos(a) * flat, target[1] + Math.sin(a) * flat, target[2] + Math.sin(e) * distance]
  return { eye, target, lens, shift }
}

const sight = ({ eye, target, lens, shift }, { width, height }) =>
  multiply(project(lens, width / height, shift), lookAt(eye, target))

/** Where a spot on the floor is on the screen, from -1 to 1. */
function seenAt(view, x, y) {
  const [a, b, w] = [0, 1, 3].map(i => view[i] * x + view[i + 4] * y + view[i + 12])
  return [a / w, b / w]
}

/**
 * The same camera at the distance where these spots just fit into a part of the
 * screen: left, top, right and bottom, in pixels.
 */
export function framed(camera, spots, size, [left, top, right, bottom]) {
  const { width, height } = size
  const reach = distance => {
    const view = sight(orbit({ ...camera, distance, shift: [0, 0] }), size)
    const all = spots.map(([x, y]) => seenAt(view, x, y))
    const [xs, ys] = [all.map(p => p[0]), all.map(p => p[1])]
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  }
  let [near, far] = [20, 400]
  for (let i = 0; i < 24; i++) {
    const distance = (near + far) / 2
    const [x0, y0, x1, y1] = reach(distance)
    const fits = ((x1 - x0) * width) / 2 < right - left && ((y1 - y0) * height) / 2 < bottom - top
    if (fits) far = distance
    else near = distance
  }
  const [x0, y0, x1, y1] = reach(far)
  const shift = [(left + right) / width - 1 - (x0 + x1) / 2, 1 - (top + bottom) / height - (y0 + y1) / 2]
  return { ...camera, distance: far, shift }
}

/** Keeps the labels on their places on the floor. shown: from 0 to 1. */
export function labels(box) {
  const all = [...box.children].map(el => [el, el.dataset.at.split(' ').map(Number)])
  let last
  return (camera, size, shown) => {
    if (shown !== last) box.style.opacity = last = shown
    if (!shown) return
    const view = sight(camera, size)
    for (const [el, spot] of all) {
      const [x, y] = seenAt(view, ...spot)
      el.style.transform = `translate(${((x + 1) * size.width) / 2}px, ${((1 - y) * size.height) / 2}px) translate(-50%, -50%)`
    }
  }
}

/** Moves `now` toward `goal`, the same at any frame rate. */
export const ease = (now, goal, rate, passed) => goal + (now - goal) * Math.exp(-rate * passed)

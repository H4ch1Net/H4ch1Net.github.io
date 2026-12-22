// Starts the scene in a canvas and keeps it going only while it can be seen.
import { createScene } from './index.js'
import { line } from './route.js'

const PHONE = matchMedia('(max-width: 799px)').matches
const MOST = PHONE ? 1.1e6 : 2.6e6 // pixels

/**
 * frame(seconds since the last one, the canvas's size) gives what to draw, or
 * nothing if the picture has not changed.
 */
export async function goLive(canvas, frame) {
  const scene = await createScene(canvas, line)
  let quality = 1
  let seen = false
  let last = 0
  let request = 0
  let slow = 0
  let resized = true

  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MOST / (w * h))) * quality
    scene.resize(Math.round(w * ratio), Math.round(h * ratio))
    resized = true
  }

  function tick(now) {
    request = requestAnimationFrame(tick)
    const passed = last ? (now - last) / 1000 : 1 / 60
    last = now
    const state = frame(Math.min(passed, 0.1), { width: canvas.clientWidth, height: canvas.clientHeight, resized })
    if (!state) return
    resized = false
    scene.draw(state)
    // Many slow frames in a row: draw fewer pixels.
    slow = passed > 0.024 && passed < 0.5 ? slow + 1 : Math.max(0, slow - 2)
    if (slow > 24 && quality > 0.5) {
      quality *= 0.8
      slow = 0
      fit()
    }
  }

  function toggle() {
    const run = seen && !document.hidden
    if (run && !request) {
      last = 0
      request = requestAnimationFrame(tick)
    } else if (!run && request) {
      cancelAnimationFrame(request)
      request = 0
    }
  }

  new ResizeObserver(fit).observe(canvas)
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    toggle()
  }).observe(canvas)
  document.addEventListener('visibilitychange', toggle)
  fit()
}

/** The camera, from what it looks at, its angles in degrees and its distance. */
export function orbit({ target, azimuth, elevation, distance, lens, shift }) {
  const [a, e] = [(azimuth * Math.PI) / 180, (elevation * Math.PI) / 180]
  const flat = Math.cos(e) * distance
  const eye = [target[0] + Math.cos(a) * flat, target[1] + Math.sin(a) * flat, target[2] + Math.sin(e) * distance]
  return { eye, target, lens, shift }
}

/** Moves `now` toward `goal`, the same at any frame rate. */
export const ease = (now, goal, rate, passed) => goal + (now - goal) * Math.exp(-rate * passed)

// The rover page's "one full run": play it, move through it, or drag to look
// around. The markup is site/RouteViewer.jsx.
import { clamp, smooth } from '../../lib/run.js'
import { mix } from './gl.js'
import { ease, goLive, labels, orbit } from './live.js'
import { route, wheels } from './route.js'

const FAST = 9 // times real speed; turns play slower, so that the correction shows
const SLOW = 1.7
const { moves, line, lineEnd, total, at } = route

export async function startViewer(figure) {
  let live
  const canvas = figure.querySelector('canvas')
  const controls = figure.querySelector('.run__controls')
  const play = figure.querySelector('.run__play')
  const view = figure.querySelector('.run__view')
  const range = figure.querySelector('input')
  const now = figure.querySelector('.run__now')
  const spans = [...figure.querySelectorAll('.run__moves span')]

  const label = labels(figure.querySelector('.field'))
  const roll = wheels()
  const drag = { azimuth: 0, elevation: 0 } // how far the visitor turned the camera
  const turned = { azimuth: 0, elevation: 0 }
  let time = 0
  let playing = true
  let whole = 0
  let told
  let speed = FAST
  let target

  spans.forEach(span => (span.style.flexGrow = span.dataset.seconds))

  function setPlaying(on) {
    playing = on
    live?.wake()
    play.textContent = on ? 'Pause' : 'Play'
  }
  play.addEventListener('click', () => {
    if (!playing && time >= total) time = 0
    setPlaying(!playing)
  })
  view.addEventListener('click', () => {
    const on = view.getAttribute('aria-pressed') !== 'true'
    view.setAttribute('aria-pressed', on)
    drag.azimuth = drag.elevation = 0
    live.wake()
  })
  range.addEventListener('input', () => {
    time = (range.value / 1000) * total
    setPlaying(false)
  })

  canvas.addEventListener('pointerdown', e => {
    if (e.button) return
    canvas.setPointerCapture(e.pointerId)
    let last = [e.clientX, e.clientY]
    const move = e => {
      drag.azimuth -= (e.clientX - last[0]) * 0.28
      // A finger moving up or down scrolls the page.
      if (e.pointerType === 'mouse') drag.elevation = clamp(drag.elevation + (e.clientY - last[1]) * 0.2, -20, 52)
      last = [e.clientX, e.clientY]
      live.wake()
    }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('lostpointercapture', () => canvas.removeEventListener('pointermove', move), { once: true })
  })

  function tell(pose) {
    const [kind, value] = moves[pose.move]
    const name =
      kind === 'drive' ? `drive ${pose.home ? -value : value}` : pose.home === (kind === 'turnL') ? 'turnR' : 'turnL'
    const text = `${pose.home ? 'Undo' : 'Move'} ${pose.move + 1}: ${name}`
    if (text === told) return
    told = now.textContent = text
    range.setAttribute('aria-valuetext', text)
    const place = pose.home ? 2 * moves.length - 1 - pose.move : pose.move
    spans.forEach((span, i) => (span.className = i < place ? 'done' : i === place ? 'now' : ''))
  }

  const frame = (passed, { width, height, resized }) => {
    if (controls.hidden) {
      controls.hidden = false
      figure.classList.add('is-live')
    }
    const pose = at(time)
    const turning = moves[pose.move][0] !== 'drive'
    speed = ease(speed, turning ? SLOW : FAST, turning ? 14 : 5, passed)
    if (playing) {
      time = Math.min(time + passed * speed, total)
      range.value = (time / total) * 1000
      if (time >= total) setPlaying(false)
    }
    tell(pose)

    const goal = view.getAttribute('aria-pressed') === 'true' ? 1 : 0
    whole = ease(whole, goal, 3.4, passed)
    for (const key in drag) turned[key] = ease(turned[key], drag[key], 10, passed)
    // The camera trails the rover a little, so that turns do not throw it about.
    const spot = [pose.x, pose.y, 0.6]
    target = target ? target.map((v, i) => ease(v, spot[i], 6, passed)) : spot
    // Paused, and everything has stopped moving: nothing new to draw.
    const left = [
      whole - goal,
      ...target.map((v, i) => v - spot[i]),
      ...Object.keys(drag).map(k => turned[k] - drag[k]),
    ]
    if (!playing && !resized && Math.hypot(...left) < 0.01) return
    const slim = Math.max(1, 1.5 / (width / height))
    const camera = orbit({
      target: mix(target, [18.25, 7.5, 0], whole),
      azimuth: mix(208, 262, whole) + turned.azimuth,
      elevation: clamp(mix(24, 56, whole) + turned.elevation, 6, 88),
      distance: mix(13.5, 62, whole) * slim ** 0.8,
      lens: 2.6,
      shift: [0, mix(-0.12, 0, whole)],
    })
    const chart = smooth(whole * 1.6 - 0.6)
    label(camera, { width, height }, chart)
    const lit = pose.home ? pose.head : Math.max(pose.head, 0.01)
    return {
      camera,
      rover: { ...pose, wheels: roll(pose) },
      head: Math.min(lit, lineEnd),
      ghost: 0.05,
      pulse: -99,
      lamps: mix(1, 0.62, whole),
      sky: mix(0.12, 0.34, whole),
      polish: mix(0.9, 0.2, whole),
      chart,
      fade: 62 + camera.eye[2] * 1.6,
      width: 1 + whole * 1.8,
      soften: 0.3 * (1 - whole),
      lift: 0.3 * (1 - 0.95 * whole),
    }
  }
  live = await goLive(canvas, line, frame, () => {
    figure.classList.remove('is-live')
    controls.hidden = true
  })
}

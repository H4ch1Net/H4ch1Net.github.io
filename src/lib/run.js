// The rover's run, from the list of moves its own program saves (see
// art/trace.py). Used at build time to draw the map, and in the browser to move
// the rover. Distances are in units of 10 cm, angles in radians, and x is east.

const TRACK = 1.34 // between the wheels
const WHEEL = 0.285 // radius
const OVERTURN = 0.075 // how far a turn swings past its heading before it is corrected

/** invert_move() from jarvis.py. */
export function undo([kind, value]) {
  if (kind === 'drive') return ['drive', -value]
  return [kind === 'turnL' ? 'turnR' : 'turnL']
}

/** The way home: every move undone, last one first. */
export const reverse = moves => moves.map(undo).reverse()

/** Every move with the place it starts from and the time it takes, in seconds. */
export function legs(moves, { x, y, heading } = { x: 0, y: 0, heading: 0 }) {
  let time = 0
  return moves.map(([kind, value]) => {
    const leg = { kind, value, x, y, heading, time }
    if (kind === 'drive') {
      leg.length = value / 100
      leg.seconds = Math.abs(leg.length) / 3 + 0.5
      x += Math.cos(heading) * leg.length
      y += Math.sin(heading) * leg.length
    } else {
      leg.turn = kind === 'turnL' ? Math.PI / 2 : -Math.PI / 2
      leg.seconds = 1.5
      heading += leg.turn
    }
    time += leg.seconds
    return leg
  })
}

export const seconds = run => run.at(-1).time + run.at(-1).seconds

export const clamp = (t, low = 0, high = 1) => Math.min(high, Math.max(low, t))
export const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t))

/** How much of a turn is done at `t`: past the end, a pause, then back. */
function turned(t) {
  if (t < 0.6) return smooth(t / 0.6) * (1 + OVERTURN)
  return 1 + OVERTURN * (1 - smooth((t - 0.74) / 0.14))
}

/** Where the rover is at `time`. index: the move it is on. done: how much of it. */
export function poseAt(run, time) {
  const index = Math.max(
    0,
    run.findLastIndex(leg => leg.time <= time)
  )
  const leg = run[index]
  const t = clamp((time - leg.time) / leg.seconds)
  if (leg.kind !== 'drive') {
    const done = turned(t)
    return { index, done, x: leg.x, y: leg.y, heading: leg.heading + leg.turn * done }
  }
  const done = smooth(t)
  const gone = leg.length * done
  return {
    index,
    done,
    x: leg.x + Math.cos(leg.heading) * gone,
    y: leg.y + Math.sin(leg.heading) * gone,
    heading: leg.heading,
  }
}

/** How far each wheel rolls between two poses: left, then right. */
export function roll(a, b) {
  const ahead = (b.x - a.x) * Math.cos(b.heading) + (b.y - a.y) * Math.sin(b.heading)
  const spin = ((b.heading - a.heading) * TRACK) / 2
  return [(ahead - spin) / WHEEL, (ahead + spin) / WHEEL]
}

/** The corners of the route. */
export function corners(moves) {
  const points = [[0, 0]]
  for (const { kind, x, y, heading, length } of legs(moves))
    if (kind === 'drive') points.push([x + Math.cos(heading) * length, y + Math.sin(heading) * length])
  return points.map(p => p.map(v => Math.round(v * 100) / 100))
}

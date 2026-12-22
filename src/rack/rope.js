// Cable physics: a chain of points under gravity (Verlet integration) with both
// ends pinned, or one end hanging free. Plain arrays, no dependencies.

const GRAVITY = 0.55
const DAMPING = 0.965
const ITERATIONS = 14
export const POINTS = 17

export function createRope(a, b, slack) {
  const points = Array.from({ length: POINTS }, (_, i) => {
    const t = i / (POINTS - 1)
    const x = a.x + (b.x - a.x) * t
    const y = a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * slack * 0.45
    return { x, y, px: x, py: y }
  })
  return { points, a, b, segment: ropeLength(a, b, slack) / (POINTS - 1), energy: Infinity }
}

export const ropeLength = (a, b, slack) => Math.hypot(b.x - a.x, b.y - a.y) + slack

export function setLength(rope, slack) {
  rope.segment = ropeLength(rope.a, rope.b ?? rope.points[POINTS - 1], slack) / (POINTS - 1)
}

// One step. rope.a and rope.b are pins; a null pin lets that end hang.
export function step(rope, floor) {
  const { points, segment } = rope
  let energy = 0
  for (const p of points) {
    const vx = (p.x - p.px) * DAMPING
    const vy = (p.y - p.py) * DAMPING
    p.px = p.x
    p.py = p.y
    p.x += vx
    p.y += vy + GRAVITY
    if (p.y > floor) {
      p.y = floor
      p.px = p.x - vx * 0.4 // friction where the cable lies on the floor
    }
  }
  const last = points.length - 1
  for (let k = 0; k < ITERATIONS; k++) {
    if (rope.a) Object.assign(points[0], { x: rope.a.x, y: rope.a.y })
    if (rope.b) Object.assign(points[last], { x: rope.b.x, y: rope.b.y })
    for (let i = 0; i < last; i++) {
      const p = points[i]
      const q = points[i + 1]
      const dx = q.x - p.x
      const dy = q.y - p.y
      const d = Math.hypot(dx, dy) || 1e-6
      const shift = (d - segment) / d / 2
      const pPinned = i === 0 && rope.a
      const qPinned = i + 1 === last && rope.b
      const pw = pPinned ? 0 : qPinned ? 2 : 1
      const qw = qPinned ? 0 : pPinned ? 2 : 1
      p.x += dx * shift * pw
      p.y += dy * shift * pw
      q.x -= dx * shift * qw
      q.y -= dy * shift * qw
    }
  }
  for (const p of points) energy = Math.max(energy, Math.abs(p.x - p.px) + Math.abs(p.y - p.py))
  rope.energy = energy
  return energy
}

export function settle(rope, floor, steps = 260) {
  for (let i = 0; i < steps; i++) step(rope, floor)
  for (const p of rope.points) Object.assign(p, { px: p.x, py: p.y })
  return rope
}

// The way a loose plug on the far end points, in degrees, with 0 being up.
export function endAngle({ points }) {
  const end = points.at(-1)
  const near = points.at(-3)
  return (Math.atan2(end.y - near.y, end.x - near.x) * 180) / Math.PI + 90
}

const r = n => Math.round(n * 10) / 10

// A smooth SVG path through the points (Catmull-Rom as cubic Beziers).
export function toPath({ points }) {
  let d = `M${r(points[0].x)} ${r(points[0].y)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    d += `C${r(p1.x + (p2.x - p0.x) / 6)} ${r(p1.y + (p2.y - p0.y) / 6)} ${r(p2.x - (p3.x - p1.x) / 6)} ${r(p2.y - (p3.y - p1.y) / 6)} ${r(p2.x)} ${r(p2.y)}`
  }
  return d
}

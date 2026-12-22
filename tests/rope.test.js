import test from 'node:test'
import assert from 'node:assert/strict'
import { POINTS, createRope, settle, step, toPath } from '../src/rack/rope.js'
import { layout, rackSvg } from '../src/rack/markup.js'
import { rackData } from '../src/site/rackData.js'

const length = ({ points }) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0)

test('a pinned cable keeps its ends and roughly its length', () => {
  const a = { x: 0, y: 0 }
  const b = { x: 200, y: 100 }
  const rope = settle(createRope(a, b, 80), 1000)
  assert.deepEqual([rope.points[0].x, rope.points[0].y], [0, 0])
  assert.ok(Math.hypot(rope.points.at(-1).x - 200, rope.points.at(-1).y - 100) < 1)
  const wanted = rope.segment * (POINTS - 1)
  assert.ok(Math.abs(length(rope) - wanted) / wanted < 0.06)
  assert.ok(Math.max(...rope.points.map(p => p.y)) > 100, 'it sags below both ends')
})

test('a loose cable falls to the floor and comes to rest', () => {
  const rope = createRope({ x: 0, y: 0 }, { x: 50, y: 50 }, 200)
  rope.b = null
  for (let i = 0; i < 900; i++) step(rope, 120)
  assert.ok(rope.points.every(p => p.y <= 121))
  assert.ok(rope.energy < 0.2, `still moving: ${rope.energy}`)
})

test('paths are valid numbers', () => {
  const d = toPath(settle(createRope({ x: 3, y: 4 }, { x: 3, y: 4 }, 0), 100))
  assert.doesNotMatch(d, /NaN|Infinity/)
})

const { cables, spare } = rackData({ now: new Date(), build: { sha: 'x', date: 'y' } })

test('the rack draws at every width without overlapping ports', () => {
  for (const width of [280, 320, 358, 480, 719, 720, 860, 999, 1000, 1240]) {
    const g = layout(width, cables.length)
    const top = g.ports.filter(p => p.row === 0)
    top.slice(1).forEach((p, i) => assert.ok(p.x >= top[i].x + top[i].w, `ports overlap at ${width}`))
    assert.ok(g.portsEnd < width - g.rail, `ports run off the edge at ${width}`)
    const svg = rackSvg(width, cables, spare)
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `bad number at ${width}`)
    assert.equal(svg.match(/data-led="green"/g).length, cables.length)
  }
})

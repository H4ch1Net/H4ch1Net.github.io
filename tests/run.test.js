// The rover's route, and how the live scene moves along it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { corners, legs, poseAt, reverse, roll, seconds, undo } from '../src/lib/run.js'

const moves = JSON.parse(readFileSync('src/content/route.json', 'utf8'))
const out = legs(moves)
const turn = poseAt(out, seconds(out))
const back = legs(reverse(moves), turn)
const close = (a, b, message, off = 1e-6) => assert.ok(Math.abs(a - b) < off, `${message}: ${a}, not ${b}`)

test('the way home ends where the run began, facing the same way', () => {
  const end = poseAt(back, seconds(back))
  close(end.x, 0, 'x')
  close(end.y, 0, 'y')
  close(end.heading, 0, 'heading')
})

test('undoing a move twice gives the move back', () => {
  for (const move of moves) assert.deepEqual(undo(undo(move)), move)
})

test('the route stays inside the tape', () => {
  for (const [x, y] of corners(moves)) assert.ok(x > -2.2 && x < 38.7 && y > -2.2 && y < 17.2, `${x}, ${y}`)
})

test('a turn goes too far, then comes back to exactly 90 degrees', () => {
  const leg = out.find(l => l.kind === 'turnL')
  const headings = Array.from({ length: 101 }, (_, i) => poseAt(out, leg.time + (leg.seconds * i) / 100.001).heading)
  assert.ok(Math.max(...headings) > leg.heading + leg.turn + 0.05)
  close(headings.at(-1), leg.heading + leg.turn, 'heading')
})

test('the rover never jumps', () => {
  let last = poseAt(out, 0)
  for (let t = 0; t < seconds(out); t += 1 / 60) {
    const pose = poseAt(out, t)
    assert.ok(Math.hypot(pose.x - last.x, pose.y - last.y) < 0.2, `at ${t.toFixed(2)} s`)
    last = pose
  }
})

test('both wheels roll forward on a drive and against each other in a turn', () => {
  const [a, b] = roll({ x: 0, y: 0, heading: 0 }, { x: 1, y: 0, heading: 0 })
  assert.ok(a > 0 && a === b)
  const [c, d] = roll({ x: 0, y: 0, heading: 0 }, { x: 0, y: 0, heading: 0.1 })
  assert.ok(c < 0 && c === -d)
})

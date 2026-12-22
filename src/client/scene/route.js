// Both halves of the run, and where the light is on the line at each moment.
import moves from '../../content/route.json'
import { clamp, legs, poseAt, reverse, roll, seconds } from '../../lib/run.js'
import { lightPath } from './index.js'

const TICK = 1 / 60

const out = legs(moves)
export const outTime = seconds(out)
const back = legs(reverse(moves), poseAt(out, outTime))
export const homeTime = seconds(back)
export const total = outTime + homeTime

const poses = []
for (let t = 0; t <= outTime; t += TICK) poses.push(poseAt(out, t))
export const line = lightPath(poses, TICK)
export const lineEnd = line.at(-1)[2]

// How far along the line each move starts.
const marks = out.map(() => 0)
{
  let i = 0
  for (const [x, y, along] of line) {
    // The light is at a corner when a drive is over, so look for the next move's place.
    while (i < out.length - 1 && near(out[i + 1], x, y)) marks[++i] = along
  }
}
function near(leg, x, y) {
  const [lx, ly] = [leg.x + Math.cos(leg.heading) * 0.6, leg.y + Math.sin(leg.heading) * 0.6]
  return Math.hypot(lx - x, ly - y) < 0.03
}
marks.push(lineEnd)

/**
 * The rover `time` seconds into the whole run. move: its place in the list of
 * moves. head: how much of the line is lit; on the way home it goes out again.
 */
export function at(time) {
  if (time <= outTime) {
    const pose = poseAt(out, time)
    const { index, done } = pose
    return { ...pose, move: index, home: false, head: mark(index, done) }
  }
  const pose = poseAt(back, time - outTime)
  const move = out.length - 1 - pose.index
  return { ...pose, move, home: true, head: mark(move, 1 - pose.done) }
}
const mark = (i, share) => marks[i] + (marks[i + 1] - marks[i]) * clamp(share)

/** Keeps the wheels turning by as much as the rover moves. */
export function wheels() {
  let last
  const turned = [0, 0]
  return pose => {
    if (last) roll(last, pose).forEach((step, i) => (turned[i] = (turned[i] + step) % (Math.PI * 2)))
    last = pose
    return turned
  }
}

export { moves }

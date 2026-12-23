// A run: a list of moves, the same moves undone, and the line of light it leaves.
import moves from '../../content/route.json'
import { clamp, legs, poseAt, reverse, roll, seconds } from '../../lib/run.js'

const HOME = { x: 0, y: 0, heading: 0 }

/**
 * The line of light, from the moves out: x, y, distance and brightness. As in a
 * long exposure, it is brighter near the corners, where the rover goes slowly.
 */
function light(out) {
  const points = []
  let along = 0
  for (const { kind, x, y, heading, length } of out) {
    if (kind !== 'drive' || !length) continue
    const far = Math.abs(length)
    const ends = [0, 0.15, 0.35, 0.65, 1.1, 1.8, 3].filter(d => d < far / 2)
    for (const d of [...ends, far / 2, ...ends.map(d => far - d).reverse()]) {
      if (points.length && !d) continue // where the last move ended
      const gone = Math.sign(length) * d
      const slow = 0.85 + 1.4 * Math.exp(-Math.min(d, far - d) / 0.8)
      points.push([x + Math.cos(heading) * gone, y + Math.sin(heading) * gone, along + d, slow])
    }
    along += far
  }
  return points
}

export function journey(moves) {
  const out = legs(moves)
  const outTime = moves.length ? seconds(out) : 0
  const end = moves.length ? poseAt(out, outTime) : HOME
  const back = legs(reverse(moves), end)
  const total = moves.length ? outTime + seconds(back) : 0

  // How far along the line each move starts.
  const marks = [0]
  for (const { length = 0 } of out) marks.push(marks.at(-1) + Math.abs(length))
  const mark = (i, share) => marks[i] + (marks[i + 1] - marks[i]) * clamp(share)

  /**
   * The rover `time` seconds into the run. move: its place in the list of moves.
   * head: how much of the line is lit; on the way home it goes out again.
   */
  function at(time) {
    if (!moves.length) return { ...HOME, move: -1, home: true, head: 0 }
    if (time <= outTime) {
      const pose = poseAt(out, time)
      return { ...pose, move: pose.index, home: false, head: mark(pose.index, pose.done) }
    }
    const pose = poseAt(back, time - outTime)
    const move = out.length - 1 - pose.index
    return { ...pose, move, home: true, head: mark(move, 1 - pose.done) }
  }
  return { moves, line: light(out), lineEnd: marks.at(-1), end, outTime, total, at }
}

/** The run of the real program. */
export const route = journey(moves)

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

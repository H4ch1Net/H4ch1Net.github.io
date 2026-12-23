// One full run of the rover. This part is a plain drawing of the planned route;
// client/scene/viewer.js puts the live scene and its controls on top.
import moves from '../content/route.json'
import { corners, legs, reverse } from '../lib/run.js'

const TILE = 6 // 60 cm, in the units of lib/run.js
const FIELD = { west: -2.2, south: -2.2, east: 38.7, north: 17.2 }

const range = to => Array.from({ length: to / TILE + 1 }, (_, i) => i * TILE)
const both = [...legs(moves), ...legs(reverse(moves))]

// The zone is as in jarvis.py: the upper half of tiles 3 and 4.
const ZONE = { x: 12.5, y: 14.3, width: 11, height: 2.3 }
const LABELS = [
  ['Start', 0, -1.1],
  ['Obstacle zone', 18, 15.45],
]

/** Placed by client/scene/live.js. */
export const FieldLabels = () => (
  <div className="field" aria-hidden="true">
    {LABELS.map(([text, x, y]) => (
      <span key={text} data-at={`${x} ${y}`}>
        {text}
      </span>
    ))}
  </div>
)

export function RouteViewer() {
  const { west, south, east, north } = FIELD
  const grid = [...range(36).map(x => `M${x} ${south}V${north}`), ...range(12).map(y => `M${west} ${y}H${east}`)]
  return (
    <figure className="run" data-run="">
      <div className="run__frame">
        <svg
          viewBox="-4 -19.4 44.7 24"
          role="img"
          aria-label="The field from above: six long lanes from bottom to top, with a detour in the last one."
        >
          <g transform="scale(1 -1)" fill="none">
            <path className="run__tiles" d={grid.join('')} />
            <rect className="run__tape" x={west} y={south} width={east - west} height={north - south} />
            <rect className="run__zone" {...ZONE} />
            <path className="run__line" d={`M${corners(moves).join('L')}`} />
          </g>
          {LABELS.map(([text, x, y]) => (
            <text key={text} x={x} y={-y} dy="0.35">
              {text}
            </text>
          ))}
        </svg>
        <canvas aria-hidden="true"></canvas>
        <FieldLabels />
      </div>
      <div className="run__controls" hidden>
        <button className="run__play" type="button">
          Pause
        </button>
        <div className="run__time">
          <div className="run__moves" aria-hidden="true">
            {both.map((leg, i) => (
              <span key={i} data-seconds={leg.seconds} />
            ))}
          </div>
          <input type="range" min="0" max="1000" step="1" defaultValue="0" aria-label="Place in the run" />
        </div>
        <output className="run__now" aria-live="off"></output>
        <button className="run__view" type="button" aria-pressed="false">
          Whole field
        </button>
      </div>
      <figcaption>
        The planned route, played from the moves the program saves in the simulator. This is an animation, not a
        recording.
      </figcaption>
    </figure>
  )
}

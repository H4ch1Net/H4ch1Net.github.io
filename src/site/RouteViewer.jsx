// One full run of the rover. This part is a plain drawing of the planned route;
// client/scene/viewer.js puts the live scene and its controls on top.
import moves from '../content/route.json'
import { corners, legs, reverse } from '../lib/run.js'

const TILE = 6 // 60 cm, in the units of lib/run.js
const FIELD = { west: -2.2, south: -2.2, east: 38.7, north: 17.2 }

const range = to => Array.from({ length: to / TILE + 1 }, (_, i) => i * TILE)
const both = [...legs(moves), ...legs(reverse(moves))]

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
            <path className="run__line" d={`M${corners(moves).join('L')}`} />
          </g>
        </svg>
        <canvas aria-hidden="true"></canvas>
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
        <output className="run__now"></output>
        <button className="run__view" type="button" aria-pressed="false">
          Whole field
        </button>
      </div>
      <figcaption>
        The planned route, played from the list of moves the program saves. This is an animation, not a recording.
      </figcaption>
    </figure>
  )
}

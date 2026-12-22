// The rover's field from above, in millimeters, with y pointing up. The route is
// recorded by art/trace.py; the plan and the field come from jarvis.py.
import route from '../content/route.json'

const TILE = 600
const FIELD = { west: -200, south: -200, east: 3850, north: 2300 }
const PLAN = 'M0 0H3600V300H0V600H3600V900H0V1200H3600V1500H2400V1200H1200V1500H0'

const range = (from, to) => Array.from({ length: (to - from) / TILE + 1 }, (_, i) => from + i * TILE)
const line = points => `M${points.map(p => p.join(' ')).join('L')}`

export function RouteMap({ alt }) {
  const { west, south, east, north } = FIELD
  const [homeX, homeY] = route.out[0]
  const [turnX, turnY] = route.back[0]
  return (
    <div className="map">
      <svg viewBox="-420 -2520 4490 2940" role="img" aria-label={alt}>
        <g transform="scale(1 -1)" fill="none">
          <path
            className="map__tiles"
            d={
              range(0, 3600)
                .map(x => `M${x} ${south}V${north}`)
                .join('') +
              range(0, 1800)
                .map(y => `M${west} ${y}H${east}`)
                .join('')
            }
          />
          <rect className="map__tape" x={west} y={south} width={east - west} height={north - south} />
          <path className="map__plan" d={PLAN} />
          <path className="map__out" d={line(route.out)} pathLength="1" />
          <path className="map__back" d={line(route.back)} pathLength="1" />
          <circle className="map__end" cx={homeX} cy={homeY} r="34" />
          <circle className="map__end" cx={turnX} cy={turnY} r="34" />
        </g>
      </svg>
      <ul className="map__key" aria-hidden="true">
        <li className="map__key-plan">Planned</li>
        <li className="map__key-out">Out</li>
        <li className="map__key-back">Back home</li>
      </ul>
    </div>
  )
}

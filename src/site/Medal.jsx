import { medalFile } from '../lib/medal.js'

// A badge. The picture is a still of what client/medals.js draws in its place.
export function Medal({ size, wait, ...medal }) {
  const { mark, ring, metal, shape } = medal
  return (
    <span
      className="medal"
      aria-hidden="true"
      data-mark={mark}
      data-ring={ring}
      data-metal={metal}
      data-shape={shape}
      data-wait={wait}
    >
      <img src={medalFile(medal)} width={size} height={size} alt="" decoding="async" />
    </span>
  )
}

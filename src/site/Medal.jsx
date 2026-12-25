import { medalFile } from '../lib/medal.js'

// A badge. The picture is a still of what client/medals.js draws in its place.
// Small ones leave out the words around the edge, which nobody could read.
export function Medal({ size, wait, ...whole }) {
  const medal = size > 200 ? whole : { ...whole, ring: undefined, mark: whole.mark.split('|').at(-1) }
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
      <img
        src={medalFile(medal)}
        width={size}
        height={size}
        alt=""
        loading={wait === undefined ? undefined : 'lazy'}
        decoding="async"
      />
    </span>
  )
}

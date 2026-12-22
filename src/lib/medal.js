/** The still for a badge, made by scripts/make-medals.js. */
export const medalFile = ({ mark, ring, metal, shape }) => {
  const name = [metal, shape, mark.replace('|', '-').replace('%', ''), ring && 'ring'].filter(Boolean).join('-')
  return `/medals/${name.toLowerCase()}.webp`
}

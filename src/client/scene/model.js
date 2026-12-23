// Reads rover.bin, written by art/web.py.
import file from './rover.bin?url'

async function unpack(response) {
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}

export async function loadRover(gl, attribute) {
  const response = await fetch(file)
  if (!response.ok) throw new Error(`rover.bin: ${response.status}`)
  const data = await unpack(response)
  const bytes = new Uint8Array(data)
  const end = bytes.indexOf(10)
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)))
  let at = end + 1
  const take = (Type, count) => {
    const size = count * Type.BYTES_PER_ELEMENT
    const part = new Type(data.slice(at, at + size))
    at += size
    return part
  }

  const meshes = head.meshes.map(({ group, paint, corners, triangles }) => {
    // Eight bytes of position, then the normal and how open the corner is.
    const packed = new ArrayBuffer(corners * 12)
    const [spots, small] = [new Int16Array(packed), new Int8Array(packed)]
    for (let axis = 0; axis < 3; axis++) {
      const steps = take(Int16Array, corners)
      for (let i = 0, value = 0; i < corners; i++) spots[i * 6 + axis] = value += steps[i]
    }
    for (let axis = 0; axis < 3; axis++) {
      const normal = take(Int8Array, corners)
      for (let i = 0; i < corners; i++) small[i * 12 + 8 + axis] = normal[i]
    }
    const open = take(Uint8Array, corners)
    const raw = new Uint8Array(packed)
    for (let i = 0; i < corners; i++) raw[i * 12 + 11] = open[i]
    const order = take(Int32Array, triangles * 3)
    for (let i = 1; i < order.length; i++) order[i] += order[i - 1]

    const array = gl.createVertexArray()
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW)
    for (const [name, size, type, scaled, offset] of [
      ['spot', 3, gl.SHORT, false, 0],
      ['normal', 3, gl.BYTE, true, 8],
      ['open', 1, gl.UNSIGNED_BYTE, true, 11],
    ]) {
      gl.enableVertexAttribArray(attribute(name))
      gl.vertexAttribPointer(attribute(name), size, type, scaled, 12, offset)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(order), gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    return { group, array, count: order.length, ...head.paints[paint] }
  })
  const [points, reach] = head.shade
  return { meshes, step: head.step, shade: { points, reach: reach / 100, data: take(Uint8Array, points * points) } }
}

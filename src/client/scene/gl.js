// The small amount of matrix and WebGL plumbing the scene needs. Matrices are
// column-major arrays of 16, and z points up.

export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k)
export const sub = (a, b) => a.map((v, i) => v - b[i])
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = a => {
  const length = Math.hypot(...a) || 1
  return a.map(v => v / length)
}
export const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t)

export function multiply(a, b) {
  const out = new Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      out[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]
  return out
}

export function lookAt(eye, target) {
  const back = unit(sub(eye, target))
  const right = unit(cross([0, 0, 1], back))
  const up = cross(back, right)
  // prettier-ignore
  return [
    right[0], up[0], back[0], 0,
    right[1], up[1], back[1], 0,
    right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
  ]
}

/** What a lens sees. `shift` moves the middle of the picture. */
export function project(lens, aspect, [shiftX, shiftY], near = 0.5, far = 260) {
  // prettier-ignore
  return [
    lens / aspect, 0, 0, 0,
    0, lens, 0, 0,
    -shiftX, -shiftY, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ]
}

/** Move to x, y and turn by `heading`, or roll a wheel about its axle. */
export function place(x, y, heading, size = 1) {
  const [c, s] = [Math.cos(heading) * size, Math.sin(heading) * size]
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, size, 0, x, y, 0, 1]
}
export function axle(height, angle) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, -height * s, 0, height - height * c, 1]
}

export function program(gl, vertex, fragment) {
  const made = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n${source}`)
    gl.compileShader(shader)
    gl.attachShader(made, shader)
  }
  gl.linkProgram(made)
  const places = {}
  return {
    // Checked late, so the driver can compile every program at the same time.
    check() {
      if (gl.getProgramParameter(made, gl.LINK_STATUS)) return
      const logs = gl.getAttachedShaders(made).map(s => gl.getShaderInfoLog(s))
      throw new Error(logs.join('\n') || gl.getProgramInfoLog(made))
    },
    is: status => gl.getProgramParameter(made, status),
    attribute: name => gl.getAttribLocation(made, name),
    use(values) {
      gl.useProgram(made)
      this.set(values)
    },
    set(values) {
      for (const [name, value] of Object.entries(values)) {
        const at = (places[name] ??= gl.getUniformLocation(made, name))
        if (!at) continue
        if (Number.isInteger(value) && name.endsWith('Map')) gl.uniform1i(at, value)
        else if (typeof value === 'number') gl.uniform1f(at, value)
        else if (value.length === 16) gl.uniformMatrix4fv(at, false, value)
        else gl[`uniform${name.endsWith(']') ? 3 : value.length}fv`](at, value)
      }
    },
  }
}

/** Waits until the driver has compiled every program, without holding up the page. */
export async function ready(gl, programs) {
  const { COMPLETION_STATUS_KHR: done } = gl.getExtension('KHR_parallel_shader_compile') ?? {}
  while (done && !programs.every(p => p.is(done))) await new Promise(requestAnimationFrame)
  programs.forEach(p => p.check())
}

/** From numbers (width, height, data) or from a picture. */
export function texture(gl, options) {
  const { image, width, height, data = null, inside = gl.RGBA8, format = gl.RGBA, type = gl.UNSIGNED_BYTE } = options
  const { wrap = gl.CLAMP_TO_EDGE, min = gl.LINEAR, mag = gl.LINEAR } = options
  const made = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, made)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  if (image) gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, type, image)
  else gl.texImage2D(gl.TEXTURE_2D, 0, inside, width, height, 0, format, type, data)
  for (const [key, value] of [
    [gl.TEXTURE_WRAP_S, wrap],
    [gl.TEXTURE_WRAP_T, wrap],
    [gl.TEXTURE_MIN_FILTER, min],
    [gl.TEXTURE_MAG_FILTER, mag],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value)
  return made
}

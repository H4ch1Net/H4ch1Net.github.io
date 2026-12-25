// The live scene: the rover on its field, drawn with WebGL2 and no library.
// createScene() resolves once everything is ready; draw(state) then draws one
// frame. art/route.py is the same scene as a Blender render.
import { add, axle, cross, lookAt, mix, multiply, place, program, project, ready, sub, texture, unit } from './gl.js'
import { loadRover } from './model.js'
import * as source from './shaders.js'

const TAPE = [-2.2, -2.2, 38.7, 17.2]
const ZONE = [12.5, 14.3, 23.5, 16.6] // jarvis.py: tiles 3 and 4, upper half
const GREEN = [0.004, 0.8, 0.2]
const GLOW = { west: -6, south: -6, width: 48, height: 28, scale: 16 } // the glow map

// As in art/route.py, seen from the camera of the main picture: past the
// subject, to its left, above it; then width, height, power and color.
const LAMPS = [
  [[26, 1, 9], [14, 4], 2.9, [0.8, 0.9, 1]],
  [[-3.5, 9.5, 6], [4, 5], 14, [1, 0.95, 0.88]],
  [[-6.5, -7.5, 7], [6, 6], 1.3, [0.92, 0.96, 1]],
]
// Where the second one goes when the camera looks down, so that the brightest part
// of the floor stays under the rover.
const OVERHEAD = [-0.5, 1.2, 8]
const PAST = unit([7.6, -3.6, 0])

function lampsAround(focus, overhead) {
  const left = [-PAST[1], PAST[0], 0]
  const all = { at: [], right: [], up: [], ahead: [], color: [], size: [] }
  for (const [i, [spot, [w, h], power, color]] of LAMPS.entries()) {
    const [past, aside, above] = i === 1 ? mix(spot, OVERHEAD, overhead) : spot
    const at = add(add(add(focus, PAST, past), left, aside), [0, 0, above])
    const ahead = unit(sub(focus, at))
    const right = unit(cross(ahead, [0, 0, 1]))
    all.at.push(...at)
    all.right.push(...right)
    all.up.push(...cross(right, ahead))
    all.ahead.push(...ahead)
    all.color.push(...color.map(c => c * power))
    all.size.push(w / 2, h / 2, 0)
  }
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [`lamp${k[0].toUpperCase()}${k.slice(1)}[0]`, v]))
}

/** A ribbon along the line. `way` is its direction, longer where it turns a corner. */
function lineMesh(gl, points, attribute) {
  const data = []
  const order = []
  let rows = 0
  const row = (p, way) => {
    for (const side of [-1, 0, 1]) data.push(...p, ...way, side)
    if (rows++) for (const k of [0, 1]) order.push(...[-3, -2, 0, -2, 1, 0].map(o => (rows - 1) * 3 + k + o))
  }
  const toward = (a, b) => a && b && unit([b[0] - a[0], b[1] - a[1]])
  points.forEach((p, i) => {
    const [before, after] = [toward(points[i - 1], p), toward(p, points[i + 1])]
    const [a, b] = [before ?? after, after ?? before]
    if (a[0] * b[0] + a[1] * b[1] < -0.5) return (row(p, a), row(p, b)) // straight back
    const way = unit([a[0] + b[0], a[1] + b[1]])
    const longer = 1 / (way[0] * a[0] + way[1] * a[1])
    row(
      p,
      way.map(v => v * longer)
    )
  })
  const array = gl.createVertexArray()
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  gl.bindVertexArray(array)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0])
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(attribute('place_'))
  gl.vertexAttribPointer(attribute('place_'), 4, gl.FLOAT, false, 28, 0)
  gl.enableVertexAttribArray(attribute('way'))
  gl.vertexAttribPointer(attribute('way'), 3, gl.FLOAT, false, 28, 16)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1])
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(order), gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return {
    array,
    count: order.length,
    remove() {
      gl.deleteVertexArray(array)
      buffers.forEach(b => gl.deleteBuffer(b))
    },
  }
}

/** For every spot of the field: how far the line is, and which part of it. */
function glowMap(points) {
  const { west, south, width, height, scale } = GLOW
  const [w, h] = [width * scale, height * scale]
  const data = new Float32Array(w * h * 4)
  for (let i = 0; i < data.length; i += 4) data[i] = 9
  const REACH = 2.4
  for (let i = 1; i < points.length; i++) {
    const [ax, ay, from, slowA] = points[i - 1]
    const [bx, by, to, slowB] = points[i]
    const [dx, dy] = [bx - ax, by - ay]
    const length2 = dx * dx + dy * dy
    const span = (a, b, start, size) => [
      Math.max(0, Math.floor((Math.min(a, b) - REACH - start) * scale)),
      Math.min(size - 1, Math.ceil((Math.max(a, b) + REACH - start) * scale)),
    ]
    const [x0, x1] = span(ax, bx, west, w)
    const [y0, y1] = span(ay, by, south, h)
    for (let y = y0; y <= y1; y++) {
      const py = south + (y + 0.5) / scale
      for (let x = x0; x <= x1; x++) {
        const px = west + (x + 0.5) / scale
        const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length2))
        const far = Math.hypot(px - ax - dx * t, py - ay - dy * t)
        const at = (y * w + x) * 4
        if (far < data[at]) {
          data[at] = far
          data[at + 1] = from + (to - from) * t
          data[at + 2] = slowA + (slowB - slowA) * t
        }
      }
    }
  }
  return { width: w, height: h, data }
}

export async function createScene(canvas, points) {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true, // no graphics card: the photo is better
  })
  if (!gl) throw new Error('no fast WebGL2')

  const programs = {
    rover: program(gl, source.roverVertex, source.roverFragment),
    floor: program(gl, source.floorVertex, source.floorFragment),
    line: program(gl, source.lineVertex, source.lineFragment),
    concrete: program(gl, source.copyVertex, source.concreteFragment),
  }
  const model = await loadRover(gl, name => programs.rover.attribute(name))
  await ready(gl, Object.values(programs))

  // One square, used for the floor and for drawing the concrete.
  const square = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, square)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  const quad = name => {
    const array = gl.createVertexArray()
    gl.bindVertexArray(array)
    const at = programs[name].attribute('corner')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return array
  }
  const quads = { floor: quad('floor'), concrete: quad('concrete') }
  gl.bindBuffer(gl.ARRAY_BUFFER, null)

  let line = lineMesh(gl, points, name => programs.line.attribute(name))
  const maps = new WeakMap([[points, glowMap(points)]])
  const map = maps.get(points)
  const half = { inside: gl.RGBA16F, type: gl.FLOAT }
  const textures = [
    texture(gl, { ...map, ...half }),
    texture(gl, { ...map, ...half, min: gl.NEAREST, mag: gl.NEAREST }),
    texture(gl, { width: 1024, height: 1024, wrap: gl.REPEAT, min: gl.LINEAR_MIPMAP_LINEAR }),
    texture(gl, {
      width: model.shade.points,
      height: model.shade.points,
      data: model.shade.data,
      inside: gl.R8,
      format: gl.RED,
    }),
    gl.createTexture(),
  ]
  const [GLOW_MAP, ALONG_MAP, CONCRETE, SHADE, MIRROR] = textures.keys()

  const frame = gl.createFramebuffer()
  const attach = made => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  attach(textures[CONCRETE])
  gl.viewport(0, 0, 1024, 1024)
  programs.concrete.use({})
  gl.bindVertexArray(quads.concrete)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.bindTexture(gl.TEXTURE_2D, textures[CONCRETE])
  gl.generateMipmap(gl.TEXTURE_2D)
  const sharper = gl.getExtension('EXT_texture_filter_anisotropic')
  if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8)

  /** Draw another line from now on. */
  function setLine(points) {
    line.remove()
    line = lineMesh(gl, points, name => programs.line.attribute(name))
    if (!maps.has(points)) maps.set(points, glowMap(points))
    const { width, height, data } = maps.get(points)
    for (const i of [GLOW_MAP, ALONG_MAP]) {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, textures[i])
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, data)
    }
  }

  // The rover upside down, at half size, for the floor to mirror.
  const depth = gl.createRenderbuffer()
  let mirror = [0, 0]
  function resize(width, height) {
    canvas.width = width
    canvas.height = height
    mirror = [Math.max(1, width >> 1), Math.max(1, height >> 1)]
    gl.deleteTexture(textures[MIRROR])
    textures[MIRROR] = texture(gl, { width: mirror[0], height: mirror[1], min: gl.LINEAR_MIPMAP_LINEAR })
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    attach(textures[MIRROR])
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, ...mirror)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function bind() {
    textures.forEach((made, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, made)
    })
  }

  function drawRover(shared, view, { x, y, heading, wheels }, mirrored, eye) {
    const { rover } = programs
    rover.use({
      ...shared,
      eye: mirrored ? [eye[0], eye[1], -eye[2]] : eye,
      view,
      body: place(x, y, heading, 0.01),
      unit_: model.step,
      flip: mirrored ? -1 : 1,
      mirrored: mirrored ? 1 : 0,
    })
    gl.frontFace(mirrored ? gl.CW : gl.CCW)
    const parts = { body: axle(0, 0), 'left wheel': axle(28.5, wheels[0]), 'right wheel': axle(28.5, wheels[1]) }
    for (const mesh of model.meshes) {
      rover.set({ part: parts[mesh.group], color: mesh.color, rough: mesh.rough ?? 0.5, glow: mesh.glow ?? 0 })
      gl.bindVertexArray(mesh.array)
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0)
    }
  }

  /**
   * Draw one frame. camera: eye, target, lens (how strongly it magnifies) and
   * shift (where the target lands, from -1 to 1). head: how far along the line
   * the light has got. ghost: how bright the rest of it is. pulse: where a
   * brighter wave is. lamps: from 0, dark, to 1. sky: even light from above.
   * polish: how much the floor mirrors. chart: how much the floor is a map.
   * lift: how high above the floor the line is.
   */
  function draw({
    camera,
    rover,
    head,
    ghost,
    pulse,
    lamps,
    sky,
    polish,
    chart,
    fade,
    soften,
    width,
    sensor = 1,
    lift = 0.3,
    exposure = 1,
    overhead = 0,
  }) {
    const { eye, target, lens, shift } = camera
    const view = multiply(project(lens, canvas.width / canvas.height, shift), lookAt(eye, target))
    const { west, south } = GLOW
    const shared = {
      ...lampsAround([rover.x, rover.y, 0.7], overhead),
      eye,
      green: GREEN.map(v => v * 5.2),
      field: [west, south, 1 / GLOW.width, 1 / GLOW.height],
      glowMap: GLOW_MAP,
      alongMap: ALONG_MAP,
      head,
      ghost,
      pulse,
      exposure,
      lamps,
      sky,
      polish,
    }
    const focus = Math.hypot(...sub(eye, [rover.x, rover.y, 0.7]))

    bind()
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.viewport(0, 0, ...mirror)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    // Nothing may read the texture that is being drawn to.
    gl.activeTexture(gl.TEXTURE0 + MIRROR)
    gl.bindTexture(gl.TEXTURE_2D, null)
    drawRover(shared, view, rover, true, eye)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, textures[MIRROR])
    gl.generateMipmap(gl.TEXTURE_2D)

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    drawRover(shared, view, rover, false, eye)

    gl.frontFace(gl.CCW)
    programs.floor.use({
      ...shared,
      view,
      area: [-90, -90, 150, 130],
      concreteMap: CONCRETE,
      shadeMap: SHADE,
      mirrorMap: MIRROR,
      tape: TAPE,
      zone: ZONE,
      chart,
      rover: [rover.x, rover.y, Math.cos(rover.heading), Math.sin(rover.heading)],
      screen: [canvas.width, canvas.height],
      reach: model.shade.reach,
      fade,
      sensor,
    })
    gl.bindVertexArray(quads.floor)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // The line adds its light to what is behind it.
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.depthMask(false)
    gl.bindVertexArray(line.array)
    const { line: ribbon } = programs
    ribbon.use({
      ...shared,
      view,
      focus,
      soften,
      width: 0.03 * width,
      strength: 0.5,
      lift,
      lens,
      screen: [canvas.width, canvas.height],
    })
    gl.drawElements(gl.TRIANGLES, line.count, gl.UNSIGNED_INT, 0)
    gl.depthMask(true)
  }

  return { draw, resize, setLine }
}

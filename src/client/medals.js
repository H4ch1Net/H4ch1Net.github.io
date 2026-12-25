// The badges. Each one is a picture (public/medals/, made from this same code by
// scripts/make-medals.js); where WebGL2 works, a live drawing takes its place and
// the light moves with the pointer and the page.
import { program, texture } from './scene/gl.js'

const SHAPES = { round: 0, hex: 1, gem: 2 }
// Color of the metal, then of the raised parts. Dark ones are filled with enamel.
const METALS = {
  gold: [
    [1, 0.7, 0.28],
    [0.022, 0.011, 0.003],
  ],
  platinum: [
    [0.8, 0.84, 0.88],
    [0.03, 0.035, 0.045],
  ],
  bronze: [
    [0.86, 0.47, 0.25],
    [0.025, 0.009, 0.004],
  ],
  steel: [
    [0.13, 0.17, 0.25],
    [0.92, 0.95, 1],
  ],
  diamond: [
    [0.62, 0.86, 0.9],
    [1, 1, 1],
  ],
}

const VERTEX = `
in vec2 corner;
out vec2 p;
void main() {
  p = corner * 2. - 1.;
  gl_Position = vec4(p, 0., 1.);
}`

const FRAGMENT = `
in vec2 p;
uniform sampler2D drawingMap;
uniform vec3 metal, raised;
uniform vec2 light;
uniform float shape, ring, glint, middle;
out vec4 pixel;

const float PI = 3.14159265;

float fall(float low, float high, float x) { return 1. - smoothstep(low, high, x); }
float sides(vec2 q, float n, float turn) {
  float a = atan(q.y, q.x) + turn, step_ = 2. * PI / n;
  return cos(floor(0.5 + a / step_) * step_ - a) * length(q);
}
// From 0 in the middle to 1 at the edge.
float reach(vec2 q) {
  if (shape < 0.5) return length(q) / 0.96;
  if (shape < 1.5) {
    float sum = 0.;
    for (int i = 0; i < 6; i++) {
      float a = (float(i) + 0.5) * PI / 3.;
      sum += pow(max(dot(q, vec2(cos(a), sin(a))), 0.), 22.);
    }
    return pow(max(sum, 1e-12), 1. / 22.) / 0.85;
  }
  return sides(q, 8., PI / 8.) / 0.92;
}
float drawing(vec2 q) { return texture(drawingMap, q * 0.5 + 0.5).r; }
float text(vec2 q) {
  float e = max(0.0043, fwidth(p.x) * 0.7), sum = drawing(q) * 2.;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * PI / 3.;
    sum += drawing(q + e * vec2(cos(a), sin(a)));
  }
  return sum / 8.;
}
float height(vec2 q) {
  float r = reach(q);
  float h = 0.05 * fall(0.955, 1., r) - 0.03 * fall(0.895, 0.915, r);
  if (ring > 0.5) h += 0.02 * fall(0.685, 0.7, r) - 0.036 * fall(0.655, 0.672, r);
  return h + 0.024 * text(q);
}

float hash(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float grain(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f));
}

// A dark studio: a wide lamp that moves, a cooler one across from it, a strip above.
vec3 studio(vec3 r, float rough) {
  vec3 key = normalize(vec3(light * 0.75, 0.72)), far = normalize(vec3(-light * 0.95, 0.42));
  float w = 0.05 + rough * 0.4;
  vec3 c = vec3(0.035, 0.038, 0.042) + 0.09 * smoothstep(-0.6, 1., r.y);
  c += vec3(1., 0.97, 0.92) * 2.3 * smoothstep(0.87 - w, 0.87 + w, dot(r, key));
  c += vec3(0.7, 0.85, 1.) * 0.75 * smoothstep(0.8 - w, 0.8 + w, dot(r, far));
  float strip = (r.y - 0.62 - light.y * 0.12) / (0.1 + rough * 0.5);
  c += vec3(0.9, 0.95, 1.) * 0.85 * exp(-strip * strip) * fall(0.3, 0.95, abs(r.x));
  return c;
}

void main() {
  float r = reach(p), edge = max(fwidth(r), 1e-4); // reach() is flat in the middle of a hexagon
  float cover = fall(1. - edge * 1.2, 1. + edge * 0.5, r);
  if (cover <= 0.) { pixel = vec4(0); return; }
  float e = max(0.0036, fwidth(p.x) * 0.8);
  vec3 n = normalize(vec3(
    height(p - vec2(e, 0)) - height(p + vec2(e, 0)),
    height(p - vec2(0, e)) - height(p + vec2(0, e)), 2. * e * 0.62));
  vec3 v = vec3(0, 0, 1);
  float up = smoothstep(0.35, 0.65, text(p));
  float far = length(p), turn = atan(p.y, p.x);
  vec3 c;

  if (shape < 1.5) {
    float dial = fall(0.88, 0.9, r) * (1. - up);
    if (ring > 0.5) dial *= fall(0.65, 0.66, r) + 0.0001;
    float band = ring > 0.5 ? smoothstep(0.7, 0.715, r) * fall(0.885, 0.9, r) * (1. - up) : 0.;
    vec3 mirror = studio(reflect(-v, n), 0.16);
    c = mirror * metal;
    // The dial is brushed outward from the middle, like the face of a watch: the
    // light spreads across the brushing and makes two bright wedges.
    vec2 out_ = p / max(far, 1e-3), across = vec2(-out_.y, out_.x);
    float lines = grain(turn * 230.) * 0.6 + grain(turn * 610. + 9.) * 0.4;
    vec3 sheen = vec3(0);
    for (int i = 0; i < 2; i++) {
      vec2 l = i == 0 ? light : -light.yx * vec2(0.8, 0.5);
      vec3 h = normalize(normalize(vec3(l * 0.95, 0.75)) + v);
      vec2 flat_ = h.xy / h.z;
      float a = dot(flat_, across) + (lines - 0.5) * 0.1, b = dot(flat_, out_) + (lines - 0.5) * 0.16;
      sheen += (i == 0 ? vec3(1.05, 1., 0.95) : vec3(0.3, 0.36, 0.42)) * exp(-a * a * 1.5 - b * b * 24.);
    }
    vec3 brushed = metal * (0.055 + sheen * 1.15 * (0.75 + 0.5 * lines));
    c = mix(c, brushed + c * 0.12, dial);
    c = mix(c, metal * (0.05 + 0.5 * studio(reflect(-v, normalize(n + vec3(0.02 * (grain(far * 900.) - 0.5) * out_, 0.))), 0.75)), band * 0.85);
    // The raised parts throw a small shadow.
    float shade = text(p + light * 0.016) * (1. - up);
    c *= 1. - 0.6 * shade;
    // Enamel, or polished metal that always catches some light.
    c = mix(c, raised * (raised.r > 0.5 ? 0.62 + 0.4 * mirror : vec3(1)) + mirror * (raised.r > 0.5 ? 0.1 : 0.006), up * 0.96);
  } else {
    // A cut stone: a flat table, two rows of facets around it, and what the
    // facets on its far side send back up through them.
    float table = sides(p, 8., PI / 8.) / 0.92;
    float s = PI / 4., k = floor(turn / s + 0.5) * s, k2 = (floor(turn / s) + 0.5) * s;
    float kite = sides(p, 8., 0.) / 0.92;
    vec2 dir = table > 0.93 || kite < 0.73 ? vec2(cos(k2), sin(k2)) : vec2(cos(k), sin(k));
    float slope = table < 0.6 ? 0. : kite < 0.73 ? 0.34 : table > 0.93 ? 0.95 : 0.62;
    vec3 f = normalize(vec3(dir * slope, 1.));
    if (up > 0.) f = normalize(mix(f, n, 0.7));
    c = min(studio(reflect(-v, f), 0.14) * 0.5, 0.85);
    for (int i = 0; i < 3; i++) {
      float bend = 1. / (2.2 + float(i) * 0.09);
      vec3 inside = refract(-v, f, bend);
      vec2 at = p + inside.xy * 0.9;
      float b = atan(at.y, at.x), t = PI / 8.;
      float b1 = (floor(b / t) + 0.5) * t, deep = length(at);
      vec3 g = normalize(vec3(cos(b1), sin(b1), 0.) * (deep < 0.42 ? -0.7 : -1.05) + vec3(0, 0, 1.));
      vec3 back = reflect(inside, g);
      back = reflect(back, normalize(vec3(-g.xy, 0.9)));
      c[i] += studio(vec3(back.xy, abs(back.z)), 0.3)[i] * metal[i] * 0.85 + 0.035;
    }
    c += vec3(0.0, 0.9, 0.5) * smoothstep(0.9, 1., r) * 0.32;
    c = mix(c, raised * (0.5 + 0.55 * studio(reflect(-v, normalize(vec3(n.xy, n.z))), 0.4)), up * 0.94);
    float under = table < 0.62 ? middle : 1.;
    c = mix(c * under, c, up);
  }

  // Light runs across once when the badge comes into view.
  float run = dot(p, normalize(vec2(1., 0.45))) - glint;
  c += (raised * 0.6 + 0.2) * exp(-run * run * 42.) * (0.35 + up * 0.8) * step(-1.9, glint);
  c = c * 1.06 / (0.72 + c * 0.55);
  c = pow(c, vec3(1. / 2.1));
  pixel = vec4(c, 1.) * cover;
}`

/** What stands out on the badge, white on black, SIZE pixels wide. */
function draw({ mark, ring, shape }, SIZE) {
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  const c = canvas.getContext('2d')
  const half = SIZE / 2
  c.fillRect(0, 0, SIZE, SIZE)
  c.translate(half, half)
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'

  const lines = mark.split('|')
  const pair = lines.length > 1
  const room = SIZE * (pair ? 0.5 : ring ? 0.54 : 0.6)
  const font = size => `700 ${size}px Archivo`
  lines.forEach((line, i) => {
    const small = pair && !i
    let size = SIZE * (ring || pair ? 0.28 : shape === 'gem' ? 0.36 : 0.44) * (small ? 0.4 : 1)
    c.font = font(size)
    size = Math.min(size, (size * room) / c.measureText(line).width)
    c.font = font(size)
    const tall = c.measureText('H').actualBoundingBoxAscent
    const shift = pair ? SIZE * (small ? -0.135 : 0.045) : 0
    c.fillText(line, 0, tall / 2 + shift)
  })

  if (ring) {
    // Words along the edge: the first ones over the top, the others below.
    const [above, below] = ring.split('|')
    const size = SIZE * 0.064
    c.font = `600 ${size}px Archivo`
    for (const [words, flip] of [
      [above, 1],
      [below, -1],
    ]) {
      if (!words) continue
      const radius = half * 0.96 * 0.8 + (flip > 0 ? -size * 0.35 : size * 0.35)
      const letters = [...words.toUpperCase()].map(l => [l, (c.measureText(l).width + size * 0.13) / radius])
      let turn = (-letters.reduce((sum, [, w]) => sum + w, 0) / 2) * flip
      for (const [letter, w] of letters) {
        turn += (w / 2) * flip
        c.save()
        c.rotate(turn)
        c.fillText(letter, 0, flip > 0 ? -radius : radius)
        c.restore()
        turn += (w / 2) * flip
      }
    }
  }
  return canvas
}

export async function startMedals(medals) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 1 // square from the start; it grows with the badges
  const gl = sheet.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    failIfMajorPerformanceCaveat: true, // too slow without a graphics chip
  })
  if (!gl) return
  await Promise.all([document.fonts.load('700 40px Archivo'), document.fonts.load('600 40px Archivo')])
  const paint = program(gl, VERTEX, FRAGMENT)
  paint.check()
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(paint.attribute('corner'))
  gl.vertexAttribPointer(paint.attribute('corner'), 2, gl.FLOAT, false, 0, 0)

  const all = medals.map(el => ({ el, ...el.dataset, seen: false, light: [-0.4, 0.7], since: -1 }))

  /** Done only when a badge is first seen: most visitors do not see them all. */
  function prepare(m) {
    const wide = m.el.clientWidth
    m.size = Math.round(wide * Math.min(devicePixelRatio, 2))
    // Small ones are drawn larger and scaled down, which keeps their edges clean.
    m.full = m.size * (wide > 120 ? 1 : devicePixelRatio < 2 ? 3 : 2)
    if (sheet.width < m.full) sheet.width = sheet.height = m.full
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    m.map = texture(gl, { image: draw(m, m.full > 560 ? 1024 : 512), min: gl.LINEAR_MIPMAP_LINEAR })
    gl.generateMipmap(gl.TEXTURE_2D)
    m.canvas = document.createElement('canvas')
    m.canvas.width = m.canvas.height = m.size
  }

  function render(m, glint) {
    gl.viewport(0, sheet.height - m.full, m.full, m.full)
    gl.bindTexture(gl.TEXTURE_2D, m.map)
    const [metal, raised] = METALS[m.metal]
    paint.use({
      drawingMap: 0,
      metal,
      raised,
      light: m.light,
      shape: SHAPES[m.shape],
      ring: m.ring ? 1 : 0,
      glint,
      // The middle of a stone is darker on the small ones, which have one mark, so
      // that it can be read.
      middle: m.mark.includes('|') ? 0.34 : 0.13,
    })
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    const flat = m.canvas.getContext('2d')
    flat.imageSmoothingQuality = 'high'
    flat.clearRect(0, 0, m.size, m.size)
    flat.drawImage(sheet, 0, 0, m.full, m.full, 0, 0, m.size, m.size)
  }

  const pointer = matchMedia('(hover: hover)').matches ? [innerWidth * 0.3, innerHeight * 0.3] : null
  let request = 0
  let last = 0

  function frame(now) {
    request = 0
    const passed = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    let busy = false
    for (const m of all) {
      if (!m.seen) continue
      if (m.since < 0) m.since = now + Number(m.wait ?? 0)
      const box = m.el.getBoundingClientRect()
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
      const goal = pointer
        ? [Math.tanh((pointer[0] - x) / 420), Math.tanh((y - pointer[1]) / 420)]
        : [Math.sin((y / innerHeight - 0.5) * 3.2) * 0.9, 0.75 - Math.abs(y / innerHeight - 0.5)]
      // Never straight on, where the light would lie flat across the whole face.
      const long = Math.hypot(...goal)
      if (long < 0.35) goal.forEach((v, i) => (goal[i] = long ? (v / long) * 0.35 : 0.25))
      const pull = 1 - Math.exp(-6 * passed)
      const move = goal.map((v, i) => (v - m.light[i]) * pull)
      m.light = m.light.map((v, i) => v + move[i])
      const glint = (now - m.since) / 420 - 1.7
      if (Math.hypot(...move) > 4e-4 || glint < 2.2) busy = true
      render(m, glint < 2 ? glint : -9)
    }
    if (busy) request = requestAnimationFrame(frame)
    else last = 0
  }
  const wake = () => (request ||= requestAnimationFrame(frame))

  const watcher = new IntersectionObserver(
    entries => {
      for (const { target, isIntersecting } of entries) {
        const m = all.find(({ el }) => el === target)
        m.seen = isIntersecting
        if (isIntersecting && !m.canvas) {
          prepare(m)
          render(m, -9)
          m.el.append(m.canvas)
        }
      }
      wake()
    },
    { threshold: 0.1 }
  )
  for (const { el } of all) watcher.observe(el)
  if (pointer)
    addEventListener(
      'pointermove',
      e => {
        pointer[0] = e.clientX
        pointer[1] = e.clientY
        wake()
      },
      { passive: true }
    )
  addEventListener('scroll', wake, { passive: true })

  // The stills are still there underneath.
  sheet.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(request)
    request = -1 // and never again
    watcher.disconnect()
    for (const m of all) m.canvas?.remove()
  })
}

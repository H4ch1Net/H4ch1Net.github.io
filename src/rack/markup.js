// Draws the rack as an SVG string. The build uses it to put a finished picture
// in the HTML, and the browser uses it again at the real width, so both always
// agree. Colors come from CSS classes (src/styles/rack.css).
import { PORT_COUNT } from './switch.js'
import { createRope, endAngle, settle, toPath } from './rope.js'

export const NARROW = 720 // below this width the labels stand upright

// Every coordinate for a rack `width` pixels wide.
export function layout(width, count) {
  const narrow = width < NARROW
  const g = narrow
    ? { width, narrow, height: 462, rail: 13, slack: 74, reach: 26 }
    : { width, narrow, height: 432, rail: 22, slack: 112, reach: 38 }
  g.floor = g.height - 16
  g.panel = narrow ? { x: 4, y: 8, w: width - 8, h: 148 } : { x: 6, y: 12, w: width - 12, h: 92 }
  g.unit = narrow ? { x: 4, y: 276, w: width - 8, h: 108 } : { x: 6, y: 236, w: width - 12, h: 124 }

  // Patch panel jacks, one per project.
  const pad = narrow ? 24 : 40
  const pitch = (width - pad * 2) / count
  const jw = narrow ? 24 : 34
  const jh = narrow ? 22 : 28
  g.jacks = Array.from({ length: count }, (_, i) => {
    const cx = pad + pitch * (i + 0.5)
    const y = g.panel.y + (narrow ? 114 : 52)
    return { cx, x: cx - jw / 2, y, w: jw, h: jh, pin: { x: cx, y: y + jh * 0.6 }, tape: Math.min(pitch - 10, 128) }
  })

  // Switch ports: odd numbers on top, even below, in banks of three columns.
  const cols = PORT_COUNT / 2
  const gap = narrow ? 2 : 5
  const bank = narrow ? 6 : 24
  const left = narrow ? 20 : width < 1000 ? 132 : 214
  const right = narrow ? 20 : width < 1000 ? 40 : 250
  const room = g.unit.w - left - right - gap * (cols - 1) - bank * 3
  const pw = Math.min(narrow ? 34 : 44, Math.floor((room / cols) * 10) / 10)
  const ph = narrow ? 27 : 34
  const top = g.unit.y + (narrow ? 32 : 22)
  g.ports = Array.from({ length: PORT_COUNT }, (_, i) => {
    const col = i >> 1
    const row = i % 2
    const x = g.unit.x + left + col * (pw + gap) + Math.floor(col / 3) * bank
    const y = top + row * (ph + 9)
    return { n: i + 1, row, x, y, w: pw, h: ph, cx: x + pw / 2, pin: { x: x + pw / 2, y: y + ph * 0.56 } }
  })
  g.portsEnd = g.ports.at(-1).x + pw
  g.flip = g.portsEnd + 220 > width // no room to the right for the spare cable
  return g
}

const f = n => Math.round(n * 10) / 10
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const rect = (x, y, w, h, cls, rx = 0) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${rx}"` : ''} class="${cls}"/>`

// The opening of an RJ45 jack, with the notch for the latch at the top
// (`up`) or bottom.
function opening(x, y, w, h, up) {
  const a = w * 0.26
  const b = h * 0.18
  const d = up
    ? `M${f(x)} ${f(y + b)}h${f(a)}v${f(-b)}h${f(w - 2 * a)}v${f(b)}h${f(a)}V${f(y + h)}H${f(x)}Z`
    : `M${f(x)} ${f(y)}h${f(w)}v${f(h - b)}h${f(-a)}v${f(b)}h${f(-(w - 2 * a))}v${f(-b)}H${f(x)}Z`
  return `<path d="${d}" class="hole"/>`
}

function rails(g) {
  const hole = (x, y) => rect(x, y, g.rail * 0.42, g.narrow ? 7 : 10, 'rail-hole', 1)
  let out = ''
  for (const x of [0, g.width - g.rail]) {
    out += rect(x, 0, g.rail, g.height, 'rail')
    for (let y = 8; y < g.height - 8; y += g.narrow ? 19 : 24) out += hole(x + g.rail * 0.29, y)
  }
  return out
}

function screws(box, rail) {
  const r = rail * 0.24
  let out = ''
  for (const x of [box.x + rail * 0.42, box.x + box.w - rail * 0.42])
    for (const y of [box.y + 14, box.y + box.h - 14])
      out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="screw"/><path d="M${f(x - r * 0.6)} ${f(y)}h${f(r * 1.2)}" class="screw-slot"/>`
  return out
}

function chassis(box) {
  return (
    rect(box.x + 3, box.y + 6, box.w, box.h, 'cast', 4) +
    rect(box.x, box.y, box.w, box.h, 'chassis', 4) +
    rect(box.x, box.y, box.w, 2, 'chassis-edge', 1)
  )
}

function patchPanel(g, cables) {
  let out = chassis(g.panel) + screws(g.panel, g.rail)
  g.jacks.forEach((j, i) => {
    const c = cables[i]
    const label = esc(c.label)
    const tape = g.narrow
      ? rect(j.cx - 12, g.panel.y + 10, 24, 94, 'tape', 1.5) +
        `<text class="tape-text" transform="translate(${f(j.cx + 4.8)} ${f(g.panel.y + 98)}) rotate(-90)">${label}</text>`
      : rect(j.cx - j.tape / 2, g.panel.y + 13, j.tape, 27, 'tape', 1.5) +
        `<text class="tape-text" x="${f(j.cx)}" y="${f(g.panel.y + 32)}" text-anchor="middle">${label}</text>`
    out +=
      rect(j.x - 3, j.y - 3, j.w + 6, j.h + 6, 'bezel', 2) +
      opening(j.x, j.y, j.w, j.h, false) +
      `<a href="${esc(c.href)}" class="label" aria-label="${esc(c.name)}: ${esc(c.kind)}">${tape}</a>`
  })
  return out
}

function port(g, p, led) {
  const up = p.row === 0
  const lamp = g.narrow ? { w: p.w * 0.34, h: 3.2 } : { w: 11, h: 4 }
  const ly = up ? p.y - lamp.h - 3 : p.y + p.h + 3
  let pins = ''
  for (let i = 0; i < 6; i++) {
    const x = p.x + p.w * (0.24 + i * 0.104)
    pins += `M${f(x)} ${f(up ? p.y + p.h - 7 : p.y + 2)}v5`
  }
  return (
    `<g class="port" data-port="${p.n}" data-led="${led}">` +
    rect(p.x - 1.5, p.y - 1.5, p.w + 3, p.h + 3, 'bezel', 2) +
    opening(p.x + 2, p.y + 1, p.w - 4, p.h - 2, up) +
    `<path d="${pins}" class="pins"/>` +
    rect(p.x + 1, ly, lamp.w, lamp.h, 'led', 1) +
    `<circle cx="${f(p.x + 1 + lamp.w / 2)}" cy="${f(ly + lamp.h / 2)}" r="${g.narrow ? 6 : 8}" class="led-glow"/>` +
    (g.narrow
      ? ''
      : `<text x="${f(p.x + p.w)}" y="${f(up ? p.y - 3.5 : p.y + p.h + 9.5)}" text-anchor="end" class="port-no">${p.n}</text>`) +
    '</g>'
  )
}

function switchUnit(g, cables) {
  const u = g.unit
  let out = chassis(u) + screws(u, g.rail)
  if (g.narrow) {
    out += `<text x="${u.x + 20}" y="${u.y + 18}" class="plate plate--sm">H4CH1.NET 24</text>`
    out += `<circle cx="${f(u.x + u.w - 24)}" cy="${u.y + 14}" r="3" class="led led--on"/>`
  } else {
    const x = u.x + g.rail + 14
    out += `<text x="${x}" y="${u.y + 38}" class="plate">H4CH1.NET</text>`
    if (g.width >= 1000) out += `<text x="${x}" y="${u.y + 56}" class="plate-sub">24-port access switch</text>`
    ;['SYST', 'STAT', 'PoE'].forEach((t, i) => {
      const y = u.y + 78 + i * 14
      out += `<circle cx="${x + 4}" cy="${y - 3.5}" r="2.8" class="led ${i < 2 ? 'led--on' : ''}"/><text x="${x + 13}" y="${y}" class="port-no">${t}</text>`
    })
  }
  const patched = new Set(cables.map(c => c.port))
  out += g.ports.map(p => port(g, p, patched.has(p.n) ? 'green' : 'off')).join('')
  // Uplink cages and vents fill the right side on wide screens.
  if (!g.narrow && g.width >= 1000) {
    const x = g.portsEnd + 30
    for (let i = 0; i < 2; i++) {
      for (let r = 0; r < 2; r++) {
        const cx = x + i * 46
        const cy = g.ports[r].y + 5
        out += rect(cx, cy, 40, 24, 'bezel', 2) + rect(cx + 3, cy + 3, 34, 18, 'cage', 1)
      }
    }
    let vents = ''
    for (let vx = x + 114; vx < u.x + u.w - g.rail - 12; vx += 9)
      for (let vy = u.y + 26; vy < u.y + u.h - 20; vy += 9) vents += `M${f(vx)} ${f(vy)}h.01`
    out += `<path d="${vents}" class="vents"/>`
  }
  return out
}

// A cable is one path drawn four times: shadow, edge, body, highlight.
function cable(c, path) {
  return (
    `<g class="cable c-${c.id}" data-cable="${c.id}">` +
    ['shadow', 'edge', 'body', 'shine'].map(k => `<path class="cable-${k}" d="${path}"/>`).join('') +
    '</g>'
  )
}

// The plug on the end of a cable, drawn around (0, 0) pointing up.
export function plug(c, { label, end = 'port', seated = true, narrow }) {
  const s = narrow ? 0.78 : 1
  return (
    `<g class="plug c-${c.id}" data-plug="${c.id}" data-end="${end}" data-seated="${seated}"` +
    (label ? ` role="button" tabindex="0" aria-label="${esc(label)}"` : '') +
    `>` +
    (label ? `<circle r="${narrow ? 20 : 24}" class="grab"/>` : '') +
    `<g transform="scale(${s})">` +
    `<g class="plug-head">${rect(-11, -27, 22, 20, 'rj45', 2)}<path d="M-7.5 -26v7M-4.5 -26v7M-1.5 -26v7M1.5 -26v7M4.5 -26v7M7.5 -26v7" class="rj45-pins"/></g>` +
    `<path d="M-12 -10h24l-2 20q-1 6 -5 7h-10q-4 -1 -5 -7z" class="boot"/>` +
    `<path d="M-7 1h14M-6 6h12M-5 11h10" class="boot-ribs"/>` +
    `</g></g>`
  )
}

const move = (el, x, y, angle = 0) =>
  el.replace('<g ', `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})" `)

export const TAG = 'do not plug in'

export function tag(g) {
  const w = 104
  return (
    `<g class="tag"><path d="M0 0L${g.flip ? -10 : 12} 12" class="tag-string"/>` +
    `<g transform="translate(${g.flip ? -w - 8 : 10} 6)">${rect(0, 0, w, 25, 'tag-paper', 2)}` +
    `<text x="${w / 2}" y="17" text-anchor="middle" class="tag-text">${TAG}</text></g></g>`
  )
}

// The whole rack. Project cables run from the panel to their ports; the spare
// one is patched into the last port at one end and hangs loose at the other.
export function rackSvg(width, cables, spare) {
  const g = layout(width, cables.length)
  let runs = ''
  let plugs = ''
  cables.forEach((c, i) => {
    const jack = g.jacks[i]
    const p = g.ports[c.port - 1]
    const rope = settle(createRope(jack.pin, p.pin, g.slack), g.floor)
    runs += cable(c, toPath(rope))
    plugs += move(plug(c, { end: 'jack', narrow: g.narrow }), jack.pin.x, jack.pin.y)
    plugs += move(plug(c, { label: `${c.name}, port ${c.port}. Unplug`, narrow: g.narrow }), p.pin.x, p.pin.y)
  })
  const p = g.ports[spare.port - 1]
  const rope = spareRope(g, p)
  const end = rope.points.at(-1)
  runs += cable(spare, toPath(settle(rope, g.floor)))
  plugs += move(plug(spare, { end: 'fixed', narrow: g.narrow }), p.pin.x, p.pin.y)
  plugs += move(
    plug(spare, { label: `Spare cable, loose end. Tagged: ${TAG}`, end: 'farPort', seated: false, narrow: g.narrow }),
    end.x,
    end.y,
    endAngle(rope)
  )
  const mid = rope.points[TAG_POINT]
  plugs += `<g data-tag transform="translate(${f(mid.x)} ${f(mid.y)})">${tag(g)}</g>`
  return (
    `<svg class="rack-svg" viewBox="0 0 ${f(width)} ${g.height}" width="${f(width)}" height="${g.height}" role="group" aria-label="A rack with a patch panel and a 24-port switch. Each cable is a project.">` +
    `<g aria-hidden="true">${rails(g)}</g>` +
    `<g>${patchPanel(g, cables)}</g>` +
    `<g aria-hidden="true">${switchUnit(g, cables)}</g>` +
    `<g aria-hidden="true" class="runs">${runs}</g>` +
    `<g class="plugs">${plugs}</g></svg>`
  )
}

// Which rope point the tag is tied to, counted from the plug in the switch.
export const TAG_POINT = 4

export function spareRope(g, p) {
  const end = { x: p.pin.x + (g.narrow ? -46 : g.flip ? -118 : 118), y: g.floor - 26 }
  const rope = createRope(p.pin, end, g.narrow ? 26 : 34)
  rope.b = null
  return rope
}

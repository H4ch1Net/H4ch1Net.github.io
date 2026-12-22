// Brings the rack to life: cable physics, dragging, keyboard, and the console.
import { Switch } from './switch.js'
import { WIDE, complete, createSession, prompt, run } from './ios.js'
import { POINTS, createRope, endAngle, setLength, settle, step, toPath } from './rope.js'
import { TAG_POINT, layout, rackSvg, spareRope } from './markup.js'

const REST = 0.06 // below this much movement a cable counts as still

export function startRack(root, { cables, spare, info }) {
  const holder = root.querySelector('[data-rack]')
  const caption = root.querySelector('[data-caption]')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const clock = () => performance.now()
  const term = startConsole(root)

  let g, svg, ropes, sw, session
  let drag = null
  let frame = 0
  let visible = true

  function reset() {
    sw = new Switch([...cables, { ...spare, loop: true, farPort: null }], { now: clock, onEvent })
    session = createSession(sw, info)
    term.attach(session, reload)
  }

  function reload() {
    reset()
    draw(true)
    say('Every cable is back where it started.')
  }

  /* Drawing ---------------------------------------------------------- */

  function draw(drop) {
    const width = Math.round(holder.clientWidth)
    holder.innerHTML = rackSvg(width, cables, spare)
    svg = holder.firstElementChild
    svg.dataset.live = ''
    g = layout(width, cables.length)
    ropes = new Map()
    cables.forEach((c, i) => {
      const n = sw.cable(c.id).port
      const a = g.jacks[i].pin
      const b = n ? g.ports[n - 1].pin : { x: a.x, y: g.floor - 40 }
      // After a reload the cables start nearly taut and drop into place.
      const rope = createRope(a, b, drop && !calm.matches ? 8 : g.slack)
      setLength(rope, g.slack)
      if (!n) rope.b = null
      ropes.set(c.id, rope)
    })
    const s = sw.cable(spare.id)
    const rope = spareRope(g, g.ports[spare.port - 1])
    if (s.farPort) {
      rope.b = g.ports[s.farPort - 1].pin
      setLength(rope, g.slack)
    }
    ropes.set(spare.id, rope)
    for (const [id, r] of ropes) {
      if (!drop || calm.matches) settle(r, g.floor)
      place(id, r)
    }
    svg.addEventListener('pointerdown', onDown)
    // CSS touch-action has no effect on SVG groups, so this is what stops a
    // drag that starts on a plug from scrolling the page.
    svg.addEventListener('touchstart', keepStill, { passive: false })
    svg.addEventListener('keydown', onKey)
    leds()
    wake()
  }

  function parts(id) {
    const rope = ropes.get(id)
    rope.el ??= {
      paths: svg.querySelectorAll(`[data-cable="${id}"] path`),
      plug: svg.querySelector(`[data-plug="${id}"][role="button"]`),
      tag: id === spare.id && svg.querySelector('[data-tag]'),
    }
    return rope.el
  }

  function place(id, rope) {
    const el = parts(id)
    const d = toPath(rope)
    for (const p of el.paths) p.setAttribute('d', d)
    const end = rope.points[POINTS - 1]
    const seated = Boolean(sw.cable(id)[el.plug.dataset.end])
    // A loose plug points away from its own cable; a seated one sits square.
    const angle = seated ? 0 : endAngle(rope)
    el.plug.setAttribute('transform', `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${angle.toFixed(1)})`)
    el.plug.dataset.seated = seated
    if (el.tag) {
      const m = rope.points[TAG_POINT]
      el.tag.setAttribute('transform', `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`)
    }
  }

  function leds() {
    for (const el of svg.querySelectorAll('.port')) el.dataset.led = sw.led(Number(el.dataset.port))
    for (const c of [...cables, spare]) {
      const el = parts(c.id).plug
      const n = sw.cable(c.id)[el.dataset.end]
      const what = c === spare ? 'Spare cable, loose end. Tagged: do not plug in' : c.name
      el.setAttribute('aria-label', n ? `${what}, port ${n}. Unplug` : `${what}, unplugged. Plug in`)
    }
  }

  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(tick)
  }

  function tick() {
    frame = 0
    let busy = sw.tick()
    for (const [id, rope] of ropes) {
      const held = drag?.id === id
      if (!held && rope.energy < REST) continue
      if (calm.matches && !held) settle(rope, g.floor)
      else step(rope, g.floor)
      place(id, rope)
      if (held || rope.energy >= REST) busy = true
    }
    if (busy) wake()
  }

  /* Moving cables ---------------------------------------------------- */

  const home = id => (id === spare.id ? null : cables.find(c => c.id === id).port)

  function detach(id, end) {
    if (sw.cable(id)[end]) sw.unplug(id, end)
  }

  function attach(id, end, n) {
    const rope = ropes.get(id)
    if (!sw.plug(id, n, end)) return false
    rope.b = g.ports[n - 1].pin
    setLength(rope, g.slack)
    rope.energy = Infinity
    leds()
    wake()
    return true
  }

  function drop(id) {
    const rope = ropes.get(id)
    rope.b = null
    rope.energy = Infinity
    leds()
    wake()
  }

  function freePort(x, y, within) {
    let best = null
    let distance = within
    for (const p of g.ports) {
      if (sw.port(p.n).cable) continue
      const d = Math.hypot(p.cx - x, p.y + p.h / 2 - y)
      if (d < distance) [best, distance] = [p, d]
    }
    return best
  }

  // Enter, Space or a tap: pull the plug, or put it back.
  function toggle(id, end) {
    if (sw.cable(id)[end]) {
      detach(id, end)
      drop(id)
      return
    }
    const back = home(id)
    const last = ropes.get(id).points[POINTS - 1]
    const n = back && !sw.port(back).cable ? back : freePort(last.x, last.y, Infinity)?.n
    if (n) attach(id, end, n)
  }

  function onKey(e) {
    const el = e.target.closest?.('[role="button"]')
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    toggle(el.dataset.plug, el.dataset.end)
  }

  function point(e) {
    const box = svg.getBoundingClientRect()
    return { x: ((e.clientX - box.left) * g.width) / box.width, y: ((e.clientY - box.top) * g.height) / box.height }
  }

  function keepStill(e) {
    if (e.target.closest('[role="button"]')) e.preventDefault()
  }

  function onDown(e) {
    const el = e.target.closest('[role="button"]')
    if (!el || e.button !== 0 || drag) return
    e.preventDefault()
    el.focus({ preventScroll: true, focusVisible: false })
    const start = point(e)
    drag = { pointer: e.pointerId, id: el.dataset.plug, end: el.dataset.end, el, start, moved: false }
    el.setPointerCapture(e.pointerId)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
  }

  function onMove(e) {
    if (e.pointerId !== drag?.pointer) return
    const at = point(e)
    if (!drag.moved) {
      if (Math.hypot(at.x - drag.start.x, at.y - drag.start.y) < 5) return
      drag.moved = true
      detach(drag.id, drag.end)
      leds()
      root.classList.add('is-dragging')
    }
    const rope = ropes.get(drag.id)
    rope.b = { x: Math.max(8, Math.min(g.width - 8, at.x)), y: Math.max(8, Math.min(g.floor, at.y)) }
    // Pay out more cable when it is pulled further than it reaches.
    const need = Math.hypot(rope.b.x - rope.a.x, rope.b.y - rope.a.y) * 1.03
    rope.segment = Math.max(rope.segment, need / (POINTS - 1))
    const near = freePort(rope.b.x, rope.b.y, g.reach)
    if (near?.n !== drag.near?.n) {
      svg.querySelector('.is-target')?.classList.remove('is-target')
      if (near) svg.querySelector(`[data-port="${near.n}"]`).classList.add('is-target')
      drag.near = near
    }
    wake()
  }

  function onUp(e) {
    if (e.pointerId !== drag?.pointer) return
    const { id, end, el, moved, near } = drag
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointercancel', onUp)
    svg.querySelector('.is-target')?.classList.remove('is-target')
    root.classList.remove('is-dragging')
    drag = null
    if (!moved) {
      if (e.type === 'pointerup') toggle(id, end)
    } else if (!near || !attach(id, end, near.n)) drop(id)
  }

  /* Words ------------------------------------------------------------ */

  const nameOf = id => (id === spare.id ? 'the spare cable' : cables.find(c => c.id === id)?.name)
  const say = text => (caption.textContent = text)

  const captions = {
    unplug: (n, name, id) =>
      id === spare.id
        ? 'You pulled the spare cable back out.'
        : `You unplugged ${name}. Its link light goes out, and the switch logs it below.`,
    'link-up': (n, name) => `You plugged ${name} into port ${n}. Amber means the switch is checking for loops.`,
    forwarding: (n, name) => `Port ${n} is green: ${name} is connected.`,
    loop: n =>
      `You made a loop, so the switch shut port ${n} before it could flood the network. It retries in a few seconds.`,
    recovered: n => `Port ${n} is back. The loop is gone.`,
    shutdown: (n, name) => `Port ${n} is switched off${name ? `, so ${name} is offline` : ''}.`,
  }

  function onEvent(e) {
    if (e.type === 'syslog') return term.syslog(e.line)
    if (svg) leds()
    const text = captions[e.type]?.(e.port, e.cable && nameOf(e.cable), e.cable)
    if (text) say(text)
    wake()
  }

  reset()
  draw(false)
  // The loose end swings once on load, a hint that the cables are real objects.
  if (!calm.matches) {
    const rope = ropes.get(spare.id)
    rope.points.slice(-6).forEach((p, i) => (p.px -= 1.6 * (i + 1)))
    rope.energy = Infinity
    wake()
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  }).observe(holder)

  let width = holder.clientWidth
  new ResizeObserver(() => {
    if (Math.abs(holder.clientWidth - width) < 1 || drag) return
    width = holder.clientWidth
    draw(false)
  }).observe(holder)
}

/* Console ------------------------------------------------------------ */

function startConsole(root) {
  const out = root.querySelector('[data-output]')
  const form = root.querySelector('[data-console]')
  const input = form.elements.command
  const label = root.querySelector('[data-prompt]')
  const history = []
  let at = 0
  let session, reload

  const cols = () => {
    const probe = document.createElement('span')
    probe.textContent = '0'.repeat(20)
    probe.className = 'probe'
    out.append(probe)
    const n = Math.floor((out.clientWidth - 32) / (probe.getBoundingClientRect().width / 20))
    probe.remove()
    return n
  }

  // Lines are text nodes or plain links, never markup.
  function print(lines, cls, quiet) {
    const box = document.createElement('pre')
    if (cls) box.className = cls
    if (quiet) box.setAttribute('aria-hidden', 'true')
    lines.forEach((line, i) => {
      if (i) box.append('\n')
      if (typeof line === 'string') return box.append(line)
      const a = document.createElement('a')
      a.href = line.href
      a.textContent = line.text.trimStart()
      box.append(line.text.slice(0, line.text.length - a.textContent.length), a)
    })
    out.append(box)
    while (out.childElementCount > 120) out.firstElementChild.remove()
    out.scrollTop = out.scrollHeight
  }

  function submit(command) {
    print([`${prompt(session)}${command}`])
    const result = run(session, command, cols())
    if (result.clear) out.replaceChildren()
    else if (result.lines.length) print(result.lines, 'result')
    if (result.reload) reload()
    label.textContent = prompt(session)
  }

  form.addEventListener('submit', e => {
    e.preventDefault()
    const command = input.value
    if (command.trim()) history.push(command)
    at = history.length
    input.value = ''
    submit(command)
  })

  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)))
      input.value = history[at] ?? ''
    } else if (e.key === 'Tab' && !e.shiftKey && input.value) {
      const done = complete(session, input.value)
      // Leave Tab alone when there is nothing to finish, so focus can move on.
      if (done === input.value) return
      e.preventDefault()
      input.value = done
    } else if (e.key === '?') {
      e.preventDefault()
      submit(`${input.value}?`)
    } else if (e.key.toLowerCase() === 'z' && e.ctrlKey && session.mode !== 'exec') {
      e.preventDefault()
      submit('end')
    }
  })

  root.querySelector('[data-commands]').addEventListener('click', e => {
    const button = e.target.closest('button')
    if (button) submit(button.textContent)
  })

  let first = true
  return {
    attach(s, r) {
      session = s
      reload = r
      label.textContent = prompt(session)
      if (!first) return
      first = false
      // The HTML ships with the wide table; swap in the narrow one if needed.
      if (cols() < WIDE) {
        out.replaceChildren()
        submit('show interfaces status')
        out.scrollTop = 0
      }
    },
    syslog(line) {
      const t = new Date().toLocaleTimeString('en-GB')
      print([`*${t}: ${line}`], 'syslog', true)
    },
  }
}

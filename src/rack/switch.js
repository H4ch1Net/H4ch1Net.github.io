// The switch behind the hero: port state, link events, and the syslog lines a
// real access switch would print for them. No DOM in here, so it can be tested
// with `node --test` and reused by the console.

export const PORT_COUNT = 24

export const longName = n => `GigabitEthernet1/0/${n}`
export const shortName = n => `Gi1/0/${n}`

// A port's status, using the words `show interfaces status` uses.
export const STATUS = {
  connected: 'connected',
  notconnect: 'notconnect',
  disabled: 'disabled',
  err: 'err-disabled',
}

const STP_DELAY = 1500 // ms of amber before a new link forwards (30 s on a real switch)
const RECOVERY_DELAY = 9000 // errdisable recovery interval (300 s by default)

export class Switch {
  // cables: [{ id, name, port }] where port is the switch port it is patched to.
  // A cable with `loop: true` has its far end in another port of this switch.
  constructor(cables, { now = () => 0, onEvent = () => {} } = {}) {
    this.now = now
    this.onEvent = onEvent
    this.log = []
    this.timers = []
    this.ports = Array.from({ length: PORT_COUNT }, (_, i) => ({
      n: i + 1,
      cable: null,
      shut: false,
      err: false,
      forwarding: false,
    }))
    this.cables = cables.map(c => ({ ...c }))
    for (const cable of this.cables) {
      if (cable.port) {
        const port = this.port(cable.port)
        port.cable = cable.id
        port.forwarding = !cable.loop
      }
    }
  }

  port(n) {
    return this.ports[n - 1]
  }

  cable(id) {
    return this.cables.find(c => c.id === id)
  }

  // Link needs a cable whose other end is live. A loop cable only has link once
  // both ends sit in ports that are up.
  hasLink(port) {
    if (!port.cable || port.shut || port.err) return false
    const cable = this.cable(port.cable)
    if (!cable.loop) return true
    if (!cable.farPort || !cable.port) return false
    const other = this.port(cable.port === port.n ? cable.farPort : cable.port)
    return !other.shut && !other.err
  }

  status(n) {
    const port = this.port(n)
    if (port.err) return STATUS.err
    if (port.shut) return STATUS.disabled
    return this.hasLink(port) ? STATUS.connected : STATUS.notconnect
  }

  // What the LED shows: off, amber (learning or err-disabled) or green.
  led(n) {
    const port = this.port(n)
    if (port.err) return 'amber'
    if (!this.hasLink(port)) return 'off'
    return port.forwarding ? 'green' : 'amber'
  }

  // Patch an end of a cable into a port. `end` is 'port' or, for the loop
  // cable's second plug, 'farPort'. Returns false if the port is taken.
  plug(id, n, end = 'port') {
    const port = this.port(n)
    const cable = this.cable(id)
    if (!port || !cable || port.cable) return false
    cable[end] = n
    port.cable = id
    port.forwarding = false
    if (cable.loop && cable.port && cable.farPort) this.loopDetected(n)
    else if (this.hasLink(port)) this.linkUp(n)
    return true
  }

  unplug(id, end = 'port') {
    const cable = this.cable(id)
    const n = cable?.[end]
    if (!n) return false
    const port = this.port(n)
    const was = this.hasLink(port)
    cable[end] = null
    port.cable = null
    port.forwarding = false
    if (was) this.linkDown(n)
    this.emit({ type: 'unplug', port: n, cable: id })
    return true
  }

  shutdown(n) {
    const port = this.port(n)
    if (port.shut) return
    const was = this.hasLink(port)
    port.shut = true
    port.err = false
    port.forwarding = false
    this.syslog(5, 'LINK', 'CHANGED', `Interface ${longName(n)}, changed state to administratively down`)
    if (was) this.syslog(5, 'LINEPROTO', 'UPDOWN', `Line protocol on Interface ${longName(n)}, changed state to down`)
    this.emit({ type: 'shutdown', port: n, cable: port.cable })
  }

  noShutdown(n) {
    const port = this.port(n)
    if (!port.shut && !port.err) return
    port.shut = false
    port.err = false
    const cable = port.cable && this.cable(port.cable)
    if (cable?.loop && cable.port && cable.farPort) this.loopDetected(n)
    else if (this.hasLink(port)) this.linkUp(n)
    else {
      this.syslog(3, 'LINK', 'UPDOWN', `Interface ${longName(n)}, changed state to down`)
      this.emit({ type: 'enabled', port: n, cable: port.cable })
    }
  }

  linkUp(n) {
    const port = this.port(n)
    this.syslog(3, 'LINK', 'UPDOWN', `Interface ${longName(n)}, changed state to up`)
    this.syslog(5, 'LINEPROTO', 'UPDOWN', `Line protocol on Interface ${longName(n)}, changed state to up`)
    this.emit({ type: 'link-up', port: n, cable: port.cable })
    const cable = port.cable
    this.after(STP_DELAY, () => {
      if (port.cable !== cable || !this.hasLink(port)) return
      port.forwarding = true
      this.emit({ type: 'forwarding', port: n, cable })
    })
  }

  linkDown(n) {
    this.syslog(5, 'LINEPROTO', 'UPDOWN', `Line protocol on Interface ${longName(n)}, changed state to down`)
    this.syslog(3, 'LINK', 'UPDOWN', `Interface ${longName(n)}, changed state to down`)
  }

  // Both ends of one cable in the same switch: it hears its own BPDUs, and
  // BPDU guard shuts the port before a broadcast storm can start.
  loopDetected(n) {
    const port = this.port(n)
    port.err = true
    port.forwarding = false
    this.syslog(3, 'LINK', 'UPDOWN', `Interface ${longName(n)}, changed state to up`)
    this.syslog(
      2,
      'SPANTREE',
      'BLOCK_BPDUGUARD',
      `Received BPDU on port ${shortName(n)} with BPDU Guard enabled. Disabling port.`
    )
    this.syslog(
      4,
      'PM',
      'ERR_DISABLE',
      `bpduguard error detected on ${shortName(n)}, putting ${shortName(n)} in err-disable state`
    )
    this.emit({ type: 'loop', port: n, cable: port.cable })
    this.after(RECOVERY_DELAY, () => {
      if (!port.err) return
      this.syslog(4, 'PM', 'ERR_RECOVER', `Attempting to recover from bpduguard err-disable state on ${shortName(n)}`)
      port.err = false
      const cable = port.cable && this.cable(port.cable)
      if (cable?.loop && cable.port && cable.farPort) this.loopDetected(n)
      else if (this.hasLink(port)) this.linkUp(n)
      else this.emit({ type: 'recovered', port: n, cable: port.cable })
    })
  }

  syslog(severity, facility, mnemonic, text) {
    const line = `%${facility}-${severity}-${mnemonic}: ${text}`
    this.log.push({ at: this.now(), line, severity })
    if (this.log.length > 200) this.log.shift()
    this.emit({ type: 'syslog', line, severity })
  }

  emit(event) {
    this.onEvent(event)
  }

  after(ms, fn) {
    this.timers.push({ at: this.now() + ms, fn })
  }

  // Run any timer that is due. Returns true while timers are still waiting.
  tick() {
    const now = this.now()
    const due = this.timers.filter(t => t.at <= now)
    this.timers = this.timers.filter(t => t.at > now)
    for (const t of due) t.fn()
    return this.timers.length > 0
  }
}

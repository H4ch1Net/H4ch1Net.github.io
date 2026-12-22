import test from 'node:test'
import assert from 'node:assert/strict'
import { Switch } from '../src/rack/switch.js'

// A switch with a clock the test controls.
function bench() {
  const clock = { t: 0 }
  const events = []
  const sw = new Switch(
    [
      { id: 'a', name: 'A', port: 1 },
      { id: 'spare', name: 'spare', port: 24, loop: true },
    ],
    { now: () => clock.t, onEvent: e => events.push(e) }
  )
  const wait = ms => {
    clock.t += ms
    return sw.tick()
  }
  return { sw, wait, lines: () => sw.log.map(l => l.line), types: () => events.map(e => e.type) }
}

test('starts with patched ports up and the spare cable without link', () => {
  const { sw } = bench()
  assert.equal(sw.status(1), 'connected')
  assert.equal(sw.led(1), 'green')
  assert.equal(sw.status(24), 'notconnect')
  assert.equal(sw.led(24), 'off')
  assert.equal(sw.status(5), 'notconnect')
})

test('unplugging drops the link and logs it in IOS order', () => {
  const { sw, lines } = bench()
  assert.equal(sw.unplug('a'), true)
  assert.equal(sw.status(1), 'notconnect')
  assert.deepEqual(lines(), [
    '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet1/0/1, changed state to down',
    '%LINK-3-UPDOWN: Interface GigabitEthernet1/0/1, changed state to down',
  ])
  assert.equal(sw.unplug('a'), false, 'a loose cable cannot be unplugged twice')
})

test('a new link is amber until spanning tree lets it forward', () => {
  const { sw, wait } = bench()
  sw.unplug('a')
  sw.plug('a', 7)
  assert.equal(sw.status(7), 'connected')
  assert.equal(sw.led(7), 'amber')
  assert.equal(wait(1499), true)
  assert.equal(sw.led(7), 'amber')
  assert.equal(wait(1), false)
  assert.equal(sw.led(7), 'green')
})

test('pulling a cable during the delay does not light the port later', () => {
  const { sw, wait, types } = bench()
  sw.unplug('a')
  sw.plug('a', 7)
  sw.unplug('a')
  wait(5000)
  assert.equal(sw.led(7), 'off')
  assert.ok(!types().includes('forwarding'))
})

test('a taken or missing port refuses a plug', () => {
  const { sw } = bench()
  assert.equal(sw.plug('spare', 1, 'farPort'), false)
  assert.equal(sw.plug('spare', 25, 'farPort'), false)
  assert.equal(sw.cable('spare').farPort, undefined)
})

test('looping the spare cable trips BPDU guard on the second port', () => {
  const { sw, lines } = bench()
  sw.plug('spare', 12, 'farPort')
  assert.equal(sw.status(12), 'err-disabled')
  assert.equal(sw.led(12), 'amber')
  assert.equal(sw.status(24), 'notconnect')
  assert.ok(lines().some(l => l.startsWith('%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port Gi1/0/12')))
  assert.ok(lines().some(l => l.startsWith('%PM-4-ERR_DISABLE: bpduguard error detected on Gi1/0/12')))
})

test('recovery trips again while the loop is there, and clears once it is gone', () => {
  const { sw, wait, types } = bench()
  sw.plug('spare', 12, 'farPort')
  wait(9000)
  assert.equal(sw.status(12), 'err-disabled')
  sw.unplug('spare', 'farPort')
  assert.equal(sw.status(12), 'err-disabled', 'the port stays down until it recovers')
  wait(9000)
  assert.equal(sw.status(12), 'notconnect')
  assert.equal(types().at(-1), 'recovered')
})

test('shutdown and no shutdown', () => {
  const { sw, wait } = bench()
  sw.shutdown(1)
  assert.equal(sw.status(1), 'disabled')
  assert.equal(sw.led(1), 'off')
  sw.noShutdown(1)
  wait(1500)
  assert.equal(sw.led(1), 'green')
})

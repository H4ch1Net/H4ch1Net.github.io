import test from 'node:test'
import assert from 'node:assert/strict'
import { Switch } from '../src/rack/switch.js'
import { complete, createSession, parsePort, prompt, run } from '../src/rack/ios.js'
import { rackData } from '../src/site/rackData.js'

function session() {
  const { cables, spare, info } = rackData({
    now: new Date('2026-12-22T00:00:00Z'),
    build: { sha: 'abc1234', date: '2026-12-22' },
  })
  return createSession(new Switch([...cables, { ...spare, loop: true }]), info)
}
const text = result => result.lines.map(l => l.text ?? l).join('\n')

test('port names in the forms IOS accepts', () => {
  for (const name of ['gi1/0/3', 'Gi1/0/3', 'g1/0/3', 'gi 1/0/3', 'GigabitEthernet1/0/3'])
    assert.equal(parsePort(name), 3)
  for (const name of ['gi1/0/0', 'gi1/0/25', 'gx1/0/3', 'fa0/1', 'gi1/0/', '']) assert.equal(parsePort(name), null)
})

test('commands can be shortened', () => {
  const s = session()
  assert.equal(text(run(s, 'sh int st')), text(run(s, 'show interfaces status')))
  assert.match(text(run(s, 'SH VER')), /uptime is 2 years, 6 months/)
  assert.match(text(run(s, 'sh int gi 1/0/2')), /Description: sentryd/)
})

test('incomplete, ambiguous and unknown input', () => {
  const s = session()
  assert.match(text(run(s, 'show')), /% Incomplete command/)
  assert.match(text(run(s, 'show i')), /% Ambiguous command: {2}"show i"/)
  assert.match(text(run(s, 'c')), /% Ambiguous command/)
  assert.match(text(run(s, 'show inv')), /CompTIA A\+/)
  const [marker, message] = run(s, 'show banana').lines
  assert.equal(marker.indexOf('^'), 'h4ch1net#show '.length)
  assert.match(message, /% Invalid input detected/)
  assert.deepEqual(run(s, '   ').lines, [])
})

test('? lists commands, and only the ones that still fit', () => {
  const s = session()
  assert.match(text(run(s, '?')), /show version/)
  const shown = text(run(s, 'show c?'))
  assert.match(shown, /show cdp neighbors/)
  assert.doesNotMatch(shown, /show version/)
})

test('config mode: prompts, shutdown, do, exit and end', () => {
  const s = session()
  run(s, 'conf t')
  assert.equal(prompt(s), 'h4ch1net(config)#')
  run(s, 'int gi1/0/2')
  assert.equal(prompt(s), 'h4ch1net(config-if)#')
  run(s, 'shut')
  assert.equal(s.sw.status(2), 'disabled')
  assert.match(text(run(s, 'do sh int st')), /Gi1\/0\/2 +sentryd +disabled/)
  assert.equal(prompt(s), 'h4ch1net(config-if)#', 'do leaves the mode alone')
  run(s, 'no shut')
  assert.equal(s.sw.status(2), 'connected')
  run(s, 'exit')
  assert.equal(prompt(s), 'h4ch1net(config)#')
  run(s, 'end')
  assert.equal(prompt(s), 'h4ch1net#')
})

test('tab completes one word when only one fits', () => {
  const s = session()
  assert.equal(complete(s, 'sh'), 'show ')
  assert.equal(complete(s, 'show ver'), 'show version ')
  assert.equal(complete(s, 'show i'), 'show i')
  assert.equal(complete(s, 'zz'), 'zz')
})

test('tables fit the width they were asked for', () => {
  const s = session()
  for (const cols of [31, 38, 79, 80, 120])
    for (const line of run(s, 'show interfaces status', cols).lines) assert.ok(line.length <= cols, `${cols}: ${line}`)
})

test('links in the output point at real pages', () => {
  const s = session()
  const link = run(s, 'show interfaces gi1/0/14').lines.find(l => l.href)
  assert.equal(link.href, '/work/argus/')
})

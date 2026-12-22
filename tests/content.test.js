// The rules in AGENTS.md that a machine can check.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { MORE_PROJECTS, PROJECTS } from '../src/content/projects.js'
import * as site from '../src/content/site.js'

function* strings(value, path = '') {
  if (typeof value === 'string') yield [path, value]
  else if (value && typeof value === 'object')
    for (const k of Object.keys(value)) yield* strings(value[k], `${path}.${k}`)
}
const all = [...strings({ ...site }), ...strings(PROJECTS, 'PROJECTS'), ...strings(MORE_PROJECTS, 'MORE_PROJECTS')]

test('no em or en dashes', () => {
  for (const [path, s] of all) assert.doesNotMatch(s, /[\u2013\u2014]/, path)
})

test('no phone numbers', () => {
  for (const [path, s] of all)
    if (!s.startsWith('https://')) assert.doesNotMatch(s, /\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}/, path)
})

test('the full-name LinkedIn address is never shown as text', () => {
  for (const [path, s] of all) if (s !== site.PROFILE.linkedin) assert.doesNotMatch(s, /linkedin\.com\/in/i, path)
})

test('every link is https', () => {
  for (const [path, s] of all) if (/\.(href|verify)$/.test(path)) assert.match(s, /^https:\/\/\S+$/, path)
})

test('private repos have no link', () => {
  for (const p of MORE_PROJECTS) if (/private/i.test(p.note ?? '')) assert.equal(p.href, undefined, p.name)
})

test('projects have their own port, id, color, pictures and card', () => {
  const css = readFileSync('src/styles/base.css', 'utf8')
  assert.equal(new Set(PROJECTS.map(p => p.id)).size, PROJECTS.length)
  assert.equal(new Set(PROJECTS.map(p => p.port)).size, PROJECTS.length)
  for (const p of PROJECTS) {
    assert.ok(p.port >= 1 && p.port <= 23, `${p.id}: port 24 belongs to the spare cable`)
    assert.ok(css.includes(`.c-${p.id} {`), `${p.id} needs a color in base.css`)
    assert.ok(existsSync(`public/cards/${p.id}.jpg`), `${p.id} needs a card: run scripts/make-images.js`)
    assert.ok(p.credit && p.links.some(l => /source/i.test(l.label)), `${p.id}: credit and source`)
    for (const shot of [p.shot, p.extraShot].filter(Boolean)) {
      assert.ok(shot.alt.length > 40, `${shot.src} needs a real description`)
      for (const w of [800, 1600]) assert.ok(existsSync(`public/work/${shot.src}-${w}.webp`), `${shot.src}-${w}`)
    }
  }
})

test('competition tiers are ones the scale knows', () => {
  for (const s of site.NCL_SEASONS) for (const r of [s.team, s.individual]) assert.ok(site.TIERS.includes(r.tier))
})

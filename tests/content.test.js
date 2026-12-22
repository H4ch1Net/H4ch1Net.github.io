// The rules in AGENTS.md that a machine can check.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { MORE_PROJECTS, PROJECTS } from '../src/content/projects.js'
import * as site from '../src/content/site.js'
import { medalFile } from '../src/lib/medal.js'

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

test('projects have their own id, group, pictures, card, credit and source', () => {
  assert.equal(new Set(PROJECTS.map(p => p.id)).size, PROJECTS.length)
  for (const p of PROJECTS) {
    assert.ok(['lead', 'ai', 'more'].includes(p.group), `${p.id}: group`)
    assert.ok(p.thumb && (p.opener || p.shot), `${p.id} needs a thumb and a picture at the top of its page`)
    assert.ok(existsSync(`public/cards/${p.id}.jpg`), `${p.id} needs a card: run scripts/make-images.js`)
    assert.ok(p.credit && p.links.some(l => /source/i.test(l.label)), `${p.id}: credit and source`)
    for (const shot of [p.shot, p.thumb, p.extraShot, ...p.sections.flatMap(s => s.shots ?? [])].filter(Boolean)) {
      assert.ok(shot.alt.length > 40, `${shot.src} needs a real description`)
      for (const w of [800, 1600]) assert.ok(existsSync(`public/work/${shot.src}-${w}.webp`), `${shot.src}-${w}`)
    }
  }
})

test('projects built with AI say so, and the main three say how they were tested', () => {
  for (const p of PROJECTS) if (p.group !== 'lead') assert.match(p.credit, /\bAI\b/, p.id)
  for (const p of PROJECTS.filter(p => p.group === 'ai'))
    assert.ok(
      p.sections.some(s => /tested|checking/i.test(s.title)),
      p.id
    )
})

test('pictures and clips inside a page exist and are described', () => {
  for (const p of PROJECTS) {
    for (const clip of [p.loop, ...(p.clips ?? []), ...p.sections.flatMap(s => s.clips ?? [])].filter(Boolean)) {
      assert.ok(clip.alt.length > 40, `${p.id}: ${clip.src} needs a real description`)
      for (const type of ['mp4', 'webp']) assert.ok(existsSync(`public/work/${clip.src}.${type}`))
    }
  }
})

test('every badge has a still', () => {
  const tiers = site.NCL_SEASONS.flatMap(s => [s.team, s.individual]).map(site.tierMedal)
  for (const medal of [...site.HONORS.map(h => h.medal), ...tiers])
    assert.ok(existsSync(`public${medalFile(medal)}`), `${medalFile(medal)}: run scripts/make-medals.js`)
})

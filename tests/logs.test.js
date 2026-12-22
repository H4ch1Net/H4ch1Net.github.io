import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadLogs, parseLog } from '../src/lib/logs.js'

const entry = (date, title = 'T') => `---\ntitle: ${title}\ndate: ${date}\ntags: a, b\n---\nOne\nline.\n\nTwo.\n`

test('reads fields and paragraphs', () => {
  assert.deepEqual(parseLog(entry('2026-08-01', 'ARP: a note'), '/src/content/logs/2026-08-01-arp.md'), {
    slug: '2026-08-01-arp',
    title: 'ARP: a note',
    date: '2026-08-01',
    tags: ['a', 'b'],
    paragraphs: ['One line.', 'Two.'],
  })
})

test('Windows line endings work, and broken files are skipped', () => {
  assert.equal(parseLog(entry('2026-08-01').replace(/\n/g, '\r\n')).paragraphs.length, 2)
  assert.equal(parseLog('no frontmatter'), null)
  assert.equal(parseLog('---\ntitle: only\n---\ntext'), null)
})

test('newest first, underscore files left out', () => {
  const template = readFileSync('src/content/logs/_template.md', 'utf8')
  const logs = loadLogs({ '/a/1.md': entry('2026-01-01'), '/a/2.md': entry('2026-05-01'), '/a/_template.md': template })
  assert.deepEqual(
    logs.map(l => l.slug),
    ['2', '1']
  )
})

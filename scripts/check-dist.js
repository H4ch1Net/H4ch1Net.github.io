// Checks the built pages in dist/: links, images, metadata, headings, the
// content policy, and a few rules from AGENTS.md. Run with `npm run check`.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const files = readdirSync('dist', { recursive: true }).filter(f => f.endsWith('.html'))
const problems = []
const pages = new Map(files.map(f => [`/${f.replace(/index\.html$/, '')}`, readFileSync(join('dist', f), 'utf8')]))

const all = (html, pattern) => [...html.matchAll(pattern)].map(m => m[1])
const unescape = s =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')

for (const [path, html] of pages) {
  const bad = message => problems.push(`${path}: ${message}`)
  const ids = all(html, /\sid="([^"]+)"/g)
  const body = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')

  if (all(html, /<(h1)\b/g).length !== 1) bad('needs exactly one h1')
  if (new Set(ids).size !== ids.length) bad('repeats an id')
  if (!/<title>[^<]{10,75}<\/title>/.test(html)) bad('title is missing or longer than 75 characters')
  const description = html.match(/name="description" content="([^"]*)"/)?.[1] ?? ''
  if (!description || unescape(description).length > 200) bad('description is missing or longer than 200 characters')
  if (/[\u2013\u2014]/.test(body)) bad('has an em or en dash in its text')
  if (/\sstyle="/.test(html)) bad('has an inline style')
  // Only the renders, the badges next to their result and the stills behind clips
  // (a clip has its own description) are decoration. Every other image needs one.
  for (const [img] of html.matchAll(/<img\b[^>]*>/g))
    if (
      !/\salt="[^"]+"/.test(img) &&
      !/\salt=""/.test(/src="\/(render\/|medals\/|work\/[^"]+[a-z]\.webp")/.test(img) ? img : '')
    )
      bad('has an image without alt text')

  if (!/Content-Security-Policy" content="[^"]*script-src &#x27;self&#x27;;/.test(html))
    bad('is missing its content policy')
  if (/<script>|<script(?![^>]*(\ssrc=|ld\+json))/.test(html)) bad('has an inline script the policy blocks')

  const sources = [
    ...all(html, /\s(?:href|src)="([^"]+)"/g),
    ...all(html, /\ssrcSet="([^"]+)"/gi).flatMap(s => s.split(',').map(x => x.trim().split(' ')[0])),
    ...all(html, /property="og:image" content="https:\/\/h4ch1\.net([^"]+)"/g),
  ]
  for (const link of sources) {
    if (/^(https:|mailto:)/.test(link)) continue
    const [target, anchor] = link.split('#')
    const page = target || path
    if (page.endsWith('/') || page.endsWith('.html')) {
      const found = pages.get(page)
      if (!found) bad(`links to ${link}, which is not a page`)
      else if (anchor && !found.includes(` id="${anchor}"`)) bad(`links to ${link}, but nothing has that id`)
    } else if (!existsSync(join('dist', page))) bad(`uses ${link}, which does not exist`)
  }
}

for (const file of readdirSync('dist/assets').filter(f => f.endsWith('.css')))
  for (const link of all(readFileSync(join('dist/assets', file), 'utf8'), /url\(["']?(\/[^"')]+)/g))
    if (!existsSync(join('dist', link))) problems.push(`${file}: uses ${link}, which does not exist`)

for (const p of problems) console.error(p)
console.log(`${pages.size} pages checked, ${problems.length} problems`)
process.exitCode = problems.length ? 1 : 0

// Reads the log entries in src/content/logs/. Each file has `title`, `date`
// and `tags` between `---` markers, then plain paragraphs separated by blank
// lines. Files whose name starts with `_` are skipped.

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

export function parseLog(raw, path = '') {
  const match = raw.match(FRONTMATTER)
  if (!match) return null
  const fields = {}
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(':')
    if (at > 0) fields[line.slice(0, at).trim()] = line.slice(at + 1).trim()
  }
  if (!fields.title || !fields.date) return null
  return {
    slug: path.split('/').pop().replace(/\.md$/, ''),
    title: fields.title,
    date: fields.date,
    tags: (fields.tags ?? '')
      .split(',')
      .map(t => t.trim())
      .filter(Boolean),
    paragraphs: raw
      .slice(match[0].length)
      .split(/\r?\n\s*\r?\n/)
      .map(p => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean),
  }
}

export function loadLogs(files) {
  return Object.entries(files)
    .filter(([path]) => !path.split('/').pop().startsWith('_'))
    .map(([path, raw]) => parseLog(raw, path))
    .filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date))
}

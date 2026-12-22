// What the hero needs to know about each project, in plain JSON.
import { PROJECTS } from '../content/projects.js'
import { CERTS, EDUCATION, PROFILE } from '../content/site.js'

// Whole months since the start month, as IOS would print an uptime.
export function uptime(since, now) {
  const [y, m] = since.split('-').map(Number)
  const months = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - m)
  const plural = (n, unit) => (n ? [`${n} ${unit}${n === 1 ? '' : 's'}`] : [])
  return [...plural(Math.floor(months / 12), 'year'), ...plural(months % 12, 'month')].join(', ')
}

export function rackData({ now, build }) {
  const cables = PROJECTS.map(p => ({
    id: p.id,
    name: p.short ?? p.name,
    label: p.short ?? p.name,
    kind: p.kind,
    href: `/work/${p.id}/`,
    port: p.port,
  }))
  const info = {
    hostname: 'h4ch1net',
    projects: Object.fromEntries(
      PROJECTS.map(p => [
        p.id,
        {
          name: p.name,
          summary: p.summary,
          vlan: p.vlan,
          type: p.type,
          url: `/work/${p.id}/`,
          label: `Read more about ${p.name}`,
        },
      ])
    ),
    version: [
      `H4ch1.Net portfolio, build ${build.sha} (${build.date})`,
      '',
      `h4ch1net uptime is ${uptime(PROFILE.itSince, now)}`,
      '  (in enterprise IT, since June 2024)',
      'Running: IT apprentice, systems administration rotation',
      'Studying: B.S. Computer Science, CSUSB',
      `Location: ${PROFILE.region}`,
      '24 ports, 7 projects, 1 cable you should leave alone',
    ],
    inventory: [
      ...CERTS.map(c => `NAME: "${c.name}"${c.detail ? `, ${c.detail}` : ''}`),
      ...EDUCATION.map(e => `NAME: "${e.degree}", ${e.school}, ${e.period}`),
    ],
    neighbors: [
      'Device ID    Where',
      { text: 'github       github.com/H4ch1Net', href: PROFILE.github },
      { text: 'linkedin     LinkedIn profile', href: PROFILE.linkedin },
      { text: `email        ${PROFILE.email}`, href: `mailto:${PROFILE.email}` },
    ],
  }
  return { cables, spare: { id: 'spare', name: 'spare', port: 24 }, info }
}

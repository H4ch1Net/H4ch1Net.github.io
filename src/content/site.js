// Everything on the site that is not a project page: who, results, contact.
// Privacy: name, email, GitHub and LinkedIn only. No phone number, no
// street-level location. See AGENTS.md, "Content rules".

export const SITE = 'https://h4ch1.net'
export const RESUME = '/resume.pdf'

export const PROFILE = {
  name: 'Mauro',
  handle: 'H4ch1Net',
  email: 'h4ch1net@gmail.com',
  github: 'https://github.com/H4ch1Net',
  linkedin: 'https://linkedin.com/in/mauro-hernandez-rico',
  source: 'https://github.com/H4ch1Net/H4ch1Net.github.io',
}

export const META = {
  title: 'Mauro (H4ch1Net) · Computer science student, software projects',
  description:
    'Mauro (H4ch1Net) is a computer science student at CSUSB looking for a software engineering internship. Projects include the code for an autonomous rover and a tool that sped up workstation setup.',
}

export const HERO = {
  title: ["I'm Mauro.", 'I build', 'software.'],
  lede: 'Computer science student at Cal State San Bernardino, class of 2028. Looking for a summer 2027 software engineering internship.',
  stack: ['Python', 'JavaScript', 'React', 'FastAPI', 'SQL'],
}

// Told while the page scrolls and the rover drives home (src/client/scene/hero.js).
export const STORY = {
  list: 'path',
  steps: [
    [
      'No camera. No GPS.',
      "This is my team's rover, and the green line is its planned route. It counts wheel turns, reads a gyro and watches the color of the floor.",
    ],
    ['It saved every move.', 'Every drive and turn on the way out went on this list.'],
    ['To get home, it undoes them.', 'Last move first, with left and right swapped.'],
    ['Your turn.', 'Drive it around. Go home undoes your moves the same way.'],
  ],
  drive: {
    label: 'Drive the rover',
    note: "An animation of the program's logic.",
    buttons: [
      ['turnL', 'Left'],
      ['drive', 'Forward'],
      ['turnR', 'Right'],
      ['home', 'Go home'],
    ],
  },
}

export const WORK = {
  title: 'Projects',
  assisted: 'AI assisted',
  more: 'More projects',
}

// Workstations imaged per run, before and after the PowerShell tool.
export const SETUP_TOOL = {
  name: 'Workstation setup tool',
  kind: 'PowerShell, for my IT team',
  text: [
    'Preparing new computers was slow work: at most 4 in 8 hours. I built an interactive tool that adds each one to the right Active Directory groups, installs the software for the role it will have, and runs the Windows and driver updates.',
    'With it, the team could do up to 16 at once in 3 to 4 hours. About 15 technicians adopted it.',
  ],
  note: 'Internal tool, no public code',
  chart: {
    title: 'Workstations in one 8-hour day',
    of: 16,
    before: { count: 4, label: 'Before', result: 'At most 4 in 8 hours' },
    after: { count: 16, label: 'With the tool', result: 'Up to 16 in 3 to 4 hours' },
  },
}

export const BACKGROUND = {
  title: 'Experience',
  rows: [
    {
      title: 'Computer science student',
      detail: 'Expected December 2028',
      points: [
        "California State University, San Bernardino: B.S. in Computer Science. Dean's List, College of Natural Sciences, Spring 2026.",
        'College of the Desert, dual-enrolled: A.S. in Computer Information Systems, expected 2027.',
      ],
    },
    {
      title: 'IT apprentice',
      detail: 'Eisenhower Health, Jun 2024 - present',
      points: [
        'Started on the service desk, moved to desktop support, and now work in systems administration.',
        'Built the workstation setup tool above, and co-built NERD with another apprentice: a Python command line that tracks switches, purchase orders and serial numbers.',
      ],
    },
    {
      title: 'President, CODIS Cybersecurity Club',
      detail: 'College of the Desert, Feb 2026 - present',
      points: ["Lead the college's cyber competition team."],
    },
    {
      title: 'Languages and tools',
      points: [
        'Python, TypeScript, JavaScript, SQL, PowerShell and MicroPython.',
        'FastAPI, React, Vite, SQLite, pytest, Vitest, Git and GitHub Actions.',
        'From IT: Linux, Windows Server and Active Directory.',
      ],
    },
  ],
}

export const RESULTS = {
  title: 'Results',
  more: 'All results and certifications',
  league: 'National Cyber League, five seasons',
  leagueNote: 'Each badge opens its record on Cyber Skyline, which asks for an email address first.',
  page: {
    title: 'Results and certifications',
    lede: 'Security competitions since 2022, and the certifications I hold or am working on. Verify links go to the issuer. The badges are drawn for this site.',
  },
}

// medal: how src/client/medals.js draws the badge. `ring` is the text around it,
// top then bottom. short: the same result in a few words, for the top of the page.
export const HONORS = [
  {
    id: 'mayors-cup',
    medal: { mark: '1st', ring: 'Mayors Cyber Cup|College division 2025', metal: 'gold', shape: 'round' },
    short: ['1st, college division', 'Mayors Cyber Cup 2025'],
    title: 'Inland Empire Mayors Cyber Cup 2025',
    detail: 'Won the college division with my team, and placed 3rd of 143 teams overall.',
  },
  {
    id: 'ncas-mvp',
    medal: { mark: 'MVP', ring: 'NASA NCAS|Team MVP 2026', metal: 'steel', shape: 'round' },
    short: ['Team MVP', 'NASA NCAS 2026'],
    title: 'NASA NCAS 2026',
    detail: 'One of 4 Team MVPs chosen by mentors from 44 students.',
  },
  {
    id: 'ncl-top-3',
    medal: { mark: 'TOP|3%', metal: 'diamond', shape: 'gem' },
    short: ['Top 3%, team', 'National Cyber League, Fall 2024'],
    title: 'National Cyber League, Fall 2024',
    detail: 'Diamond tier in the team game.',
    verify: 'https://cyberskyline.com/verify/8N631HG39DG2',
  },
]

// The National Cyber League's tiers, from lowest to highest.
const TIER_MEDALS = {
  Bronze: { mark: 'B', metal: 'bronze', shape: 'hex' },
  Silver: { mark: 'S', metal: 'platinum', shape: 'hex' },
  Gold: { mark: 'G', metal: 'gold', shape: 'hex' },
  Platinum: { mark: 'P', metal: 'platinum', shape: 'hex' },
  Diamond: { mark: 'D', metal: 'diamond', shape: 'gem' },
}
/** The badge for a tier. "Diamond-3" is marked D3. */
export function tierMedal({ tier, label }) {
  const { mark, ...look } = TIER_MEDALS[tier]
  return { ...look, mark: mark + (label.match(/\d+$/)?.[0] ?? '') }
}

// Oldest to newest. Labels match the cyberskyline.com verification pages.
export const NCL_SEASONS = [
  {
    season: 'Fall 2022',
    team: { tier: 'Gold', label: 'Gold', verify: 'https://cyberskyline.com/verify/3RXF0FUJXNAW' },
    individual: { tier: 'Platinum', label: 'Platinum', verify: 'https://cyberskyline.com/verify/MUXA657MJX6X' },
  },
  {
    season: 'Spring 2023',
    team: { tier: 'Platinum', label: 'Platinum', verify: 'https://cyberskyline.com/verify/UCQR3H95VD3V' },
    individual: { tier: 'Platinum', label: 'Platinum', verify: 'https://cyberskyline.com/verify/CPCFW8GL10N4' },
  },
  {
    season: 'Fall 2023',
    team: { tier: 'Gold', label: 'Gold', verify: 'https://cyberskyline.com/verify/MLBDDJNL01K0' },
    individual: { tier: 'Bronze', label: 'Bronze', verify: 'https://cyberskyline.com/verify/JNDQPQJLPJPC' },
  },
  {
    season: 'Fall 2024',
    team: {
      tier: 'Diamond',
      label: 'Diamond-3',
      pct: '97th percentile',
      verify: 'https://cyberskyline.com/verify/8N631HG39DG2',
    },
    individual: {
      tier: 'Diamond',
      label: 'Diamond-1',
      pct: '87th percentile',
      verify: 'https://cyberskyline.com/verify/D7YWWNXMDH4N',
    },
  },
  {
    season: 'Fall 2025',
    team: {
      tier: 'Diamond',
      label: 'Diamond-4',
      pct: '87th percentile',
      verify: 'https://cyberskyline.com/verify/433Q1RTAP7WT',
    },
    individual: {
      tier: 'Diamond',
      label: 'Diamond-1',
      pct: '83rd percentile',
      verify: 'https://cyberskyline.com/verify/P0GK5KL1N4VA',
    },
  },
]

export const COMPETITIONS = [
  {
    name: 'Inland Empire Mayors Cyber Cup 2025',
    result: '1st in the college division, 3rd of 143 teams overall',
  },
  { name: 'SoCal Cyber Cup 2024, final round', verify: 'https://cyberskyline.com/verify/8D3FU1H344UM' },
  { name: 'SoCal Cyber Cup, qualifier round', verify: 'https://cyberskyline.com/verify/UFVQF7TAVHP0' },
]

export const CERTS = [
  {
    name: 'CompTIA A+',
    detail: 'Certified September 2025',
    verify: 'https://cp.certmetrics.com/comptia/en/public/verify/credential/NXCDHT0Y8JFE20DJ',
  },
  { name: 'TestOut PC Pro', verify: 'https://certification.testout.com/verifycert/6-2C6-M4997' },
  { name: 'TestOut Network Pro', verify: 'https://certification.testout.com/verifycert/6-2C6-SP9QT' },
  { name: 'TestOut Security Pro', verify: 'https://certification.testout.com/verifycert/6-2C6-V3A3KA' },
  { name: 'CompTIA Security+', detail: 'In progress' },
  { name: 'Cisco CCNA', detail: 'In progress' },
]

export const CONTACT = {
  title: 'Get in touch',
  lede: "I'm looking for a software engineering internship for summer 2027. Email is the fastest way to reach me. I speak English and Spanish.",
}

// Everything on the site that is not a project: who, where, results, contact.
// Privacy: name, email, GitHub and LinkedIn only. No phone number, no
// street-level location. See AGENTS.md, "Content rules".

export const SITE = 'https://h4ch1.net'

export const PROFILE = {
  name: 'Mauro',
  handle: 'H4ch1Net',
  email: 'h4ch1net@gmail.com',
  github: 'https://github.com/H4ch1Net',
  linkedin: 'https://linkedin.com/in/mauro-hernandez-rico',
  region: 'Southern California',
  source: 'https://github.com/H4ch1Net/H4ch1Net.github.io',
  // Start of the apprenticeship. The month is on record but not the day.
  itSince: '2024-06',
}

export const META = {
  title: 'Mauro (H4ch1Net) · Software for networks and security',
  description:
    'Mauro (H4ch1Net) is a computer science student and IT apprentice in Southern California who builds network and security software. See the projects, results and contact details.',
}

export const HERO = {
  title: 'I write software for the networks I work on.',
  lede: "I'm Mauro, a computer science student at CSUSB and an IT apprentice at Eisenhower Health, currently in the systems administration rotation. On my own time I build open-source security and network tools.",
  seeking: "I'm looking for software engineering roles.",
}

export const WORK = {
  title: 'Projects',
  lede: 'Every screenshot here is the real program running, most of them on sample data. All seven were built with AI assistance, and each page has its credits.',
}

export const EMPLOYER = {
  name: 'Eisenhower Health',
  program: 'IT apprenticeship',
  blurb:
    'a regional health system. The program rotates from the service desk through desktop support to systems administration, all under HIPAA.',
}

export const EXPERIENCE = [
  {
    role: 'Systems Administrator',
    period: 'Jun 2025 - present',
    points: [
      'Helped deploy Cisco firmware and configurations to switches and access points for a new building.',
      'Co-built NERD with another apprentice: a Python command line for network equipment inventory, covering switches, purchase orders, serial numbers and asset details.',
    ],
  },
  {
    role: 'IT Desktop Technician',
    period: 'Sep 2024 - Jun 2025',
    points: [
      'Built an interactive PowerShell tool for setting up workstations: Active Directory groups, software by role, and Windows and driver updates.',
      'Resolved 10 or more tickets a day, on site and by remote desktop, and managed the Active Directory objects and groups that Group Policy depends on.',
      'Ran Windows 11 upgrades and device migrations, with certified data sanitization under healthcare data-handling policy.',
    ],
    imaging: true,
  },
  {
    role: 'IT Service Desk',
    period: 'Jun 2024 - Sep 2024',
    points: ['Resolved 25 to 30 or more tickets a day in JIRA for clinical and administrative departments.'],
  },
]

// Workstations imaged per run, before and after the PowerShell tool.
export const IMAGING = {
  title: 'Imaging workstations, before and after the tool',
  before: { count: 4, label: 'At most 4 in 8 hours' },
  after: { count: 16, label: 'Up to 16 at once, in 3 to 4 hours' },
}

export const LEADERSHIP = {
  role: 'President, CODIS Cybersecurity Club',
  org: 'College of the Desert',
  period: '2026',
  points: [
    'Lead the competitive team through regional and national CTF events, and handle registration, logistics and team placement.',
    'Run a weekly training program led by team captains: web exploitation, forensics, Wireshark, binary exploitation, reverse engineering, hash cracking, and prep for A+, Network+ and Security+.',
  ],
}

export const EDUCATION = [
  {
    degree: 'B.S. Computer Science',
    school: 'California State University, San Bernardino',
    period: 'Expected 2029',
    note: "Dean's List, College of Natural Sciences, Spring 2026",
  },
  {
    degree: 'A.S. Computer Information Systems',
    school: 'College of the Desert',
    period: 'Expected 2027',
    note: 'Dual-enrolled',
  },
]

export const RESULTS = {
  title: 'Competition results',
  lede: 'Capture-the-flag competitions since 2022. National Cyber League results link to their official verification pages.',
}

export const HONORS = [
  {
    mark: '1st',
    title: 'Inland Empire Mayors Cyber Cup 2025',
    detail: 'Won the college division with my team, and placed 3rd of 143 teams overall.',
  },
  {
    mark: 'MVP',
    title: 'NASA NCAS 2026',
    detail: 'One of 4 Team MVPs chosen by mentors from 44 students.',
  },
  {
    mark: 'Top 3%',
    title: 'National Cyber League, Fall 2024',
    detail: 'Diamond tier in the team game.',
    verify: 'https://cyberskyline.com/verify/8N631HG39DG2',
  },
]

// Tiers from lowest to highest, as the National Cyber League ranks them.
export const TIERS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond']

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
    name: 'Inland Empire Mayors Cyber Cup 2025, main event',
    result: '3rd of 143 teams, 1470 of 2075 points',
  },
  { name: 'SoCal Cyber Cup 2024, final round', verify: 'https://cyberskyline.com/verify/8D3FU1H344UM' },
  { name: 'SoCal Cyber Cup, qualifier round', verify: 'https://cyberskyline.com/verify/UFVQF7TAVHP0' },
  {
    name: 'Inland Empire and Desert Mayors Cyber Cup 2023',
    result: '25th of 91 teams, 725 of 2000 points',
  },
  { name: 'Also played', result: 'MetaCTF, SkillBit Flash CTF, Vegetable CTF' },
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

export const TOOLBOX = [
  {
    title: 'Software',
    groups: [
      'Python, JavaScript, SQL, PowerShell, Bash, C++, C#',
      'FastAPI, React, Vite, SQLite, Docker, pytest, Git',
      'REST APIs, LLM APIs and tool calling',
    ],
  },
  {
    title: 'Security',
    groups: [
      'Wireshark, Burp Suite, Metasploit, Nmap, John the Ripper, Gobuster, Autopsy, CyberChef',
      'Packet and log analysis, forensics, OSINT, vulnerability assessment',
      'MITRE ATT&CK, OWASP Top 10',
    ],
  },
  {
    title: 'Infrastructure',
    groups: [
      'Cisco IOS, VLANs, DNS, DHCP, SNMP, VPN, Cisco Modeling Labs',
      'Active Directory, Group Policy, Windows Server, Windows 10 and 11, VMware',
      'Linux (Ubuntu, Kali), Raspberry Pi, ESP32, Arduino',
    ],
  },
]

export const CONTACT = {
  title: "Let's build something that stays up.",
  lede: "I'm looking for software engineering opportunities, especially where reliability and security matter. Email is the fastest way to reach me. I speak English and Spanish.",
  resume: 'Résumé available on request.',
}

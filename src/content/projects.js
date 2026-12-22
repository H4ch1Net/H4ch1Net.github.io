// The featured projects. Each one is a card on the home page and a page at
// /work/<id>/. Every claim here is checked against the project's own repo; if
// you change one, check it there first.
//
//   summary  one sentence: the home page card and the top of the project page
//   intro    the opening paragraph of the project page
//   shot     full capture in public/work/, made from the real app
//   thumb    a closer crop of it for the home page (see scripts/make-shots.py)

export const PROJECTS = [
  {
    id: 'sentryd',
    name: 'sentryd',
    kind: 'Network anomaly detector',
    year: '2026',
    summary:
      'Reads network traffic, flags attacks with rules you can check, and shows the evidence behind every alert.',
    intro:
      'Replay a capture or listen live. Six rules look for port scans, ARP spoofing, command-and-control beacons, traffic spikes, known-bad ports and your own YAML signatures. Every alert comes with a confidence score and the numbers that set it off.',
    stack: ['Python', 'FastAPI', 'SQLite', 'scapy', 'Docker', 'pytest'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/sentryd' }],
    credit: 'Personal project, built with AI assistance.',
    thumb: {
      src: 'sentryd-card',
      alt: 'A sentryd case: a risk gauge at 77 out of 100, the factors behind the score, and a summary of the capture.',
    },
    shot: {
      src: 'sentryd',
      alt: 'The sentryd web console on a case called portscan.pcap: a risk score of 77 out of 100 with the factors behind it, and the attack broken into two stages, reconnaissance and suspicious service access.',
      caption: 'The web console after replaying the port-scan capture that ships with the repo.',
    },
    sections: [
      {
        title: 'Rules detect. AI only explains.',
        body: [
          'sentryd is built around one rule: detection has to be deterministic. The same capture always produces the same alerts, with no API key and no network connection. An optional AI step can write up an alert after it fires, but it never decides what counts as one, and it only ever sees a size-capped summary, never packets.',
          'Pcap files, live capture and log tailing are all turned into the same Event record before a rule sees them, so a rule behaves the same on a saved file and on a live interface. Timing comes from packet timestamps rather than the clock, which keeps a replay true to the original.',
        ],
      },
      {
        title: 'What an alert looks like',
        body: [
          'Output from the capture that ships with the repo, trimmed to fit. The alert says what happened, how sure it is, and exactly why it fired.',
        ],
        terminal: `$ sentryd replay tests/fixtures/portscan.pcap
  MEDIUM  22:14:08  suspicious_port  port 23 (Telnet): 192.168.1.66 -> 192.168.1.10
    HIGH  22:14:09  port_scan        192.168.1.66 probed 15 ports on 192.168.1.10
    HIGH  22:14:16  suspicious_port  port 4444 (Metasploit default handler)

done: 71 events, 3 alerts (0 duplicates merged)

$ sentryd alerts show 2
  why this fired
  15 distinct host/port targets probed with bare SYNs within 1.68s
  (threshold: 15 in 10s)`,
      },
      {
        title: 'From alert to case',
        body: [
          'Every run becomes a case. Alerts from one source are grouped, put in kill-chain order and scored from 0 to 100 using named factors, so the score can be read line by line instead of taken on faith.',
          'You work a case from the web console, a terminal dashboard or the command line, mark each alert with a verdict, and export the result as CSV, JSON or a Markdown report.',
        ],
      },
    ],
  },
  {
    id: 'lunar-navigator',
    name: 'Lunar Landing Site Navigator',
    kind: 'NASA Space Apps Challenge 2026',
    year: 'Nov 2026',
    summary: 'Compares lunar south pole landing sites by when they can see the Sun and Earth over the real terrain.',
    intro:
      'At the lunar south pole, a few days or a few kilometers decide whether a lander has power and a line home. This draws the Sun and Earth against the real horizon for any site and date, using NASA terrain and ephemeris data.',
    stack: ['TypeScript', 'React', 'Python', 'NAIF SPICE', 'NumPy'],
    links: [
      { label: 'Open the live app', href: 'https://shackleton-ridge.netlify.app' },
      { label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/lunar-landing-site-navigator' },
    ],
    credit: 'Built in a weekend by team Shackleton Ridge, with AI assistance. Not an official NASA product.',
    thumb: {
      src: 'lunar-navigator-card',
      alt: 'The Sun and Earth plotted above a jagged lunar horizon, over a timeline of sunlight and Earth visibility.',
    },
    shot: {
      src: 'lunar-navigator',
      alt: 'The navigator at Connecting Ridge: the Sun two degrees and the Earth almost eight degrees above a jagged terrain horizon, with a timeline of sunlight and Earth visibility below.',
      caption: 'Connecting Ridge on 22 December 2026. The Sun stays up all window; Earth comes and goes.',
    },
    sections: [
      {
        title: 'The question',
        body: [
          'A lander at the south pole needs sunlight for power and a view of Earth to talk to home. Both sit within a few degrees of the horizon there, so one ridge can block them for days. The challenge was to let someone compare sites and dates and see what each choice costs.',
          'At one candidate region, Mons Mouton Plateau, slipping the landing by three days doubles the sunlight of a 6.5-day stay. On the same site, moving half a kilometer north takes it from 53% to 100%.',
        ],
      },
      {
        title: 'How it works',
        body: [
          "A Python pipeline takes Sun and Earth positions from NASA's SPICE toolkit and traces the skyline in 720 directions from each site over LOLA elevation models of the Moon.",
          'The browser does the rest. Click anywhere south of 80.5° S and it computes the terrain horizon for that point in about a quarter of a second. Every scenario lives in the page link, so sharing one is copying the address.',
        ],
      },
      {
        title: 'Checking the numbers',
        body: [
          'A planning tool is only useful if it is right, so the results are compared with outside sources, and one of those checks runs live in your browser.',
        ],
        facts: [
          ['Against JPL Horizons', 'Sun and Earth within 0.0002° across 832 values at 6 sites'],
          ['Against published sunlight studies', '4 of 5 points within about 1 percentage point, the other within 2.6'],
          ['Known limit', 'Terrain errors of a few meters can move a grazing sunrise by hours'],
        ],
      },
    ],
  },
  {
    id: 'recurse',
    name: 'Recurse',
    kind: 'Learning app with spaced repetition',
    year: '2026',
    summary:
      'A study app that brings each topic back right before you forget it, with a simulated Cisco console built in.',
    intro:
      'Short lessons, then the thing itself: type the command, write the function, configure the router. A scheduler tracks every card, lab and challenge and brings it back before it fades. Runs in the browser, with no account.',
    stack: ['React', 'Vite', 'FSRS', 'Pyodide', 'PWA'],
    links: [
      { label: 'Open the live app', href: 'https://recurse-2ndl.netlify.app' },
      { label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/Recurse' },
    ],
    credit: 'Personal project, built with AI assistance.',
    thumb: {
      src: 'recurse-card',
      alt: 'A Recurse lab with a simulated Cisco console on the left and passed checks on the right.',
    },
    shot: {
      src: 'recurse',
      alt: 'A Recurse lab: a Cisco IOS console showing the output of show vlan brief next to a task list, with four of five live checks passed.',
      caption: 'A console lab. The checks on the right pass as the switch is configured.',
    },
    sections: [
      {
        title: 'Learning by doing it',
        body: [
          'Rereading feels productive and mostly is not. Recurse makes you pull the answer from memory, spaces those pulls out, and mixes topics. Scheduling uses FSRS, an open spaced-repetition algorithm.',
          'Paths put topics in order for a goal, such as the CCNA or a software engineering internship, and keep a readiness score as you go.',
        ],
      },
      {
        title: "What's inside",
        body: [],
        facts: [
          ['Topics', '116, with 4,251 questions'],
          ['Cisco IOS labs', '41, in a simulated console with abbreviations, ? help and tab completion'],
          ['Coding challenges', '121, solved in JavaScript or Python and run in the browser'],
          ['Simulators', '38, from sorting and subnetting to spanning-tree elections'],
        ],
      },
      {
        title: 'Private by default',
        body: [
          'There is no account and no tracking. Progress stays in the browser and can be exported as a backup. It installs as an app and works offline.',
        ],
      },
    ],
  },
  {
    id: 'argus',
    name: 'Argus',
    kind: 'Live globe of public data feeds',
    year: '2026',
    summary:
      'Plots aircraft, ships, satellites, earthquakes and internet telemetry on one globe, in a browser or a terminal.',
    intro:
      'One engine, several front ends: a 3D globe on a desktop or phone, and a full map drawn in braille characters for a terminal over SSH. API keys stay in a proxy, so the browser never sees them.',
    stack: ['JavaScript', 'CesiumJS', 'Node.js', 'WebSocket', 'OAuth2'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/argus' }],
    credit:
      'Personal research project, built with AI assistance on top of the open-source gods-eye-view by Bilawal Sidhu (MIT).',
    thumb: {
      src: 'argus-card',
      alt: 'The Argus globe showing the Americas with numbered aircraft around it.',
    },
    shot: {
      src: 'argus-globe',
      alt: 'The Argus globe in a browser: North and South America with numbered aircraft, a layer list on the left and a contact list on the right.',
      caption: 'In a browser, on the built-in demo data.',
    },
    extraShot: {
      src: 'argus',
      height: 898,
      alt: 'The Argus terminal version: a world map drawn in braille dots with aircraft, earthquakes and city names, and a list of data layers on the right.',
      caption: 'The same engine in a terminal, also on demo data. No GPU needed.',
    },
    sections: [
      {
        title: 'One engine, many screens',
        body: [
          'The data engine knows nothing about screens. Each front end is a separate shell on top of it: phone, desktop, terminal and an Android Auto view. Nothing in the core assumes a mouse, a keyboard or a desktop GPU.',
          'Every layer follows the same steps. It fetches records, reduces them to an id, a position, a type and some details, then draws them. That is what lets aircraft, storms and BGP routing changes share one map.',
        ],
      },
      {
        title: 'Keys stay on the server side',
        body: [
          'Every feed goes through a local proxy that holds the API keys, handles OAuth2 tokens, and caps calls to metered services. The browser never sees a key.',
          'It only reads data that is already public. It does not look up people, read license plates, or send traffic to a host.',
        ],
      },
    ],
  },
  {
    id: 'switch-vis',
    name: 'switch-vis',
    kind: 'Switch front-panel visualizer',
    year: '2026',
    summary: 'Point it at a network switch and see every port the way the switch sees it.',
    intro:
      'Reads a real switch over SNMP, SSH or a serial cable and lights up its front panel: link, VLAN, speed, PoE, err-disabled. Made for standing in a wiring closet and asking which of these 48 jacks is the one.',
    stack: ['Python', 'SNMP', 'SSH', 'Serial', 'Cisco IOS'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/switch-vis-v2' }],
    credit: 'Personal project, built with AI assistance.',
    thumb: {
      src: 'switch-vis-card',
      alt: 'Two switches drawn as rows of numbered ports, colored green, red, amber or dark by status.',
    },
    shot: {
      src: 'switch-vis',
      alt: 'The switch-vis browser dashboard: a room with four switches, each drawn as rows of numbered ports colored green, red, amber or dark by status.',
      caption: 'The browser dashboard with the simulated room that ships with the repo.',
    },
    sections: [
      {
        title: 'Ask the switch, not the spreadsheet',
        body: [
          'Port documentation goes stale. switch-vis reads the live state from the switch itself, then fills in what it learns without touching the labels and notes you wrote by hand.',
          'The SNMP client is written from scratch and has no dependencies. SSH and serial log in to Cisco IOS and parse the usual show commands. Serial matters most on the day the network is down.',
        ],
      },
      {
        title: 'Made for the rack',
        body: [
          'Search for a label, an address or a VLAN, and the matching port is spotlighted with its physical location, such as "top row, bank 3, position 2", so you can put a finger on the right jack.',
        ],
        facts: [
          ['Catalog', 'More than 100 switch models from Cisco, Aruba, Juniper, Ubiquiti and Netgear'],
          ['Works in', 'A terminal or a browser, on Linux, macOS and Windows'],
          ['Tests', '146, all passing'],
        ],
      },
    ],
  },
  {
    id: 'ks-light',
    name: 'KS Light',
    kind: 'Bluetooth light control',
    year: '2025 - 2026',
    summary:
      'Replaces the vendor app for KS Bluetooth lamps: an Android app, and a hub that shares them with the rest of the house.',
    intro:
      "Speaks the lamp's Bluetooth protocol directly, with no cloud and no account. Use the Android app on its own, or run the hub to share one lamp between a browser, Home Assistant and a Stream Deck.",
    stack: ['Flutter', 'Kotlin', 'Python', 'Bluetooth LE', 'MQTT'],
    links: [
      { label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/ks-led-controller' },
      { label: 'Android download', href: 'https://github.com/H4ch1Net/ks-led-controller/releases' },
    ],
    credit: 'Personal project, built with AI assistance.',
    thumb: {
      src: 'ks-light-card',
      alt: 'Three lamp controls glowing orange, purple and blue, each with brightness and color settings.',
    },
    shot: {
      src: 'ks-light',
      alt: 'The KS Light hub dashboard: three lamps glowing orange, purple and blue, each with power, brightness and color controls.',
      caption: 'The hub dashboard in simulation mode.',
    },
    sections: [
      {
        title: 'Honest about what it knows',
        body: [
          'These lamps never report their state. KS Light labels every status as the last command sent, and marks it unknown if a delivery fails, because a wrong reading is worse than none.',
          'The protocol was reverse-engineered from the lamps and the vendor app. The docs say which models were tested on real hardware and which were not.',
        ],
      },
      {
        title: 'One lamp, many controllers',
        body: [
          'A lamp accepts a single Bluetooth connection. The hub owns it, queues commands for each light, and offers an authenticated local API to everything else: the dashboard, Home Assistant over MQTT, a Stream Deck plugin, and buttons on a Raspberry Pi or ESP32.',
        ],
      },
    ],
  },
  {
    id: 'bagley',
    name: 'Bagley',
    kind: 'Local-first AI assistant',
    year: '2024 - present',
    summary:
      'A personal assistant that runs a language model on your own computer and asks before it changes anything.',
    intro:
      'Searches the web, works with your files, runs scheduled tasks and remembers what you tell it, using a model on your own machine. Anything that changes something waits for your approval, and every file edit can be undone.',
    stack: ['Python', 'FastAPI', 'WebSocket', 'SQLite', 'Ollama', 'MCP'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/bagley-assistant' }],
    credit: 'Personal project, built with AI assistance.',
    thumb: {
      src: 'bagley-card',
      alt: 'Bagley asking for permission before it writes a file, with Deny, Always allow and Allow buttons.',
    },
    shot: {
      src: 'bagley',
      alt: 'Bagley asking for permission before writing a file: the chat shows the file path and contents with Deny, Always allow and Allow buttons.',
      caption: 'Nothing is written until you allow it. Shown with the scripted demo model.',
    },
    sections: [
      {
        title: 'It asks first',
        body: [
          'File changes, shell commands, Python scripts and new scheduled tasks all stop and wait for you. File edits are journaled, so a bad one can be reverted from the chat.',
          'The server listens only on your machine, rejects requests from other websites, and keeps file tools inside one workspace folder. Shell and Python are off until you turn them on.',
        ],
      },
      {
        title: 'Your machine first, the cloud last',
        body: [
          'Each request goes to the first GPU machine that answers, then this computer, then any others you own, and only then to a hosted API, if you added a key. Every reply names the machine that produced it.',
          'A built-in benchmark tests the models you have on tool-use tasks and picks the best one for each machine.',
        ],
      },
    ],
  },
]

// Smaller or private work, listed below the featured projects.
export const MORE_PROJECTS = [
  {
    name: 'Autonomous rover',
    kind: 'NASA NCAS 2026',
    text: 'Gyro-corrected driving, obstacle detours, tape detection and path retrace for a LEGO EV3 rover. I wrote the code; a teammate handled design and math. The docs and simulator were AI-assisted.',
    stack: 'Python, MicroPython, ev3dev',
    href: 'https://github.com/H4ch1Net/NCAS26-RedGiant-Jarvis',
  },
  {
    name: 'Nexus',
    kind: 'CTF and security toolkit',
    text: 'A terminal toolkit that runs offline: identify ciphers and encodings, read image metadata, query logs, and recognize the language of a code snippet. Installs with pipx.',
    stack: 'Python, DuckDB',
    note: 'AI-assisted cleanup and tests',
    href: 'https://github.com/H4ch1Net/Nexus',
  },
  {
    name: 'NERD',
    kind: 'Network equipment inventory, at work',
    text: 'A menu-driven command line over a JSON file for tracking switches, purchase orders, serial numbers and asset details. Standard library only.',
    stack: 'Python',
    note: 'Co-built with another apprentice',
  },
  {
    name: 'Memory Threads',
    kind: 'PS/NExT Vibe-a-thon 2026',
    text: 'Turns a style, colors and artwork into four apparel mockups, with front and back views and export to PNG, PDF, PowerPoint and SVG.',
    stack: 'React, Vite',
    note: 'Private repo',
  },
  {
    name: 'job-hunter',
    kind: 'Job search automation',
    text: 'Collects listings from Adzuna, USAJobs, The Muse and RemoteOK, scores them with a language model, and shows the results in a local dashboard.',
    stack: 'Python, SQLite',
    note: 'Private repo',
  },
]

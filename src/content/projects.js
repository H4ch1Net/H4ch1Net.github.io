// The projects. Each one has a page at /work/<id>/. Every claim here is checked
// against the project's own repo; if you change one, check it there first.
//
//   group    where it goes on the home page: 'lead', 'ai' (a card) or 'more'
//            (one line)
//   summary  one sentence: the home page card and the top of the project page
//   intro    the opening paragraph of the project page
//   shot     full capture in public/work/, made from the real app
//   thumb    a closer crop of it for the home page (see scripts/make-shots.py)
//   clip     a short clip to show on the home page instead (see scripts/make-clips.py)
//   loop     a recording of the app in use, for the home page (see scripts/make-loops.js)
//   part     for the home page: one line on what is worth a look, and one number

const ROVER_PHOTO = {
  src: 'rover',
  alt: 'The real rover on a red tablecloth: a white LEGO EV3 computer on top, two round sensor eyes in front, a wheel on each side and a gray claw held out to one side.',
  caption: 'The finished rover.',
}

export const PROJECTS = [
  {
    id: 'rover',
    group: 'lead',
    name: 'Autonomous rover',
    kind: 'NASA NCAS 2026',
    year: 'Jan 2026',
    summary: 'A LEGO rover that sweeps a field, goes around an obstacle and drives itself home.',
    home: [
      [
        'It stays inside the line.',
        "My team's rover covers a marked field on its own and stops when it sees the edge. I wrote the code.",
      ],
      [
        'It turns too far, then fixes it.',
        'Momentum can carry a turn a few degrees past its mark. The program waits, reads the gyro and nudges the rover back.',
      ],
    ],
    intro:
      'It drives six lanes, goes around an obstacle zone, stops if it sees the blue tape, then backs its way home. All it knows is how far its wheels have turned, which way the gyro says it points, and the color of the floor.',
    stack: ['Python', 'MicroPython', 'Pybricks', 'LEGO EV3'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/NCAS26-RedGiant-Jarvis' }],
    credit:
      'I wrote the code for the competition; a teammate handled design and math. AI later tidied it for GitHub and wrote the docs and the simulator.',
    thumb: ROVER_PHOTO,
    clips: [
      {
        src: 'rover-edge',
        alt: 'The rover drives up to a strip of pink paper on the floor. When its sensor reaches the paper it stops, backs up and turns around.',
        caption: 'The real rover at the edge of a test field. Pauses are cut.',
      },
      {
        src: 'rover-turn',
        alt: 'The rover turns around on the spot, stops, and turns back a little. Two lines drawn on the floor show its heading before and after.',
        caption: 'The end is slowed down. Amber is where the turn stopped, white is after the correction.',
      },
    ],
    opener: 'rover-edge',
    sections: [
      {
        title: 'One full run',
        wide: true,
        viewer: true,
        body: [
          'Out, around the obstacle zone, and home again. By eye, the real rover stayed close to this route. Drag to look around.',
        ],
      },
      {
        title: 'Staying inside',
        body: [
          'A color sensor hangs in front of the right wheel and looks at the floor. One reading is not enough, because a scuff can look blue for a moment. The rover stops after two in a row, about 20 milliseconds apart.',
        ],
        code: `def edge_color_seen(state):
    c = color.color()
    if c in EDGE_COLORS:
        state["edge_count"] += 1
    else:
        state["edge_count"] = 0
    return state["edge_count"] >= COLOR_DEBOUNCE`,
        clips: [
          {
            src: 'rover-first',
            alt: 'An early build of the rover drives toward a strip of yellow paper on the floor and rolls over it without stopping.',
            caption: 'An early build drives straight over the edge.',
          },
          {
            src: 'rover-edge',
            alt: 'The finished rover drives up to a strip of pink paper. When the blue light of its sensor reaches the paper it stops, backs up and turns around.',
            caption: 'The finished one stops, backs up and turns.',
          },
        ],
        note: 'Strips of paper stand in for the tape in both tests.',
      },
      {
        title: 'Turning too far, then back',
        body: [
          'The motors brake within 2 degrees of the target, but the rover is still moving and can swing past it. So every turn ends with a check: wait 200 milliseconds, read the gyro again, and if it is more than 2 degrees off, nudge it back slowly.',
        ],
        clips: [
          {
            src: 'rover-turn',
            alt: 'The rover turns around on the spot, stops, and turns back a little. Two lines drawn on the floor show its heading before and after.',
            caption:
              'Turning around in a test run, slowed down at the end. Amber is where the turn stopped, white is after the correction. Both are measured from the video.',
          },
        ],
        code: `# Fine-tune correction pass
while abs(gyro.angle() - target) > TURN_TOL:
    angle = gyro.angle()
    error = target - angle

    speed = int(KP_TURN * abs(error))
    speed = max(MIN_TURN_SPEED, min(TURN_SLOW, speed))

    if error > 0:
        left_motor.run(speed)
        right_motor.run(-speed)
    else:
        left_motor.run(-speed)
        right_motor.run(speed)

    wait(20)`,
      },
      {
        title: 'Driving straight',
        body: [
          'Two motors never turn at exactly the same speed, so a rover left alone drifts to one side. Up to 50 times a second, this loop compares the gyro with the heading it started on and steers back toward it. The gyro reports whole degrees, so 1 degree is the smallest error it can correct.',
        ],
        code: `err = gyro.angle() - target_heading
if abs(err) < HEADING_DEADBAND:
    err = 0

turn_rate = clamp(-KP_TURNRATE * err, -MAX_TURNRATE, MAX_TURNRATE)

robot.drive(direction * speed, turn_rate)`,
      },
      {
        title: 'Getting home',
        body: [
          'Every move goes on a list as it happens. A drive is saved as the distance the wheels covered, not the distance that was asked for, so the list is still right if the tape cuts a lane short. The way back is that list in reverse, with left and right swapped and every drive negative, so the rover backs up the whole way.',
        ],
        code: `def invert_move(move):
    kind, val = move
    if kind == "drive":
        return ("drive", -val)
    if kind == "turnL":
        return ("turnR", 0)
    if kind == "turnR":
        return ("turnL", 0)
    return move`,
      },
      {
        title: 'From a whiteboard',
        body: [
          'We drew the rover and listed the functions it needed before building anything. Not all of it made the final program: it finds its way home, but it never looks for rocks. It collects the ones it drives over, in a skirt of tank tread under the body.',
        ],
        shots: [
          {
            src: 'rover-sketch',
            height: 534,
            alt: 'A side view of the rover, drawn by hand: a box on wheels with a sonar on an arm in front, a light sensor facing the floor and a net at the back.',
            caption: 'The first drawing. The whiteboard is shown with its colors inverted.',
          },
          {
            src: 'rover-plan',
            height: 880,
            alt: 'A hand-written checklist titled Functions To Code. Power to wheels, mineral identification and basic movement commands are ticked. Next to it: if nothing, forward; elif bound, stop; elif rock, collect.',
            caption: 'The list during the build, with the first three done.',
          },
          { ...ROVER_PHOTO },
        ],
        clips: [
          {
            src: 'rover-rocks',
            alt: 'The rover drives across a carpet and over three rocks in a row. The rocks end up inside the black skirt under its body.',
            caption: 'Three rocks, before it had the claw.',
          },
        ],
      },
      {
        title: 'What I would change',
        body: [],
        facts: [
          [
            'Track one heading',
            'Each turn is measured from wherever the last one ended, so small errors can add up over a run. One heading for the whole run would stop that.',
          ],
          [
            'Plan again after an edge',
            'Seeing blue makes the rover stop, back up and turn, but the main loop is not told. The rest of the sweep should be planned again from there.',
          ],
          [
            'Watch the tape on the way home',
            'The color sensor is only checked on the way out. Coming back, the rover trusts its list.',
          ],
          [
            'Fix a setting that does nothing',
            'The steering ignores errors under 0.8 degrees, but the gyro only reports whole degrees. The limit has to be above 1 to have any effect.',
          ],
          [
            'Sense the obstacle',
            'The detour is at a fixed place in the code. The rover has a distance sensor on the front, but this program never reads it.',
          ],
        ],
      },
      {
        title: 'Testing without the rover',
        body: [
          'The repo has a simulator that runs the same program file on a computer. It checks the logic, not exact positions. It found a sign error in a second program, for triangular fields: on every other lane, the rover would have driven backwards out of the field.',
        ],
      },
    ],
  },
  {
    id: 'lunar-navigator',
    group: 'ai',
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
    credit:
      'Solo project, built in a weekend under the team name Shackleton Ridge, AI assisted. Not an official NASA product.',
    loop: {
      src: 'loop-lunar',
      glow: 'amber',
      alt: 'The navigator playing 29 days in a few seconds: the Sun circles just above a jagged lunar horizon while the Earth sinks below it and comes back.',
    },
    part: [
      'A month of Sun and Earth over real terrain, computed in the browser.',
      '0.0002°',
      'largest difference from JPL Horizons, over 832 values',
    ],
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
          'Take a landing at Mons Mouton Plateau on 16 December 2026. Waiting three days nearly doubles the sunlight of a 6.5-day stay. Keeping the date and moving half a kilometer north takes it from 53% to 100%.',
        ],
      },
      {
        title: 'How it works',
        body: [
          "A Python pipeline takes Sun and Earth positions from NASA's SPICE toolkit and traces the skyline in 720 directions from each site over LOLA elevation models of the Moon.",
          'The browser does the rest. Click anywhere south of 80.5° S and it computes the terrain horizon for that point in about a quarter of a second. Every scenario lives in the page link, so sharing one is copying the address.',
        ],
        clips: [
          {
            src: 'lunar-map',
            alt: "The Moon's south pole seen from above, colored by sunlight. The pointer zooms in on a crater and picks a spot beside it. The app then shows the terrain horizon there, with a peak 15 degrees high and both the Sun and the Earth hidden behind it.",
            caption: 'From this spot, on 25 December 2026, the terrain hides both the Sun and the Earth.',
          },
        ],
      },
      {
        title: 'Checking the numbers',
        body: ['The results are compared with outside sources, and one of those checks runs live in your browser.'],
        facts: [
          ['Against JPL Horizons', 'Sun and Earth within 0.0002° across 832 values at 6 sites'],
          [
            'Against a published sunlight study',
            'Gläser et al. 2018: 4 of 5 points within about 1 percentage point, the other within 2.6',
          ],
          [
            "Against NASA's 18.6-year maps",
            'Median difference 3.1 percentage points for the Sun and 0.5 for Earth, over 14 sites. Sharp peaks differ more.',
          ],
          ['Known limit', 'Terrain errors of a few meters can move a grazing sunrise by hours'],
        ],
      },
    ],
  },
  {
    id: 'sentryd',
    group: 'ai',
    name: 'sentryd',
    kind: 'Network anomaly detector',
    year: '2026',
    summary:
      'Reads network traffic, flags attacks with rules you can check, and shows the evidence behind every alert.',
    intro:
      'Replay a capture or listen live. Six rules look for port scans, ARP spoofing, command-and-control beacons, traffic spikes, known-bad ports and your own YAML signatures. Every alert comes with a confidence score and the numbers that set it off.',
    stack: ['Python', 'FastAPI', 'SQLite', 'scapy', 'Docker', 'pytest'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/sentryd' }],
    credit: 'Personal project, AI assisted.',
    loop: {
      src: 'loop-sentryd',
      glow: 'coral',
      alt: 'A capture file is dropped into sentryd. Seconds later the case opens with a risk score of 77 out of 100, then the evidence and the stages of the attack.',
    },
    part: [
      'Same capture in, same alerts out. AI can explain an alert but never decides one.',
      '220',
      'automated tests, none of which need a network',
    ],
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
          'Every run becomes a case. Alerts from one source are grouped, put in kill-chain order and scored from 0 to 100 using named factors, so the score can be read line by line.',
          'You work a case from the web console or the command line, mark each alert with a verdict, and export the result as CSV, JSON or a Markdown report.',
        ],
      },
      {
        title: 'How it was tested',
        body: [
          'There are 220 automated tests, and they run without a network. Rules are fed hand-built events and small captures, including one of ordinary traffic that has to raise no alerts.',
          "One bug they now guard against: the demo attack came out in the wrong order. The scan touched a watched port on its way past, and that was counted as a separate, earlier stage. A hit that is one of a scan's own probes now counts as part of the scan.",
        ],
      },
    ],
  },
  {
    id: 'recurse',
    group: 'ai',
    name: 'Recurse',
    kind: 'Learning app with spaced repetition',
    year: '2026',
    summary:
      'A study app that brings each topic back right before you forget it, with a simulated Cisco console built in.',
    intro:
      'Short lessons, then practice: type the command, write the function, configure the router. A scheduler tracks every card, lab and challenge and brings it back before it fades. Runs in the browser, with no account.',
    stack: ['React', 'Vite', 'FSRS', 'Pyodide', 'PWA'],
    links: [
      { label: 'Open the live app', href: 'https://recurse-2ndl.netlify.app' },
      { label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/Recurse' },
    ],
    credit: 'Personal project, AI assisted.',
    loop: {
      src: 'loop-recurse',
      glow: 'green',
      alt: 'A Cisco lab in Recurse: commands are typed into a simulated switch and the checks beside it turn green one after another until the lab is passed.',
    },
    part: [
      'A switch you can configure without owning one. It checks your work as you type.',
      '41',
      'Cisco labs, next to 121 coding challenges',
    ],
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
          'Rereading feels productive but does little for memory. Recurse makes you pull the answer from memory, spaces those pulls out, and mixes topics. Scheduling uses FSRS, an open spaced-repetition algorithm.',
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
        clips: [
          {
            src: 'recurse-code',
            alt: 'A coding challenge in Recurse, Maximum Subarray. A first solution passes two of three example tests. After one line is changed, all three pass.',
            caption: 'The first try fails when every number is negative. Changing one line fixes it.',
          },
        ],
      },
      {
        title: 'Private by default',
        body: [
          'There is no account and no tracking. Progress stays in the browser and can be exported as a backup. It installs as an app and works offline.',
        ],
      },
      {
        title: 'How it was tested',
        body: [
          'Every coding challenge ships with a solution in JavaScript and one in Python, and a script runs both against all of its tests. That runs on every push, along with tests for the simulated console and a check of every topic file.',
        ],
      },
    ],
  },
  {
    id: 'bagley',
    group: 'more',
    name: 'Bagley',
    kind: 'Local-first AI assistant',
    year: '2024 - present',
    summary:
      'A personal assistant that runs a language model on your own computer and asks before it edits a file or runs a command.',
    intro:
      'Searches the web, works with your files, runs scheduled tasks and remembers what you tell it, using a model on your own machine. File edits and commands wait for your approval, and every file edit can be undone.',
    stack: ['Python', 'FastAPI', 'WebSocket', 'SQLite', 'Ollama', 'MCP'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/bagley-assistant' }],
    credit: 'Personal project, AI assisted.',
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
      {
        title: 'How it was tested',
        body: [
          'About 480 tests run on every push to main, most of them on Linux, macOS and Windows. A scripted server stands in for the language model, so they need no model and no network.',
        ],
      },
    ],
  },
  {
    id: 'switch-vis',
    group: 'more',
    name: 'switch-vis',
    kind: 'Switch front-panel visualizer',
    year: '2026',
    summary: 'Point it at a network switch and see every port the way the switch sees it.',
    intro:
      'Reads a real switch over SNMP, SSH or a serial cable and lights up its front panel: link, VLAN, speed, PoE, err-disabled. Made for standing in a wiring closet and asking which of these 48 jacks is the one.',
    stack: ['Python', 'SNMP', 'SSH', 'Serial', 'Cisco IOS'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/switch-vis-v2' }],
    credit: 'Personal project, AI assisted.',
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
        title: 'Reads the switch itself',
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
    id: 'argus',
    group: 'more',
    name: 'Argus',
    kind: 'Live globe of public data feeds',
    year: '2026',
    summary:
      'Plots aircraft, ships, satellites, earthquakes and internet telemetry on one globe, in a browser or a terminal.',
    intro:
      'One engine, several front ends: a 3D globe on a desktop or phone, and a full map drawn in braille characters for a terminal over SSH. API keys stay in a proxy, so the browser never sees them.',
    stack: ['JavaScript', 'CesiumJS', 'Node.js', 'WebSocket', 'OAuth2'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/H4ch1Net/argus' }],
    credit: 'Personal research project, AI assisted, built on the open-source gods-eye-view by Bilawal Sidhu (MIT).',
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
    id: 'ks-light',
    group: 'more',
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
    credit: 'Personal project, AI assisted.',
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
          'These lamps never report their state. KS Light labels every status as the last command sent, and marks it unknown if a delivery fails.',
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
]

// Projects without a page here. Listed after the ones with `group: 'more'`.
export const MORE_PROJECTS = [
  {
    name: 'Nexus',
    kind: 'Offline toolkit for ciphers, image metadata and logs',
    note: 'AI-assisted cleanup and tests',
    href: 'https://github.com/H4ch1Net/Nexus',
  },
]

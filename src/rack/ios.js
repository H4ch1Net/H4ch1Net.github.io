// A small IOS-style command line over the switch in switch.js. Commands can be
// shortened the way IOS allows ("sh int st"), `?` lists what fits, and Tab
// completes. run() returns lines of text; it never touches the DOM.
import { PORT_COUNT, STATUS, longName, shortName } from './switch.js'

// Columns the full `show interfaces status` table needs.
export const WIDE = 80

// Each command is a list of words; <if> stands for an interface name.
const EXEC = [
  { words: ['show', 'interfaces', 'status'], help: 'Projects, port by port', run: showStatus },
  { words: ['show', 'interfaces', '<if>'], help: 'One port in detail', run: showInterface },
  { words: ['show', 'version'], help: 'Who runs this switch', run: showVersion },
  { words: ['show', 'inventory'], help: 'Certifications and degrees', run: showInventory },
  { words: ['show', 'cdp', 'neighbors'], help: 'Where else to find me', run: showNeighbors },
  { words: ['show', 'logging'], help: 'Recent link events', run: showLogging },
  { words: ['configure', 'terminal'], help: 'Configure a port', run: s => enter(s, 'config') },
  { words: ['clear'], help: 'Clear the screen', run: () => ({ clear: true, lines: [] }) },
  { words: ['reload'], help: 'Put every cable back', run: () => ({ reload: true, lines: ['Reload requested.'] }) },
  { words: ['exit'], help: 'Leave this mode', run: s => leave(s) },
]
const CONFIG = [
  { words: ['interface', '<if>'], help: 'Pick a port', run: (s, a) => enter(s, 'if', a.port) },
  { words: ['end'], help: 'Back to the prompt', run: s => enter(s, 'exec') },
  { words: ['exit'], help: 'Leave this mode', run: s => leave(s) },
]
const INTERFACE = [
  { words: ['shutdown'], help: 'Turn the port off', run: s => (s.sw.shutdown(s.port), { lines: [] }) },
  { words: ['no', 'shutdown'], help: 'Turn the port on', run: s => (s.sw.noShutdown(s.port), { lines: [] }) },
  ...CONFIG,
]
const MODES = { exec: EXEC, config: CONFIG, if: INTERFACE }
const PROMPTS = { exec: '#', config: '(config)#', if: '(config-if)#' }

export function createSession(sw, info) {
  return { sw, info, mode: 'exec', port: null }
}

export const prompt = session => `${session.info.hostname}${PROMPTS[session.mode]}`

function enter(session, mode, port = null) {
  session.mode = mode
  session.port = port
  const lines = mode === 'config' ? ['Enter configuration commands, one per line.  End with CNTL/Z.'] : []
  return { lines }
}

function leave(session) {
  if (session.mode === 'if') return (enter(session, 'config'), { lines: [] })
  return enter(session, 'exec')
}

// "gi1/0/3", "g1/0/3", "GigabitEthernet1/0/3" and "gi 1/0/3" all name port 3.
export function parsePort(text) {
  const m = /^g[a-z]*\s*1\/0\/(\d{1,2})$/i.exec(text.trim())
  const n =
    m &&
    'gigabitethernet'.startsWith(
      text
        .trim()
        .match(/^[a-z]+/i)[0]
        .toLowerCase()
    )
      ? Number(m[1])
      : NaN
  return n >= 1 && n <= PORT_COUNT ? n : null
}

function tokenize(input) {
  // Join "gi 1/0/3" into one word so <if> always matches a single token.
  return input
    .trim()
    .replace(/\b(g[a-z]*)\s+(?=1\/0\/)/i, '$1')
    .split(/\s+/)
    .filter(Boolean)
}

const fits = (word, token) => (word === '<if>' ? parsePort(token) !== null : word.startsWith(token.toLowerCase()))

function match(session, tokens) {
  return MODES[session.mode].filter(c => tokens.length <= c.words.length && tokens.every((t, i) => fits(c.words[i], t)))
}

export function run(session, input, cols = 80) {
  const raw = input.trim()
  if (!raw || raw.startsWith('!')) return { lines: [] }
  if (/^(\?|help)$/i.test(raw)) return { lines: help(session, []) }
  if (raw.endsWith('?')) return { lines: help(session, tokenize(raw.slice(0, -1))) }

  let tokens = tokenize(raw)
  if (session.mode !== 'exec' && 'do'.startsWith(tokens[0].toLowerCase()) && tokens.length > 1) {
    const saved = { mode: session.mode, port: session.port }
    session.mode = 'exec'
    const result = run(session, tokens.slice(1).join(' '), cols)
    Object.assign(session, saved)
    return result
  }

  const options = match(session, tokens)
  // "show i" could be interfaces or inventory, so IOS refuses to guess.
  if (tokens.some((_, i) => new Set(options.map(c => c.words[i])).size > 1))
    return { lines: [`% Ambiguous command:  "${raw}"`] }
  const full = options.filter(c => c.words.length === tokens.length)
  if (full.length) {
    const at = full[0].words.indexOf('<if>')
    return full[0].run(session, { port: at >= 0 ? parsePort(tokens[at]) : null, cols })
  }
  if (options.length > 0) return { lines: ['% Incomplete command.', ...help(session, tokens)] }

  // Point at the first word that matches nothing, like IOS does.
  let good = 0
  while (good < tokens.length && match(session, tokens.slice(0, good + 1)).length > 0) good++
  const offset = prompt(session).length + (good ? tokens.slice(0, good).join(' ').length + 1 : 0)
  return { lines: [`${' '.repeat(offset)}^`, "% Invalid input detected at '^' marker.", 'Type ? to see the commands.'] }
}

function help(session, tokens) {
  const options = match(session, tokens)
  if (!options.length) return ['% Unrecognized command']
  const width = Math.max(...options.map(c => c.words.join(' ').length)) + 2
  return options.map(c => `  ${c.words.join(' ').replace('<if>', 'gi1/0/N').padEnd(width)} ${c.help}`)
}

// Finish the last word if only one word fits.
export function complete(session, input) {
  const tokens = tokenize(input)
  if (!tokens.length || /\s$/.test(input)) return input
  const next = new Set(match(session, tokens).map(c => c.words[tokens.length - 1]))
  if (next.size !== 1) return input
  const [word] = next
  if (word === '<if>') return input
  return [...tokens.slice(0, -1), word].join(' ') + ' '
}

/* Output ------------------------------------------------------------- */

const pad = (text, width) =>
  String(text)
    .slice(0, width - 1)
    .padEnd(width)

function portName(session, port) {
  const cable = port.cable && session.sw.cable(port.cable)
  return cable ? cable.name : ''
}

function showStatus(session, { cols }) {
  const { sw, info } = session
  const wide = cols >= WIDE
  // Below 38 columns (a small phone) the name column gives up its padding.
  const [portCol, nameCol] = wide ? [10, 19] : cols >= 38 ? [10, 17] : [9, 11]
  const head = pad('Port', portCol) + pad('Name', nameCol)
  const lines = [wide ? `${head}Status       Vlan       Duplex  Speed Type` : `${head}Status`]
  for (const port of sw.ports) {
    const status = sw.status(port.n)
    // List every patched or faulty port, then sum up the empty ones.
    if (!port.cable && status === STATUS.notconnect) continue
    let line = pad(shortName(port.n), portCol) + pad(portName(session, port), nameCol)
    if (wide) {
      const project = port.cable && info.projects[port.cable]
      const up = status === STATUS.connected
      line += pad(status, 13) + pad(project?.vlan ?? 1, 11)
      line += up ? 'a-full  a-1000 ' : '  auto   auto  '
      line += project?.type ?? 'Not Present'
    } else line += status
    lines.push(line)
  }
  const empty = sw.ports.filter(p => !p.cable && sw.status(p.n) === STATUS.notconnect).length
  lines.push('', `${empty} more ports are empty.`)
  return { lines }
}

function showInterface(session, { port: n }) {
  const { sw, info } = session
  const port = sw.port(n)
  const status = sw.status(n)
  const project = port.cable && info.projects[port.cable]
  const admin = port.shut ? 'administratively down' : status === STATUS.connected ? 'up' : 'down'
  const proto = status === STATUS.connected ? 'up (connected)' : `down (${status})`
  const lines = [`${longName(n)} is ${admin}, line protocol is ${proto}`]
  if (project) {
    lines.push(`  Description: ${project.name}`, `  ${project.summary}`)
    if (project.url) lines.push({ text: `  ${project.label}`, href: project.url })
  } else {
    lines.push('  Nothing is patched into this port.')
  }
  return { lines }
}

const facts = key => session => ({ lines: session.info[key] })
function showVersion(session) {
  return facts('version')(session)
}
function showInventory(session) {
  return facts('inventory')(session)
}
function showNeighbors(session) {
  return facts('neighbors')(session)
}

function showLogging(session) {
  const log = session.sw.log.slice(-12)
  return { lines: log.length ? log.map(l => l.line) : ['Log buffer is empty. Pull a cable and look again.'] }
}

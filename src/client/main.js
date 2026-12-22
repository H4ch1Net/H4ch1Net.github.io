// All the JavaScript the site ships. Pages work without it: this adds the light
// switch, the copy button, and the live rack on the home page.
import '../styles/base.css'
import '../styles/rack.css'
import '../styles/pages.css'

const root = document.documentElement

/* Light switch ------------------------------------------------------- */

const lights = document.querySelector('[data-lights]')
const dark = matchMedia('(prefers-color-scheme: dark)')
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : dark.matches)

function showLights() {
  lights.setAttribute('aria-pressed', String(!isDark()))
  lights.title = isDark() ? 'Turn the lights on' : 'Turn the lights off'
}

lights.hidden = false
lights.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark'
  root.dataset.theme = next
  try {
    localStorage.setItem('theme', next)
  } catch {
    // Storage can be blocked. The switch still works for this page.
  }
  showLights()
})
dark.addEventListener('change', showLights)
showLights()

/* Copy button -------------------------------------------------------- */

for (const button of document.querySelectorAll('[data-copy]')) {
  if (!navigator.clipboard) continue
  button.hidden = false
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      button.textContent = 'Copied'
    } catch {
      button.textContent = 'Press Ctrl+C'
      getSelection().selectAllChildren(button.previousElementSibling)
    }
    setTimeout(() => (button.textContent = 'Copy'), 2000)
  })
}

/* Rack --------------------------------------------------------------- */

const rack = document.querySelector('[data-rack-root]')
if (rack) {
  const data = JSON.parse(rack.querySelector('[data-rack-data]').textContent)
  import('../rack/client.js').then(({ startRack }) => startRack(rack, data))
}

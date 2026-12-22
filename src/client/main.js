// All the JavaScript the site ships. Every page works without it.
import '../styles/base.css'
import '../styles/pages.css'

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

/* Link lights -------------------------------------------------------- */

// The hero photo has two more exposures, each with a third of the link lights
// off. Showing one for a moment makes those lights blink, glow and all. It runs
// for under five seconds, so it never needs a pause button.
const hero = document.querySelector('[data-lights]')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const wide = matchMedia('(min-width: 800px)')

if (hero && wide.matches && !calm.matches && !navigator.connection?.saveData) {
  addEventListener('load', () => blink(hero), { once: true })
}

async function blink(hero) {
  const photo = hero.querySelector('img')
  const off = photo.currentSrc.match(/-(\d+)\.(\w+)$/)
  if (!off) return
  const frames = ['a', 'b'].map(group => {
    const img = new Image()
    img.src = `/render/hero-off-${group}-${off[1]}.${off[2]}`
    img.alt = ''
    img.className = 'hero__off'
    return img
  })
  try {
    await Promise.all(frames.map(img => img.decode()))
  } catch {
    return // The lights just stay on.
  }
  hero.append(...frames)
  const end = performance.now() + 4600
  const step = () => {
    const done = performance.now() > end || calm.matches
    const pick = done ? -1 : Math.floor(Math.random() * 3)
    frames.forEach((img, i) => img.classList.toggle('is-on', i === pick))
    if (!done) setTimeout(step, 60 + Math.random() * 170)
  }
  step()
}

// Every page works without JavaScript. The live scene and the badges are loaded
// only where they can run.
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

/* Clips -------------------------------------------------------------- */

const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData

for (const video of document.querySelectorAll('.clip video')) {
  const button = video.nextElementSibling
  let wanted = !still
  const label = () => {
    button.className = video.paused ? 'is-paused' : ''
    button.ariaLabel = video.paused ? 'Play clip' : 'Pause clip'
  }
  const play = () => video.play().catch(() => {})

  video.controls = false
  video.muted = true
  button.hidden = false
  label()
  video.addEventListener('play', label)
  video.addEventListener('pause', label)
  button.addEventListener('click', () => {
    wanted = video.paused
    if (wanted) play()
    else video.pause()
  })
  new IntersectionObserver(
    ([seen]) => {
      if (!seen.isIntersecting) video.pause()
      else if (wanted) play()
    },
    { threshold: 0.4 }
  ).observe(video)
}

/* Charts that run once, when they are first seen ------------------------ */

const reveal = new IntersectionObserver(
  entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      target.classList.add('is-seen')
      reveal.unobserve(target)
    }
  },
  { threshold: 0.45 }
)
for (const el of document.querySelectorAll('[data-reveal]')) reveal.observe(el)

/* The live scene and the badges ----------------------------------------- */

const stage = document.querySelector('.stage')
const short = !matchMedia('(min-height: 540px)').matches

if (stage) {
  // Without the scene the photo stays, and the page is as short as it looks.
  const giveUp = () => stage.classList.add('is-still')
  if (still || short) giveUp()
  else
    import('./scene/hero.js')
      .then(({ startHero }) => startHero(stage))
      .catch(error => {
        giveUp()
        console.info('The live scene is off:', error.message)
      })
}

const run = document.querySelector('[data-run]')
if (run && !still)
  import('./scene/viewer.js')
    .then(({ startViewer }) => startViewer(run))
    .catch(error => console.info('The live scene is off:', error.message))

const medals = document.querySelectorAll('.medal')
if (medals.length && !still) import('./medals.js').then(({ startMedals }) => startMedals([...medals])).catch(() => {})

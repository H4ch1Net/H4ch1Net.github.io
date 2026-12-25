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
  const name = (video.closest('figure').querySelector('figcaption') ?? video.closest('article').querySelector('h1, h3'))
    .textContent
  let wanted = !still
  const label = () => {
    button.className = video.paused ? 'is-paused' : ''
    button.ariaLabel = `${video.paused ? 'Play' : 'Pause'} clip: ${name}`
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

/* The light a recording throws on the floor: the same picture, upside down. */
for (const box of still ? [] : document.querySelectorAll('.spill')) {
  const video = box.parentElement.querySelector('video')
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 20
  const picture = canvas.getContext('2d')
  picture.setTransform(1, 0, 0, -1, 0, 20)
  box.append(canvas)
  const draw = () => picture.drawImage(video, 0, 0, 32, 20)
  let timer
  video.addEventListener('playing', () => {
    clearInterval(timer)
    timer = setInterval(draw, 120)
    draw()
    canvas.classList.add('is-live')
  })
  video.addEventListener('pause', () => clearInterval(timer))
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
// As in styles/pages.css, which makes the page longer for the scene.
const room = matchMedia('(min-height: 540px) and (prefers-reduced-motion: no-preference)')

/** Swap the scene for the photo, or back, without moving what is being read. */
function rest(on) {
  if (stage.classList.contains('is-still') === on) return
  const next = stage.nextElementSibling
  const before = next.getBoundingClientRect().top
  stage.classList.toggle('is-still', on)
  if (scrollY && before < innerHeight / 2) {
    scrollBy({ top: next.getBoundingClientRect().top - before, behavior: 'instant' })
  } else if (scrollY && on) scrollTo({ top: 0, behavior: 'instant' })
  if (!on) return
  stage.dataset.step = 0
  stage.querySelector('canvas').classList.remove('is-live')
  stage.querySelector('.field').removeAttribute('style')
  const words = stage.querySelector('.stage__first')
  words.removeAttribute('style')
  words.inert = false
  stage.querySelector('.drive').inert = true
}

if (stage) {
  let scene
  let broken = navigator.connection?.saveData
  // A link to a section scrolls there right away, so the page must have its length by then.
  if (location.hash && !document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }))
    broken = true
  const start = async () => {
    rest(broken || !room.matches)
    if (broken || !room.matches) return (await scene)?.turn(false)
    const lost = () => rest((broken = true))
    try {
      scene ??= import('./scene/hero.js').then(({ startHero }) => startHero(stage, lost))
      ;(await scene).turn(!broken && room.matches)
    } catch (error) {
      rest((broken = true))
      console.info('The live scene is off:', error.message)
    }
  }
  start()
  room.addEventListener('change', start)
}

const run = document.querySelector('[data-run]')
if (run && !still)
  import('./scene/viewer.js')
    .then(({ startViewer }) => startViewer(run))
    .catch(error => console.info('The live scene is off:', error.message))

const medals = document.querySelectorAll('.medal')
if (medals.length && !still) import('./medals.js').then(({ startMedals }) => startMedals([...medals])).catch(() => {})

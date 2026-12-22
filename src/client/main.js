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

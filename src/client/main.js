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

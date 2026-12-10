/** Fades out the note in index.html that covers the page while it loads, then removes it. */
export function hideBootNote() {
  const note = document.getElementById('boot')
  if (!note) return
  note.classList.add('gone')
  window.setTimeout(() => note.remove(), 500)
}

function isEditable(el) {
  if (!el || !el.tagName) return false
  const tag = el.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || el.isContentEditable === true
}

export function installProtection() {
  const opts = { passive: false }

  document.addEventListener('contextmenu', (e) => e.preventDefault())
  document.addEventListener('selectstart', (e) => {
    if (!isEditable(e.target)) e.preventDefault()
  })
  document.addEventListener('dragstart', (e) => e.preventDefault())
  document.addEventListener('copy', (e) => {
    if (!isEditable(e.target)) e.preventDefault()
  })

  document.addEventListener('keydown', (e) => {
    const k = (e.key || '').toLowerCase()
    const mod = e.ctrlKey || e.metaKey
    const blocked =
      /^f\d{1,2}$/.test(k) ||
      (mod && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) ||
      (mod && e.altKey && ['i', 'j', 'c'].includes(k)) ||
      (mod && ['u', 's'].includes(k)) ||
      (mod && ['+', '=', '-', '0'].includes(k))
    if (blocked) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, true)

  ;['gesturestart', 'gesturechange', 'gestureend'].forEach((name) => {
    document.addEventListener(name, (e) => e.preventDefault(), opts)
  })
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault()
  }, opts)
  document.addEventListener('wheel', (e) => {
    if (e.ctrlKey) e.preventDefault()
  }, opts)
}

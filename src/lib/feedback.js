import { loadJSON } from './storage.js'

let ctx = null

function tone(freq, ms) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    if (!ctx) ctx = new AC()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.value = 0.04
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
    osc.stop(ctx.currentTime + ms / 1000)
  } catch (e) {}
}

export function feedback(kind = 'tap') {
  const s = loadJSON('settings', {})
  if (s.haptics !== false && navigator.vibrate) {
    try {
      navigator.vibrate(kind === 'error' ? [18, 40, 18] : kind === 'success' ? 14 : 8)
    } catch (e) {}
  }
  if (s.sound) tone(kind === 'error' ? 220 : kind === 'success' ? 660 : 480, 90)
}

import { loadJSON, saveJSON } from './storage.js'

export function logActivity(type, code, detail) {
  const list = loadJSON('activity', [])
  list.unshift({ t: Date.now(), type, code: code || '', detail: detail || '' })
  saveJSON('activity', list.slice(0, 100))
}

export function getActivity() {
  return loadJSON('activity', [])
}

export function clearActivity() {
  saveJSON('activity', [])
}

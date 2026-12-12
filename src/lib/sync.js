import { useSyncExternalStore } from 'react'

let state = { status: 'idle', at: null }
const subs = new Set()

export function setSync(status) {
  state = { status, at: Date.now() }
  subs.forEach((fn) => fn())
}

function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

export function useSync() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

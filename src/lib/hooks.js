import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

export function useAsync(fn, deps = [], minMs = 260) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [tick, setTick] = useState(0)
  const fnRef = useRef(fn)
  fnRef.current = fn

  useEffect(() => {
    let alive = true
    const t0 = Date.now()
    setState((s) => (s.status === 'loading' ? s : { status: 'loading', data: s.data, error: null }))
    Promise.resolve()
      .then(() => fnRef.current())
      .then((data) => {
        const wait = Math.max(0, minMs - (Date.now() - t0))
        setTimeout(() => {
          if (alive) setState({ status: 'ready', data, error: null })
        }, wait)
      })
      .catch((error) => {
        if (alive) setState({ status: 'error', data: null, error })
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { ...state, reload }
}

export function useReady(ms = 280) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), ms)
    return () => clearTimeout(t)
  }, [ms])
  return ready
}

export function useCountUp(target, ms = 900) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    const off = document.documentElement.getAttribute('data-anim') === 'off'
    if (off || !target) {
      setVal(target || 0)
      return undefined
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(Math.round(target * eased))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return val
}

function subscribeOnline(cb) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
}

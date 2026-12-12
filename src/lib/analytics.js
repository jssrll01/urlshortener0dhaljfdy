const DAY = 86400000

function toList(o) {
  return Object.keys(o)
    .map((k) => ({ label: k, value: o[k] }))
    .sort((a, b) => b.value - a.value)
}

export function aggregate(events, days) {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
  const buckets = []
  for (let i = 0; i < days; i++) {
    buckets.push({ date: new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), value: 0 })
  }
  const dev = {}
  const ref = {}
  const codes = {}
  let total = 0
  events.forEach((e) => {
    const t = new Date(e.time)
    if (isNaN(t.getTime()) || t < start) return
    const day = new Date(t.getFullYear(), t.getMonth(), t.getDate())
    const idx = Math.round((day - start) / DAY)
    if (idx < 0 || idx >= days) return
    buckets[idx].value++
    total++
    const d = e.device || 'other'
    const r = e.referrer || 'direct'
    dev[d] = (dev[d] || 0) + 1
    ref[r] = (ref[r] || 0) + 1
    codes[e.code] = (codes[e.code] || 0) + 1
  })
  return { buckets, devices: toList(dev), referrers: toList(ref), topCodes: toList(codes), total }
}

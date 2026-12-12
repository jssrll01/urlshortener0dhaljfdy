import { memo } from 'react'
import { shortDate } from '../lib/format.js'
import { formatNumber } from '../lib/format.js'

export const LineChart = memo(function LineChart({ data, height = 130 }) {
  if (!data || !data.length) return null
  const W = 300
  const H = height
  const pad = 6
  const base = H - 18
  const max = Math.max(1, ...data.map((d) => d.value))
  const step = data.length > 1 ? (W - pad * 2) / (data.length - 1) : 0
  const pts = data.map((d, i) => [pad + i * step, base - (d.value / max) * (H - 34)])
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')
  const last = pts[pts.length - 1]
  const area = line + ' L' + last[0].toFixed(1) + ' ' + base + ' L' + pts[0][0].toFixed(1) + ' ' + base + ' Z'
  return (
    <svg className="chart" viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label="Clicks over time" key={data.length + ':' + max}>
      <path className="area" d={area} />
      <path className="line" d={line} pathLength="1" />
      <circle className="dot" cx={last[0]} cy={last[1]} r="3.5" />
      <text x={pad} y={H - 4}>{shortDate(data[0].date)}</text>
      <text x={W - pad} y={H - 4} textAnchor="end">{shortDate(data[data.length - 1].date)}</text>
      <text x={W - pad} y="9" textAnchor="end">peak {formatNumber(max)}</text>
    </svg>
  )
})

export const BarList = memo(function BarList({ items, format }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="bar-list stagger">
      {items.map((it, i) => (
        <div className="bar-row" key={it.label} style={{ '--i': i }}>
          <span className="trunc">{it.label}</span>
          <strong>{format ? format(it.value) : formatNumber(it.value)}</strong>
          <div className="bar-track"><i style={{ transform: 'scaleX(' + it.value / max + ')' }} /></div>
        </div>
      ))}
    </div>
  )
})

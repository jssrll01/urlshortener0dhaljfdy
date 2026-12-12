import { memo } from 'react'

function ChainMotif({ width = 168 }) {
  const nodes = [12, 56, 100, 144]
  return (
    <svg className="chain-motif" width={width} height="28" viewBox="0 0 168 28" fill="none" aria-hidden="true">
      {nodes.slice(0, -1).map((x, i) => (
        <line key={i} x1={x + 8} y1="14" x2={nodes[i + 1] - 8} y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" opacity="0.6" />
      ))}
      {nodes.map((x, i) => (
        <circle key={x} className="node" style={{ '--n': i }} cx={x} cy="14" r={i === 0 ? 8 : 6} fill={i === 0 ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.5" />
      ))}
    </svg>
  )
}

export default memo(ChainMotif)

import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import Button from './Button.jsx'
import { Skeleton } from './States.jsx'
import { download } from '../lib/io.js'

const QUIET = 3

export default function QRCode({ text, name = 'qr' }) {
  const [rows, setRows] = useState(null)

  useEffect(() => {
    let alive = true
    setRows(null)
    import('qrcode-generator')
      .then((mod) => {
        const qrcode = mod.default || mod
        const qr = qrcode(0, 'M')
        qr.addData(text)
        qr.make()
        const n = qr.getModuleCount()
        const out = []
        for (let r = 0; r < n; r++) {
          const row = []
          for (let c = 0; c < n; c++) row.push(qr.isDark(r, c))
          out.push(row)
        }
        if (alive) setRows(out)
      })
      .catch(() => alive && setRows(false))
    return () => {
      alive = false
    }
  }, [text])

  const geo = useMemo(() => {
    if (!rows) return null
    let d = ''
    rows.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on) d += 'M' + (c + QUIET) + ' ' + (r + QUIET) + 'h1v1h-1z'
      })
    })
    return { d, size: rows.length + QUIET * 2 }
  }, [rows])

  if (rows === false) return <p className="muted small" style={{ textAlign: 'center' }}>QR code could not be generated.</p>
  if (!geo) return <div className="qr"><Skeleton h={190} /></div>

  const savePng = () => {
    const scale = 10
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = geo.size * scale
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#14181A'
    rows.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on) ctx.fillRect((c + QUIET) * scale, (r + QUIET) * scale, scale, scale)
      })
    })
    canvas.toBlob((blob) => {
      if (!blob) return
      const href = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = href
      a.download = name + '.png'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(href), 3000)
    }, 'image/png')
  }

  const saveSvg = () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + geo.size + ' ' + geo.size + '" shape-rendering="crispEdges"><rect width="' + geo.size + '" height="' + geo.size + '" fill="#fff"/><path d="' + geo.d + '" fill="#14181A"/></svg>'
    download(name + '.svg', svg, 'image/svg+xml')
  }

  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="qr">
        <svg viewBox={'0 0 ' + geo.size + ' ' + geo.size} shapeRendering="crispEdges" role="img" aria-label="QR code">
          <rect width={geo.size} height={geo.size} fill="#FFFFFF" />
          <path d={geo.d} fill="#14181A" />
        </svg>
      </div>
      <div className="grid-2">
        <Button variant="ghost" size="sm" onClick={savePng}><Download size={16} /> PNG</Button>
        <Button variant="ghost" size="sm" onClick={saveSvg}><Download size={16} /> SVG</Button>
      </div>
    </div>
  )
}

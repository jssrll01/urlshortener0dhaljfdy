export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="row" style={{ alignItems: 'flex-end' }}>
      <div className="stack spacer" style={{ gap: 4 }}>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

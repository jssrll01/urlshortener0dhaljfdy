import { useMemo, useState } from 'react'
import { BarChart3, Info, MousePointerClick, Trash2, Trophy } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import Segmented from '../components/Segmented.jsx'
import Button from '../components/Button.jsx'
import { LineChart, BarList } from '../components/Charts.jsx'
import { EmptyState, ListSkeleton, Skeleton } from '../components/States.jsx'
import { useAsync, useCountUp, useReady } from '../lib/hooks.js'
import { useT } from '../lib/i18n.js'
import { getEvents } from '../lib/api.js'
import { aggregate } from '../lib/analytics.js'
import { clearActivity, getActivity } from '../lib/activity.js'
import { useLinks } from '../lib/store.js'
import { formatNumber, timeAgo } from '../lib/format.js'

const LABELS = { create: 'Created', update: 'Edited', trash: 'Moved to trash', restore: 'Restored', purge: 'Deleted', import: 'Imported' }

async function loadEvents() {
  try {
    const r = await getEvents()
    return { ok: true, events: r.events || [] }
  } catch (e) {
    return { ok: false, events: [] }
  }
}

function Total({ value }) {
  const n = useCountUp(value)
  return <div className="stat-value">{formatNumber(n)}</div>
}

export default function Analytics() {
  const t = useT()
  const ready = useReady(260)
  const { status, data } = useAsync(loadEvents, [])
  const { links } = useLinks()
  const [days, setDays] = useState(14)
  const [act, setAct] = useState(() => getActivity())

  const agg = useMemo(() => aggregate((data && data.events) || [], days), [data, days])
  const clicks = links.reduce((a, l) => a + (l.clicks || 0), 0)
  const top = [...links].sort((a, b) => (b.clicks || 0) - (a.clicks || 0)).slice(0, 5).filter((l) => (l.clicks || 0) > 0)
  const loading = !ready || status === 'loading'
  const offline = data && !data.ok

  return (
    <>
      <PageHeader title={t('analytics')} subtitle={t('analyticsSub')} />

      {loading ? (
        <>
          <div className="grid-2">
            {[0, 1].map((i) => <div className="card" key={i}><Skeleton w={34} h={34} r="var(--r-md)" /><div style={{ height: 12 }} /><Skeleton w="50%" h={22} /></div>)}
          </div>
          <div className="card"><Skeleton h={130} r="var(--r-md)" /></div>
          <ListSkeleton rows={3} />
        </>
      ) : (
        <>
          <div className="grid-2 stagger">
            <div className="card stat" style={{ '--i': 0 }}>
              <div className="stat-icon"><MousePointerClick size={18} /></div>
              <Total value={clicks} />
              <div className="stat-label">Total clicks</div>
            </div>
            <div className="card stat" style={{ '--i': 1 }}>
              <div className="stat-icon"><Trophy size={18} /></div>
              <div className="stat-value trunc mono" style={{ fontSize: '1.25rem' }}>{top[0] ? '/' + top[0].code : '-'}</div>
              <div className="stat-label">Top link</div>
            </div>
          </div>

          {offline && (
            <div className="dup" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
              <Info size={16} />
              <span>Detailed charts need the Google Sheets backend. Totals above come from this device.</span>
            </div>
          )}

          <Segmented
            value={days}
            onChange={setDays}
            options={[{ value: 7, label: '7 days' }, { value: 14, label: '14 days' }, { value: 30, label: '30 days' }]}
          />

          <div className="card stack">
            <div className="row"><h2 className="h2 spacer">Clicks over time</h2><span className="muted small">{formatNumber(agg.total)} in range</span></div>
            {agg.total === 0 ? (
              <EmptyState icon={BarChart3} title="No clicks yet" text="Visits to your short links will be charted here." />
            ) : (
              <LineChart data={agg.buckets} />
            )}
          </div>

          {agg.total > 0 && (
            <>
              <div className="card stack">
                <h2 className="h2">Devices</h2>
                <BarList items={agg.devices} />
              </div>
              <div className="card stack">
                <h2 className="h2">Referrers</h2>
                <BarList items={agg.referrers.slice(0, 6)} />
              </div>
            </>
          )}

          {top.length > 0 && (
            <div className="card stack">
              <h2 className="h2">Top links</h2>
              <BarList items={top.map((l) => ({ label: '/' + l.code, value: l.clicks || 0 }))} />
            </div>
          )}

          <div className="card stack">
            <div className="row">
              <h2 className="h2 spacer">Activity</h2>
              {act.length > 0 && <Button size="sm" variant="ghost" onClick={() => { clearActivity(); setAct([]) }}><Trash2 size={14} /> Clear</Button>}
            </div>
            {act.length === 0 ? (
              <p className="muted small">Your recent actions will appear here.</p>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {act.slice(0, 12).map((a, i) => (
                  <div className="row" key={a.t + ':' + i}>
                    <span className="spacer trunc">{LABELS[a.type] || a.type}{a.code ? ' /' + a.code : ''}{a.detail ? ' (' + a.detail + ')' : ''}</span>
                    <span className="faint small">{timeAgo(a.t)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}

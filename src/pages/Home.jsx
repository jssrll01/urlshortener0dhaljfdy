import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Link2, MousePointerClick, Plus, Wand2 } from 'lucide-react'
import ChainMotif from '../components/ChainMotif.jsx'
import LinkRow from '../components/LinkRow.jsx'
import LinkDetail from '../components/LinkSheet.jsx'
import Field from '../components/Field.jsx'
import Button from '../components/Button.jsx'
import { EmptyState, ListSkeleton, Skeleton } from '../components/States.jsx'
import { useToast } from '../components/Toast.jsx'
import { useCountUp, useReady } from '../lib/hooks.js'
import { createLink, linkState, useLinks } from '../lib/store.js'
import { useSettings } from '../lib/settings.jsx'
import { useT } from '../lib/i18n.js'
import { formatNumber } from '../lib/format.js'
import { copyText } from '../lib/clipboard.js'
import { shortUrl } from '../lib/url.js'

const Stat = memo(function Stat({ icon: Icon, label, value, i }) {
  const n = useCountUp(value)
  return (
    <div className="card stat" style={{ '--i': i }}>
      <div className="stat-icon"><Icon size={18} /></div>
      <div className="stat-value">{formatNumber(n)}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
})

export default function Home() {
  const t = useT()
  const toast = useToast()
  const { settings } = useSettings()
  const { links, loaded, pending } = useLinks()
  const ready = useReady(260)
  const [quick, setQuick] = useState('')
  const [active, setActive] = useState(null)

  const h = new Date().getHours()
  const greet = h < 5 ? t('late') : h < 12 ? t('morning') : h < 18 ? t('afternoon') : t('evening')
  const loading = !ready || (!loaded && links.length === 0)

  const submit = async (e) => {
    e.preventDefault()
    try {
      const link = createLink({ url: quick })
      setQuick('')
      const ok = await copyText(shortUrl(link.code))
      toast.success(ok ? 'Created and copied' : 'Link created', { label: 'Open', onClick: () => setActive(link.code) })
    } catch (err) {
      toast.error(err.message || 'Could not create link')
    }
  }

  const clicks = links.reduce((a, l) => a + (l.clicks || 0), 0)
  const activeCount = links.filter((l) => linkState(l) === 'active').length
  const pinned = links.filter((l) => l.pinned).slice(0, 3)
  const recent = [...links].sort((a, b) => String(b.created).localeCompare(String(a.created))).slice(0, 4)

  const rows = (list) => (
    <div className="card card-flush stagger">
      {list.map((l, i) => (
        <LinkRow key={l.code} link={l} index={i} pending={pending.has(l.code.toLowerCase())} onOpen={setActive} />
      ))}
    </div>
  )

  const stats = (
    <div className="grid-3 stagger">
      <Stat i={0} icon={Link2} label="Links" value={links.length} />
      <Stat i={1} icon={MousePointerClick} label="Clicks" value={clicks} />
      <Stat i={2} icon={Activity} label="Active" value={activeCount} />
    </div>
  )

  const pinnedSec = pinned.length > 0 && (
    <section>
      <div className="section-title"><h2 className="h2">{t('pinned')}</h2></div>
      {rows(pinned)}
    </section>
  )

  const recentSec = (
    <section>
      <div className="section-title">
        <h2 className="h2">{t('recent')}</h2>
        {links.length > 0 && <Link to="/links" className="small" style={{ color: 'var(--accent)', fontWeight: 600 }}>{t('viewAll')}</Link>}
      </div>
      {links.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Link2}
            title="No links yet"
            text="Create your first short link and it will show up here."
            action={<Link to="/create" className="btn btn-primary"><Plus size={18} /> {t('newLink')}</Link>}
          />
        </div>
      ) : rows(recent)}
    </section>
  )

  return (
    <>
      <section className="hero">
        <ChainMotif />
        <h1 className="h1">{greet}</h1>
        <p className="muted" style={{ marginTop: 6 }}>{t('yourLinks')}</p>
      </section>

      <form className="card row" style={{ gap: 8 }} onSubmit={submit} noValidate>
        <div className="spacer">
          <Field icon={Link2} inputMode="url" placeholder="Paste a URL to shorten" value={quick} onChange={(e) => setQuick(e.target.value)} aria-label="URL to shorten" />
        </div>
        <Button type="submit" icon aria-label="Shorten"><Wand2 size={18} /></Button>
      </form>

      {loading ? (
        <>
          <div className="grid-3">
            {[0, 1, 2].map((i) => (
              <div className="card" key={i}><Skeleton w={34} h={34} r="var(--r-md)" /><div style={{ height: 12 }} /><Skeleton w="60%" h={22} /></div>
            ))}
          </div>
          <ListSkeleton rows={3} />
        </>
      ) : settings.homeLayout === 'links' ? (
        <>
          {recentSec}
          {pinnedSec}
          {stats}
        </>
      ) : (
        <>
          {stats}
          {pinnedSec}
          {recentSec}
        </>
      )}
      <LinkDetail code={active} onClose={() => setActive(null)} />
    </>
  )
}

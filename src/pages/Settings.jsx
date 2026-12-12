import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Check, Cloud, Download, Info, Keyboard, RotateCcw, Trash2, Upload } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import Segmented from '../components/Segmented.jsx'
import Select from '../components/Select.jsx'
import Toggle from '../components/Toggle.jsx'
import Modal from '../components/Modal.jsx'
import Button from '../components/Button.jsx'
import Field from '../components/Field.jsx'
import { Skeleton } from '../components/States.jsx'
import { useToast } from '../components/Toast.jsx'
import { useSettings } from '../lib/settings.jsx'
import { useReady } from '../lib/hooks.js'
import { useT, LANGUAGES } from '../lib/i18n.js'
import { loadJSON, saveJSON } from '../lib/storage.js'
import { ping } from '../lib/api.js'
import { download, parseImport, toCSV } from '../lib/io.js'
import { flush, importLinks, resetLocal, useLinks } from '../lib/store.js'

const ACCENTS = [
  { id: 'teal', color: '#0F8F84', label: 'Teal' },
  { id: 'emerald', color: '#2E9E5B', label: 'Emerald' },
  { id: 'sky', color: '#2B7FBF', label: 'Sky' },
  { id: 'amber', color: '#D99A0B', label: 'Amber' },
  { id: 'orange', color: '#E0702B', label: 'Orange' },
  { id: 'rose', color: '#D6455D', label: 'Rose' }
]
const NAV_NAMES = { home: 'Home', links: 'Links', create: 'Create', analytics: 'Stats', settings: 'Settings' }

function Row({ title, hint, children, col }) {
  return (
    <div className={'settings-row' + (col ? ' col' : '')}>
      <div className="stack" style={{ gap: 2 }}>
        <strong style={{ fontSize: '0.9375rem' }}>{title}</strong>
        {hint && <span className="muted small">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function Group({ title, children }) {
  return (
    <section>
      <div className="group-title">{title}</div>
      <div className="card card-flush">{children}</div>
    </section>
  )
}

export default function Settings() {
  const t = useT()
  const ready = useReady(260)
  const { settings, update, reset, restore } = useSettings()
  const toast = useToast()
  const { links } = useLinks()
  const [confirm, setConfirm] = useState(false)
  const [wipe, setWipe] = useState(false)
  const [key, setKey] = useState(() => loadJSON('conn', {}).key || '')
  const [testing, setTesting] = useState(false)
  const importRef = useRef(null)
  const restoreRef = useRef(null)

  if (!ready) {
    return (
      <>
        <PageHeader title={t('settings')} subtitle={t('settingsSub')} />
        <div className="card stack" style={{ gap: 20 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} h={44} r="var(--r-md)" />)}
        </div>
      </>
    )
  }

  const saveKey = () => {
    saveJSON('conn', { key: key.trim() })
    toast.success('Access key saved')
    flush()
  }

  const test = async () => {
    saveJSON('conn', { key: key.trim() })
    setTesting(true)
    try {
      await ping()
      toast.success('Connected to Google Sheets')
      flush()
    } catch (e) {
      toast.error(
        e.code === 'auth' ? 'Access key rejected'
        : e.code === 'unconfigured' ? 'Backend is not configured in Cloudflare yet'
        : e.code === 'unavailable' ? 'API not reachable (running locally?)'
        : e.message || 'Connection failed'
      )
    } finally {
      setTesting(false)
    }
  }

  const readFile = (ref, handler) => {
    const input = ref.current
    const file = input && input.files && input.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        handler(String(reader.result || ''), file.name)
      } catch (e) {
        toast.error('That file could not be read')
      }
      input.value = ''
    }
    reader.onerror = () => toast.error('That file could not be read')
    reader.readAsText(file)
  }

  const doImport = () => readFile(importRef, (text, name) => {
    const rows = parseImport(text, name)
    const r = importLinks(rows)
    toast.success('Imported ' + r.added + (r.skipped ? ', skipped ' + r.skipped : ''))
  })

  const doRestore = () => readFile(restoreRef, (text) => {
    restore(JSON.parse(text))
    toast.success('Settings restored')
  })

  const move = (id, dir) => {
    const order = [...settings.navOrder]
    const i = order.indexOf(id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= order.length) return
    order.splice(j, 0, order.splice(i, 1)[0])
    update({ navOrder: order })
  }

  const setLabel = (id, v) => update({ navLabels: { ...settings.navLabels, [id]: v.slice(0, 10) } })

  return (
    <>
      <PageHeader title={t('settings')} subtitle={t('settingsSub')} />

      <Group title="Appearance">
        <Row title="Theme" col>
          <Segmented value={settings.theme} onChange={(v) => update({ theme: v })} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'auto', label: 'Auto' }]} />
        </Row>
        <Row title="Accent color" col>
          <div className="swatches">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" className="swatch" style={{ background: a.color }} aria-label={a.label} aria-pressed={settings.accent === a.id} onClick={() => update({ accent: a.id })}>
                {settings.accent === a.id && <Check size={18} />}
              </button>
            ))}
          </div>
        </Row>
        <Row title="Font size" col>
          <Segmented value={settings.fontSize} onChange={(v) => update({ fontSize: v })} options={[{ value: 14, label: 'Small' }, { value: 16, label: 'Medium' }, { value: 18, label: 'Large' }]} />
        </Row>
        <Row title="Corner radius" col>
          <Segmented value={settings.radius} onChange={(v) => update({ radius: v })} options={[{ value: 'sharp', label: 'Sharp' }, { value: 'soft', label: 'Soft' }, { value: 'round', label: 'Round' }]} />
        </Row>
        <Row title="Density" col>
          <Segmented value={settings.density} onChange={(v) => update({ density: v })} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
        </Row>
        <Row title="Home layout" col>
          <Segmented value={settings.homeLayout} onChange={(v) => update({ homeLayout: v })} options={[{ value: 'stats', label: 'Stats first' }, { value: 'links', label: 'Links first' }]} />
        </Row>
      </Group>

      <Group title="Motion and feedback">
        <Row title="Animation level" col>
          <Select value={settings.anim} onChange={(v) => update({ anim: v })} options={[{ value: 'full', label: 'Full' }, { value: 'light', label: 'Light' }, { value: 'off', label: 'Off' }]} />
        </Row>
        <Row title="Reduced motion" hint="Turns off animations app-wide.">
          <Toggle label="Reduced motion" checked={settings.reducedMotion} onChange={(v) => update({ reducedMotion: v })} />
        </Row>
        <Row title="Haptic feedback"><Toggle label="Haptic feedback" checked={settings.haptics} onChange={(v) => update({ haptics: v })} /></Row>
        <Row title="Sounds"><Toggle label="Sounds" checked={settings.sound} onChange={(v) => update({ sound: v })} /></Row>
      </Group>

      <Group title="New link defaults">
        <Row title="Code length" col>
          <Select value={settings.codeLength} onChange={(v) => update({ codeLength: v })} options={[4, 5, 6, 7, 8, 10, 12].map((n) => ({ value: n, label: n + ' characters' }))} />
        </Row>
        <Row title="Code style" col>
          <Select value={settings.codeStyle} onChange={(v) => update({ codeStyle: v })} options={[{ value: 'mixed', label: 'Letters and numbers (mixed case)' }, { value: 'lower', label: 'Lowercase and numbers' }, { value: 'letters', label: 'Lowercase letters only' }, { value: 'numbers', label: 'Numbers only' }]} />
        </Row>
        <Row title="Code prefix" col>
          <Field placeholder="Optional, e.g. go-" value={settings.codePrefix} onChange={(e) => update({ codePrefix: e.target.value })} maxLength={8} />
        </Row>
        <Row title="Default expiry" col>
          <Select value={settings.defaultExpiry} onChange={(v) => update({ defaultExpiry: v })} options={[{ value: 0, label: 'Never' }, { value: 7, label: 'After 7 days' }, { value: 30, label: 'After 30 days' }, { value: 90, label: 'After 90 days' }, { value: 365, label: 'After 1 year' }]} />
        </Row>
        <Row title="Short domain" hint="Shown on copied links. Leave empty to use this site." col>
          <Field placeholder="go.example.com" value={settings.defaultDomain} onChange={(e) => update({ defaultDomain: e.target.value })} inputMode="url" />
        </Row>
      </Group>

      <Group title="Navigation">
        {settings.navOrder.map((id, i) => (
          <div className="nav-row" key={id}>
            <Field placeholder={NAV_NAMES[id]} value={settings.navLabels[id] || ''} onChange={(e) => setLabel(id, e.target.value)} maxLength={10} aria-label={NAV_NAMES[id] + ' label'} />
            <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === 0} onClick={() => move(id, -1)} aria-label="Move up"><ArrowUp size={16} /></button>
            <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === settings.navOrder.length - 1} onClick={() => move(id, 1)} aria-label="Move down"><ArrowDown size={16} /></button>
          </div>
        ))}
      </Group>

      <Group title="Format and language">
        <Row title="Date format" col>
          <Select value={settings.dateFormat} onChange={(v) => update({ dateFormat: v })} options={[{ value: 'mdy', label: 'MM/DD/YYYY' }, { value: 'dmy', label: 'DD/MM/YYYY' }, { value: 'ymd', label: 'YYYY-MM-DD' }]} />
        </Row>
        <Row title="Number format" col>
          <Select value={settings.numberFormat} onChange={(v) => update({ numberFormat: v })} options={[{ value: 'us', label: '1,234.5' }, { value: 'eu', label: '1.234,5' }, { value: 'fr', label: '1 234,5' }, { value: 'in', label: '12,34,567' }]} />
        </Row>
        <Row title="Language" hint="Applies to navigation and page titles." col>
          <Select value={settings.language} onChange={(v) => update({ language: v })} options={LANGUAGES} />
        </Row>
      </Group>

      <Group title="Google Sheets connection">
        <Row title="Access key" hint="The ADMIN_KEY you set in Cloudflare." col>
          <Field type="password" placeholder="Enter access key" value={key} onChange={(e) => setKey(e.target.value)} />
          <div className="grid-2">
            <Button variant="ghost" onClick={saveKey}>Save</Button>
            <Button variant="soft" loading={testing} onClick={test}><Cloud size={16} /> Test</Button>
          </div>
        </Row>
      </Group>

      <Group title="Data">
        <Row title="Export links" col>
          <div className="grid-2">
            <Button variant="ghost" onClick={() => download('urlink-links.json', JSON.stringify(links, null, 2), 'application/json')}><Download size={16} /> JSON</Button>
            <Button variant="ghost" onClick={() => download('urlink-links.csv', toCSV(links), 'text/csv')}><Download size={16} /> CSV</Button>
          </div>
        </Row>
        <Row title="Import links" hint="CSV or JSON with a url column." col>
          <Button variant="ghost" onClick={() => importRef.current && importRef.current.click()}><Upload size={16} /> Choose file</Button>
          <input ref={importRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={doImport} />
        </Row>
        <Row title="Settings backup" col>
          <div className="grid-2">
            <Button variant="ghost" onClick={() => download('urlink-settings.json', JSON.stringify(settings, null, 2), 'application/json')}><Download size={16} /> Backup</Button>
            <Button variant="ghost" onClick={() => restoreRef.current && restoreRef.current.click()}><Upload size={16} /> Restore</Button>
          </div>
          <input ref={restoreRef} type="file" accept=".json,application/json" className="hidden" onChange={doRestore} />
        </Row>
      </Group>

      <Group title="Help">
        <Row title="Keyboard shortcuts"><Button size="sm" variant="ghost" onClick={() => window.dispatchEvent(new Event('urlink:help'))}><Keyboard size={16} /> View</Button></Row>
        <Row title="Welcome tour"><Button size="sm" variant="ghost" onClick={() => window.dispatchEvent(new Event('urlink:tour'))}><Info size={16} /> Replay</Button></Row>
      </Group>

      <div className="stack">
        <Button variant="ghost" block onClick={() => setConfirm(true)}><RotateCcw size={18} /> Reset settings</Button>
        <Button variant="ghost" block onClick={() => setWipe(true)}><Trash2 size={18} /> Clear local data</Button>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset settings?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => { reset(); setConfirm(false); toast.success('Settings reset') }}>Reset</Button>
          </>
        }
      >
        <p className="muted">Appearance and behavior settings return to their defaults. Your links are not affected.</p>
      </Modal>

      <Modal
        open={wipe}
        onClose={() => setWipe(false)}
        title="Clear local data?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setWipe(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => { resetLocal(); setWipe(false); toast.success('Local data cleared'); flush() }}>Clear</Button>
          </>
        }
      >
        <p className="muted">Removes links, unsynced changes and activity stored on this device. Links already in your Google Sheet are reloaded on the next sync.</p>
      </Modal>
    </>
  )
}

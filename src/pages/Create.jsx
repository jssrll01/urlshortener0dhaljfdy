import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Copy, QrCode, Share2 } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import LinkForm from '../components/LinkForm.jsx'
import QRCode from '../components/QRCode.jsx'
import Button from '../components/Button.jsx'
import { Skeleton } from '../components/States.jsx'
import { useToast } from '../components/Toast.jsx'
import { useReady } from '../lib/hooks.js'
import { useT } from '../lib/i18n.js'
import { createLink } from '../lib/store.js'
import { copyText } from '../lib/clipboard.js'
import { loadJSON } from '../lib/storage.js'
import { shortUrl } from '../lib/url.js'
import { nativeShare } from '../lib/share.js'

export default function Create() {
  const t = useT()
  const ready = useReady(260)
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const [qr, setQr] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const initial = useMemo(() => {
    const days = Number(loadJSON('settings', {}).defaultExpiry) || 0
    return { expires: days ? new Date(Date.now() + days * 86400000).toISOString() : null }
  }, [formKey])

  const submit = async (v) => {
    setBusy(true)
    try {
      const link = createLink(v)
      const ok = await copyText(shortUrl(link.code))
      toast.success(ok ? 'Short link created and copied' : 'Short link created')
      setQr(false)
      setDone(link)
    } finally {
      setBusy(false)
    }
  }

  const again = () => {
    setDone(null)
    setFormKey((k) => k + 1)
  }

  if (done) {
    const short = shortUrl(done.code)
    return (
      <>
        <PageHeader title="Link ready" subtitle="Your short link has been created." />
        <div className="card stack page-enter" style={{ gap: 16, alignItems: 'stretch' }}>
          <div className="state-icon" style={{ alignSelf: 'center' }}><CheckCircle2 size={28} /></div>
          <div className="shortbox"><span className="trunc spacer">{short}</span></div>
          <div className="grid-3">
            <Button variant="soft" onClick={async () => { const ok = await copyText(short); ok ? toast.success('Link copied') : toast.error('Copy failed') }}><Copy size={16} /> Copy</Button>
            <Button variant="soft" onClick={() => setQr((v) => !v)}><QrCode size={16} /> QR</Button>
            <Button variant="soft" onClick={async () => { const d = await nativeShare({ title: done.title, url: short }); if (!d) toast.info('Sharing is not available here') }}><Share2 size={16} /> Share</Button>
          </div>
          {qr && <QRCode text={short} name={'urlink-' + done.code} />}
          <Button onClick={again} block>Create another</Button>
          <Link to="/links" className="btn btn-ghost btn-block">View all links</Link>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t('newLink')} subtitle={t('createSub')} />
      {!ready ? (
        <div className="card stack" style={{ gap: 20 }}>
          <Skeleton h={48} r="var(--r-md)" />
          <Skeleton h={36} r="var(--r-md)" w="50%" />
          <Skeleton h={48} r="var(--r-md)" />
          <Skeleton h={48} r="var(--r-md)" />
        </div>
      ) : (
        <div className="card">
          <LinkForm key={formKey} mode="new" initial={initial} busy={busy} submitLabel={t('shorten')} onSubmit={submit} />
        </div>
      )}
    </>
  )
}

export function canShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

export async function nativeShare(data) {
  if (!canShare()) return false
  try {
    await navigator.share(data)
    return true
  } catch (e) {
    return false
  }
}

export function shareTargets(url, title) {
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title || '')
  return [
    { id: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/?text=' + t + '%20' + u },
    { id: 'telegram', label: 'Telegram', href: 'https://t.me/share/url?url=' + u + '&text=' + t },
    { id: 'email', label: 'Email', href: 'mailto:?subject=' + t + '&body=' + u },
    { id: 'sms', label: 'SMS', href: 'sms:?&body=' + u }
  ]
}

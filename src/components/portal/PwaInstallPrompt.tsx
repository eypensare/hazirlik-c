import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { SCHOOL_LOGO_URL } from '../../data/schedule'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  )
  const [dismissed, setDismissed] = useState<boolean>(false)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (!deferredPrompt || dismissed) return null

  const handleInstall = async () => {
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
  }

  return (
    <div className="fixed right-3 bottom-20 left-3 z-30 mx-auto max-w-md lg:right-6 lg:bottom-6 lg:left-auto">
      <div className="glass-card-accent flex items-center justify-between gap-3 rounded-2xl p-3.5 shadow-2xl">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={SCHOOL_LOGO_URL}
            alt="YTÜ Maçka MTAL"
            className="h-10 w-10 shrink-0 rounded-full object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold">Hazırlık C Uygulaması</p>
            <p className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Ana ekrana ekleyerek tam ekran kullanın
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            id="btn-pwa-install"
            onClick={() => void handleInstall()}
            className="btn-accent touch-target inline-flex items-center gap-1.5 rounded-xl px-3 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Yükle</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="touch-target inline-flex items-center justify-center rounded-xl opacity-70 hover:opacity-100"
            aria-label="Kurulum bildirimini kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

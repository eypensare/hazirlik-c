import { useState, type FormEvent } from 'react'
import { Megaphone, Pencil } from 'lucide-react'
import { usePortal } from '../../context/portalContextDef'
import { BottomSheetModal } from '../ui/BottomSheetModal'

interface AnnouncementBannerProps {
  isAdmin: boolean
}

export function AnnouncementBanner({ isAdmin }: AnnouncementBannerProps) {
  const { announcement, saveAnnouncement } = usePortal()
  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const openEditor = () => {
    setDraft(announcement?.content ?? '')
    setErrorMsg(null)
    setModalOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSaving(true)
    try {
      const res = await saveAnnouncement(draft)
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Duyuru kaydedilemedi.')
        return
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <section
        aria-label="Sınıf Duyurusu"
        className="glass-card-accent flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:px-5 sm:py-4"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold tracking-wide uppercase"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Duyuru</span>
          </span>

          <p
            className="text-xs leading-relaxed font-semibold sm:text-sm"
            style={{ color: 'var(--text-primary)' }}
          >
            {announcement?.content}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            id="btn-edit-announcement"
            onClick={openEditor}
            className="touch-target surface-subtle inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition hover:opacity-85"
            style={{ color: 'var(--accent)' }}
            aria-label="Sınıf duyurusunu düzenle"
          >
            <Pencil className="h-4 w-4" />
            <span className="hidden sm:inline">Düzenle</span>
          </button>
        )}
      </section>

      <BottomSheetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sınıf Duyurusunu Düzenle"
        subtitle="Yayınlanan duyuru tüm öğrencilere anında (Realtime) iletilir."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="textarea-announcement"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Duyuru Metni
            </label>
            <textarea
              id="textarea-announcement"
              rows={4}
              required
              maxLength={280}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Örn: Yarın İngilizce Main sınavı 3. derste Kat1 - 410 sınıfında yapılacaktır."
              className="surface-subtle w-full rounded-xl p-3.5 text-base leading-relaxed outline-none focus:ring-2"
              style={{ color: 'var(--text-primary)' }}
            />
            <div
              className="mt-1 flex justify-between text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>HTML etiketlerine izin verilmez</span>
              <span className="tabular-nums">{draft.length} / 280</span>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs font-medium text-red-400">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-accent touch-target w-full rounded-2xl py-3 text-sm"
          >
            {saving ? 'Yayınlanıyor...' : 'Duyuruyu Yayınla'}
          </button>
        </form>
      </BottomSheetModal>
    </>
  )
}

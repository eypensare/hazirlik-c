import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface BottomSheetModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  size?: 'md' | 'lg' | 'fullscreen'
  children: ReactNode
}

export function BottomSheetModal({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
}: BottomSheetModalProps) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const sizeClass =
    size === 'fullscreen'
      ? 'sm:max-w-5xl h-[92dvh] sm:h-[88dvh]'
      : size === 'lg'
        ? 'sm:max-w-xl max-h-[90dvh]'
        : 'sm:max-w-md max-h-[90dvh]'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Arka plan karartma */}
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Mobilde alttan açılan Bottom Sheet, masaüstünde ortalanmış cam modal */}
      <div
        className={`glass-sheet animate-sheet-in safe-sheet-padding relative z-10 flex w-full flex-col rounded-t-3xl sm:rounded-2xl sm:pb-6 ${sizeClass}`}
      >
        {/* Mobil tutamaç çizgisi */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div
            className="h-1.5 w-11 rounded-full"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />
        </div>

        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-3.5 sm:px-6 sm:py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-0">
            <h2
              className="truncate text-base font-bold sm:text-lg"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target surface-subtle -mr-1 inline-flex items-center justify-center rounded-xl transition hover:opacity-80"
            aria-label="Pencereyi kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`flex-1 overflow-y-auto px-5 pt-4 sm:px-6 ${
            size === 'fullscreen' ? 'flex flex-col' : ''
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import type { ToastMessage } from '../../types/portal'

interface ToastContainerProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-3 right-3 left-3 z-50 mx-auto flex max-w-md flex-col gap-2 sm:right-5 sm:left-auto sm:mx-0 sm:w-96"
    >
      {toasts.map((toast) => {
        const toneColor =
          toast.tone === 'success'
            ? '#10b981'
            : toast.tone === 'warning'
              ? '#f59e0b'
              : toast.tone === 'error'
                ? '#ef4444'
                : 'var(--accent)'

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning' || toast.tone === 'error'
              ? AlertCircle
              : Info

        return (
          <div
            key={toast.id}
            className="glass-sheet pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 shadow-xl"
            style={{ borderLeft: `4px solid ${toneColor}` }}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: toneColor }} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {toast.title}
              </p>
              {toast.description && (
                <p
                  className="mt-0.5 line-clamp-2 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-70 transition hover:opacity-100"
              aria-label="Bildirimi kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

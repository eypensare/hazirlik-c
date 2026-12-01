import { useState } from 'react'
import { BookOpen, CalendarCheck2, Clock, Lock, Moon, Sun } from 'lucide-react'
import {
  SCHOOL_CLASS_NAME,
  SCHOOL_FULL_NAME,
  SCHOOL_LOGO_URL,
} from '../../data/schedule'
import { useAuth } from '../../context/authContextDef'
import type { ThemeMode } from '../../types/portal'

interface LoginScreenProps {
  theme: ThemeMode
  onToggleTheme: () => void
}

export function LoginScreen({ theme, onToggleTheme }: LoginScreenProps) {
  const { signInWithGoogle, authError } = useAuth()
  const [submitting, setSubmitting] = useState(false)

  const handleGoogleSignIn = async () => {
    setSubmitting(true)
    try {
      await signInWithGoogle()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-5 sm:px-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={SCHOOL_LOGO_URL}
            alt="YTÜ Maçka MTAL Logo"
            className="h-10 w-10 rounded-full object-contain p-0.5"
            style={{ backgroundColor: 'var(--accent-soft)' }}
          />
          <span className="text-xs font-bold sm:text-sm">YTÜ Maçka MTAL • Hazırlık C</span>
        </div>

        <button
          type="button"
          id="btn-login-theme-toggle"
          onClick={onToggleTheme}
          className="touch-target glass-card inline-flex items-center justify-center rounded-xl px-3"
          aria-label="Temayı değiştir"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="mx-auto my-auto w-full max-w-md py-6">
        <div className="glass-card-accent rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full p-2 shadow-lg"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <img
                src={SCHOOL_LOGO_URL}
                alt={SCHOOL_FULL_NAME}
                className="h-full w-full rounded-full object-contain"
              />
            </div>

            <p
              className="mt-4 text-xs font-extrabold tracking-wider uppercase"
              style={{ color: 'var(--accent)' }}
            >
              {SCHOOL_CLASS_NAME}
            </p>
            <h1 className="mt-1.5 text-lg leading-snug font-extrabold sm:text-xl">
              {SCHOOL_FULL_NAME}
            </h1>
            <p
              className="mt-2 text-xs leading-relaxed sm:text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              Canlı ders durumu, bulut senkronlu ödev takibi ve ders PDF arşivine erişmek
              için Google hesabınızla giriş yapın.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5 text-center">
            <div className="surface-subtle rounded-2xl p-3">
              <Clock className="mx-auto h-4 w-4" style={{ color: 'var(--accent)' }} />
              <p className="mt-1.5 text-[11px] font-semibold">Canlı Ders</p>
            </div>
            <div className="surface-subtle rounded-2xl p-3">
              <CalendarCheck2 className="mx-auto h-4 w-4" style={{ color: 'var(--accent)' }} />
              <p className="mt-1.5 text-[11px] font-semibold">Ödev Senkron</p>
            </div>
            <div className="surface-subtle rounded-2xl p-3">
              <BookOpen className="mx-auto h-4 w-4" style={{ color: 'var(--accent)' }} />
              <p className="mt-1.5 text-[11px] font-semibold">PDF Arşivi</p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-400"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            id="btn-google-signin"
            onClick={handleGoogleSignIn}
            disabled={submitting}
            className="btn-accent touch-target mt-6 flex w-full items-center justify-center gap-3 rounded-2xl px-4 py-3.5 text-sm shadow-lg"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1H12v2.92h5.35c-.23 1.38-1.02 2.55-2.2 3.33v2.76h3.56c2.08-1.92 3.28-4.75 3.28-8.11 0-.62-.06-1.22-.18-1.9z"
              />
              <path
                fill="currentColor"
                d="M12 22c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 19.53 7.7 22 12 22z"
              />
              <path
                fill="currentColor"
                d="M5.84 13.11A6.59 6.59 0 0 1 5.5 11c0-.73.13-1.44.34-2.11V6.05H2.18A9.96 9.96 0 0 0 1 11c0 1.61.39 3.14 1.18 4.95l3.66-2.84z"
              />
              <path
                fill="currentColor"
                d="M12 4.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.7 0 3.99 2.47 2.18 6.05l3.66 2.84c.87-2.6 3.3-4.51 6.16-4.51z"
              />
            </svg>
            <span>{submitting ? 'Google’a Yönlendiriliyor...' : 'Google ile Giriş Yap'}</span>
          </button>

          <div
            className="mt-4 flex items-start gap-2 rounded-xl p-3 text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>
              Yalnızca kayıtlı sınıf öğrencileri ve yöneticiler erişebilir. Verileriniz
              PostgreSQL RLS ile korunur.
            </span>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        © 2026–2027 {SCHOOL_FULL_NAME}
      </footer>
    </div>
  )
}

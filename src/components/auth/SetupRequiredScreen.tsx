import { Database, KeyRound, Moon, ShieldCheck, Sun } from 'lucide-react'
import {
  SCHOOL_CLASS_NAME,
  SCHOOL_FULL_NAME,
  SCHOOL_LOGO_URL,
} from '../../data/schedule'
import type { ThemeMode } from '../../types/portal'

interface SetupRequiredScreenProps {
  theme: ThemeMode
  onToggleTheme: () => void
}

export function SetupRequiredScreen({
  theme,
  onToggleTheme,
}: SetupRequiredScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-xl justify-end">
        <button
          type="button"
          id="btn-setup-theme-toggle"
          onClick={onToggleTheme}
          className="touch-target glass-card inline-flex items-center gap-2 rounded-xl px-3.5 text-xs font-semibold"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}</span>
        </button>
      </div>

      <main className="mx-auto my-auto w-full max-w-xl py-6">
        <div className="glass-card-accent rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <img
              src={SCHOOL_LOGO_URL}
              alt={SCHOOL_FULL_NAME}
              className="h-14 w-14 shrink-0 rounded-full object-contain p-1"
              style={{ backgroundColor: 'var(--accent-soft)' }}
            />
            <div>
              <p
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--accent)' }}
              >
                {SCHOOL_CLASS_NAME}
              </p>
              <h1 className="mt-0.5 text-base leading-snug font-extrabold sm:text-lg">
                {SCHOOL_FULL_NAME}
              </h1>
            </div>
          </div>

          <div
            className="surface-subtle mt-6 rounded-2xl p-4"
          >
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 shrink-0" style={{ color: 'var(--accent)' }} />
              <h2 className="text-sm font-bold">
                Supabase Ortam Değişkenleri Yapılandırılmadı
              </h2>
            </div>
            <p
              className="mt-2 text-xs leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Bu açık kaynaklı uygulama sıfır gömülü gizli bilgi (Zero Hardcoded Secrets)
              ilkesiyle çalışır. Uygulamayı başlatmak için proje kök dizininde{' '}
              <code className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold" style={{ backgroundColor: 'var(--accent-soft)' }}>
                .env
              </code>{' '}
              dosyasını oluşturun:
            </p>
            <pre
              className="mt-3 overflow-x-auto rounded-xl p-3 font-mono text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {`VITE_SUPABASE_URL=https://PROJE_ID.supabase.co\nVITE_SUPABASE_ANON_KEY=SUPABASE_ANON_KEY`}
            </pre>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="surface-subtle rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold">
                <ShieldCheck className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span>1. Veritabanı Şeması</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Supabase SQL Editor üzerinden <code>supabase/schema.sql</code> dosyasını
                çalıştırarak tabloları, RLS kurallarını ve Storage kovasını kurun.
              </p>
            </div>

            <div className="surface-subtle rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold">
                <KeyRound className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span>2. Google OAuth</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Supabase Authentication → Providers → Google bölümünden OAuth istemci
                bilgilerini etkinleştirin (detaylar <code>README.md</code> içinde).
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        © 2026–2027 {SCHOOL_FULL_NAME} • MIT Açık Kaynak
      </footer>
    </div>
  )
}

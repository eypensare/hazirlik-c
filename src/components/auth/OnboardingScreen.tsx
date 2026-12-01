import { useState, type FormEvent } from 'react'
import { Hash, LogOut, ShieldCheck, UserCheck } from 'lucide-react'
import { SCHOOL_FULL_NAME, SCHOOL_LOGO_URL } from '../../data/schedule'
import { useAuth } from '../../context/authContextDef'

export function OnboardingScreen() {
  const { user, profile, completeOnboarding, signOut } = useAuth()

  const [firstName, setFirstName] = useState(profile?.first_name ?? '')
  const [lastName, setLastName] = useState(profile?.last_name ?? '')
  const [schoolNumber, setSchoolNumber] = useState(profile?.school_number ?? '')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const res = await completeOnboarding({
        first_name: firstName,
        last_name: lastName,
        school_number: schoolNumber,
      })
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Kayıt tamamlanamadı.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-6 sm:px-6">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={SCHOOL_LOGO_URL}
            alt="YTÜ Maçka MTAL Logo"
            className="h-9 w-9 rounded-full object-contain"
          />
          <span className="text-xs font-bold">YTÜ Maçka MTAL • Hazırlık C</span>
        </div>

        <button
          type="button"
          id="btn-onboarding-signout"
          onClick={() => void signOut()}
          className="touch-target surface-subtle inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
        >
          <LogOut className="h-4 w-4" />
          <span>Çıkış</span>
        </button>
      </header>

      <main className="mx-auto my-auto w-full max-w-lg py-6">
        <div className="glass-card-accent rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <span
                className="text-[11px] font-extrabold tracking-wider uppercase"
                style={{ color: 'var(--accent)' }}
              >
                Zorunlu İlk Kayıt • Adım 1/1
              </span>
              <h1 className="text-lg font-extrabold sm:text-xl">
                Öğrenci Profilini Tamamla
              </h1>
            </div>
          </div>

          <p
            className="mt-3 text-xs leading-relaxed sm:text-sm"
            style={{ color: 'var(--text-secondary)' }}
          >
            Portala erişebilmek için sınıf listesindeki kimlik bilgilerinizi eksiksiz
            girmeniz gerekmektedir. Giriş yapılan hesap:{' '}
            <strong style={{ color: 'var(--text-primary)' }}>
              {user?.email ?? profile?.email}
            </strong>
          </p>

          <form id="form-onboarding" onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-first-name"
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Ad <span className="text-red-400">*</span>
                </label>
                <input
                  id="input-first-name"
                  type="text"
                  required
                  autoComplete="given-name"
                  maxLength={50}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Örn: Ahmet"
                  className="surface-subtle touch-target w-full rounded-xl px-3.5 py-2.5 text-base outline-none focus:ring-2"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label
                  htmlFor="input-last-name"
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Soyad <span className="text-red-400">*</span>
                </label>
                <input
                  id="input-last-name"
                  type="text"
                  required
                  autoComplete="family-name"
                  maxLength={50}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Örn: Yılmaz"
                  className="surface-subtle touch-target w-full rounded-xl px-3.5 py-2.5 text-base outline-none focus:ring-2"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="input-school-number"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Okul Numarası (Sadece Rakam) <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Hash
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  id="input-school-number"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  maxLength={10}
                  value={schoolNumber}
                  onChange={(e) =>
                    setSchoolNumber(e.target.value.replace(/\D+/g, '').slice(0, 10))
                  }
                  placeholder="Örn: 412"
                  className="surface-subtle touch-target w-full rounded-xl py-2.5 pr-3.5 pl-10 text-base font-semibold tabular-nums outline-none focus:ring-2"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
              <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Okul numaranız benzersizdir ve kayıt sonrasında yalnızca yönetici
                tarafından değiştirilebilir.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-400"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              id="btn-onboarding-submit"
              disabled={submitting}
              className="btn-accent touch-target flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm shadow-lg"
            >
              <ShieldCheck className="h-5 w-5" />
              <span>{submitting ? 'Kaydediliyor...' : 'Kaydı Tamamla ve Portala Geç'}</span>
            </button>
          </form>
        </div>
      </main>

      <footer className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        {SCHOOL_FULL_NAME}
      </footer>
    </div>
  )
}

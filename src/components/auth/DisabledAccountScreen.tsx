import { Ban, LogOut } from 'lucide-react'
import { SCHOOL_FULL_NAME, SCHOOL_LOGO_URL } from '../../data/schedule'
import { useAuth } from '../../context/authContextDef'

export function DisabledAccountScreen() {
  const { profile, signOut } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-8">
      <div className="glass-card w-full max-w-md rounded-3xl border border-red-500/35 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
          <Ban className="h-8 w-8" />
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <img
            src={SCHOOL_LOGO_URL}
            alt="YTÜ Maçka MTAL"
            className="h-6 w-6 rounded-full object-contain"
          />
          <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
            YTÜ Maçka MTAL • Hazırlık C
          </span>
        </div>

        <h1 className="mt-3 text-lg font-extrabold text-red-400 sm:text-xl">
          Hesabınız yönetici tarafından devre dışı bırakıldı
        </h1>

        <p
          className="mt-2.5 text-xs leading-relaxed sm:text-sm"
          style={{ color: 'var(--text-secondary)' }}
        >
          Bu hesap (<strong>{profile?.email}</strong>) sınıf yöneticisi tarafından devre
          dışı bırakıldığı için portal verilerine erişim yetkiniz güvenlik katmanında
          kapatılmıştır. Bir yanlışlık olduğunu düşünüyorsanız sınıf başkanıyla iletişime
          geçin.
        </p>

        <button
          type="button"
          id="btn-disabled-signout"
          onClick={() => void signOut()}
          className="touch-target mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-600"
        >
          <LogOut className="h-4 w-4" />
          <span>Güvenli Çıkış Yap</span>
        </button>
      </div>

      <p className="mt-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        {SCHOOL_FULL_NAME}
      </p>
    </div>
  )
}

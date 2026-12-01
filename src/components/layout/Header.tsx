import {
  CalendarDays,
  Clock,
  Eye,
  FileText,
  Info,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  WifiOff,
} from 'lucide-react'
import { PREVIEW_MODE_BANNER_TEXT } from '../../data/fallbackData'
import {
  SCHOOL_CLASS_NAME,
  SCHOOL_COMPACT_NAME,
  SCHOOL_FULL_NAME,
  SCHOOL_LOGO_URL,
} from '../../data/schedule'
import type { NavTab, Profile, SyncState, ThemeMode } from '../../types/portal'

interface HeaderProps {
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
  theme: ThemeMode
  onToggleTheme: () => void
  profile: Profile
  syncState: SyncState
  isFallbackMode?: boolean
  onRefresh: () => void
  onSignOut: () => void
}

export function Header({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  profile,
  syncState,
  isFallbackMode = false,
  onRefresh,
  onSignOut,
}: HeaderProps) {
  const isAdmin = profile.role === 'admin' && profile.status === 'active'

  const desktopTabs: { id: NavTab; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'overview', label: 'Özet', icon: LayoutGrid },
    { id: 'calendar', label: 'Takvim', icon: CalendarDays },
    { id: 'archive', label: 'Arşiv', icon: FileText },
    { id: 'schedule', label: 'Program', icon: Clock },
    ...(isAdmin ? [{ id: 'admin' as NavTab, label: 'Yönetim', icon: ShieldCheck }] : []),
  ]

  const syncDotClass =
    syncState === 'syncing'
      ? 'bg-amber-400 animate-pulse'
      : syncState === 'offline'
        ? 'bg-red-500'
        : 'bg-emerald-400'

  const syncLabel = isFallbackMode
    ? 'Önizleme Modu'
    : syncState === 'syncing'
      ? 'Yenileniyor'
      : syncState === 'offline'
        ? 'Çevrimdışı Önbellek'
        : 'Senkronize'

  return (
    <>
      <header className="glass-header sticky top-0 z-40 w-full">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 lg:py-3">
          {/* Kurumsal Kimlik & Logo */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-1 sm:h-11 sm:w-11"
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

            <div className="min-w-0">
              {/* Mobil & Tablet Dar Başlık */}
              <p
                className="truncate text-sm font-extrabold tracking-tight lg:hidden"
                title={SCHOOL_FULL_NAME}
              >
                {SCHOOL_COMPACT_NAME}
              </p>
              {/* Masaüstü Resmi Tam Başlık (Eksiksiz Görünüm) */}
              <p className="hidden max-w-[290px] text-xs leading-snug font-extrabold tracking-tight lg:block xl:max-w-[430px] xl:text-[13px]">
                {SCHOOL_FULL_NAME}
              </p>

              <div className="mt-0.5 flex items-center gap-2">
                <span
                  className="hidden text-[11px] font-semibold sm:inline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {SCHOOL_CLASS_NAME}
                </span>
                <button
                  type="button"
                  onClick={onRefresh}
                  title={
                    isFallbackMode
                      ? 'Önizleme verileri aktif'
                      : 'Bulut verisini şimdi yenile'
                  }
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold transition hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {isFallbackMode ? (
                    <Eye className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                  ) : syncState === 'offline' ? (
                    <WifiOff className="h-3 w-3 text-red-400" />
                  ) : syncState === 'syncing' ? (
                    <RefreshCw className="h-3 w-3 animate-spin text-amber-400" />
                  ) : (
                    <span className={`h-2 w-2 rounded-full ${syncDotClass}`} />
                  )}
                  <span>{syncLabel}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Masaüstü Sekme Navigasyonu */}
          <nav
            aria-label="Ana bölümler"
            className="surface-subtle hidden items-center gap-1 rounded-2xl p-1 lg:flex"
          >
            {desktopTabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`desktop-nav-${tab.id}`}
                  onClick={() => onSelectTab(tab.id)}
                  className={`touch-target inline-flex items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition ${
                    isActive ? 'btn-accent shadow-sm' : 'hover:opacity-85'
                  }`}
                  style={isActive ? undefined : { color: 'var(--text-secondary)' }}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Sağ Aksiyonlar: Kullanıcı Rozeti, Tema & Çıkış */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="surface-subtle hidden items-center gap-2 rounded-xl px-3 py-2 text-xs md:flex">
              <span className="max-w-[140px] truncate font-bold">
                {profile.first_name} {profile.last_name}
              </span>
              <span
                className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                #{profile.school_number}
              </span>
              {isFallbackMode ? (
                <span
                  className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  Demo
                </span>
              ) : (
                isAdmin && (
                  <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-400 uppercase">
                    Yönetici
                  </span>
                )
              )}
            </div>

            <button
              type="button"
              id="btn-header-theme-toggle"
              onClick={onToggleTheme}
              className="touch-target surface-subtle inline-flex items-center justify-center rounded-xl transition hover:opacity-85"
              aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
              title={theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              ) : (
                <Moon className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              )}
            </button>

            <button
              type="button"
              id="btn-header-signout"
              onClick={onSignOut}
              className={`touch-target surface-subtle inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition ${
                isFallbackMode
                  ? 'hover:opacity-85'
                  : 'hover:border-red-500/40 hover:text-red-400'
              }`}
              aria-label={isFallbackMode ? 'Bulut giriş bilgisi' : 'Hesaptan çıkış yap'}
              title={isFallbackMode ? 'Google Girişi' : 'Çıkış Yap'}
            >
              {isFallbackMode ? (
                <>
                  <LogIn className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <span className="hidden sm:inline">Giriş</span>
                </>
              ) : (
                <>
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Çıkış</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Önizleme (Fallback / Demo) Modu Kapatılamayan Üst Bilgi Şeridi */}
      {isFallbackMode && (
        <div
          role="status"
          id="banner-preview-mode"
          className="border-b px-4 py-2.5"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
          }}
        >
          <div className="mx-auto flex max-w-7xl items-center gap-2.5 text-xs font-semibold">
            <Info className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {PREVIEW_MODE_BANNER_TEXT}
            </p>
          </div>
        </div>
      )}

      {/* Kısıtlı Hesap ('restricted') Üst Uyarı Şeridi */}
      {!isFallbackMode && profile.status === 'restricted' && (
        <div
          role="status"
          id="banner-restricted-account"
          className="border-b border-amber-500/35 bg-amber-500/12 px-4 py-2.5"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-2.5 text-xs font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
            <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              <strong className="text-amber-400">
                Hesabınız yönetici tarafından kısıtlandı:
              </strong>{' '}
              Yalnızca ders programını ve genel duyuruları salt-okunur
              görüntüleyebilirsiniz; ödev işaretleme ve PDF arşivi indirme özellikleri
              kapatılmıştır.
            </p>
          </div>
        </div>
      )}
    </>
  )
}

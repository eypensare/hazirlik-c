import { useEffect, useState } from 'react'
import { ArrowRight, FileText } from 'lucide-react'
import { DisabledAccountScreen } from './components/auth/DisabledAccountScreen'
import { LoginScreen } from './components/auth/LoginScreen'
import { OnboardingScreen } from './components/auth/OnboardingScreen'
import { BottomNav } from './components/layout/BottomNav'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { AdminPanelSection } from './components/portal/AdminPanelSection'
import { AnnouncementBanner } from './components/portal/AnnouncementBanner'
import { CalendarSection } from './components/portal/CalendarSection'
import { CountdownsCard } from './components/portal/CountdownsCard'
import { LiveScheduleCard } from './components/portal/LiveScheduleCard'
import { PdfArchiveSection } from './components/portal/PdfArchiveSection'
import { PwaInstallPrompt } from './components/portal/PwaInstallPrompt'
import { WeeklyScheduleSection } from './components/portal/WeeklyScheduleSection'
import { ToastContainer } from './components/ui/ToastContainer'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/authContextDef'
import { PortalProvider } from './context/PortalContext'
import { usePortal } from './context/portalContextDef'
import {
  DEMO_PREVIEW_PROFILE,
  PREVIEW_WRITE_DISABLED_MESSAGE,
} from './data/fallbackData'
import {
  SCHOOL_FULL_NAME,
  SCHOOL_LOGO_URL,
  SUBJECT_LABELS,
} from './data/schedule'
import { applyTheme, getSavedTheme } from './lib/offlineCache'
import {
  isProfileOnboarded,
  type NavTab,
  type Profile,
  type ThemeMode,
} from './types/portal'

function PortalWorkspace({
  profile,
  theme,
  onToggleTheme,
  onSignOut,
}: {
  profile: Profile
  theme: ThemeMode
  onToggleTheme: () => void
  onSignOut: () => void
}) {
  const {
    isFallbackMode,
    syncState,
    refreshAll,
    toasts,
    pushToast,
    dismissToast,
    pdfs,
  } = usePortal()
  const [activeTab, setActiveTab] = useState<NavTab>('overview')

  const isAdmin = profile.role === 'admin' && profile.status === 'active'
  const isRestricted = !isFallbackMode && profile.status === 'restricted'
  const currentTab: NavTab = activeTab === 'admin' && !isAdmin ? 'overview' : activeTab

  const selectTab = (next: NavTab) => {
    if (next === 'admin' && !isAdmin) return
    setActiveTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleHeaderAccountAction = () => {
    if (isFallbackMode) {
      pushToast('Önizleme Modu', PREVIEW_WRITE_DISABLED_MESSAGE, 'warning')
      return
    }
    onSignOut()
  }

  return (
    <div className="safe-main-padding flex min-h-dvh flex-col">
      <Header
        activeTab={currentTab}
        onSelectTab={selectTab}
        theme={theme}
        onToggleTheme={onToggleTheme}
        profile={profile}
        syncState={syncState}
        isFallbackMode={isFallbackMode}
        onRefresh={() => {
          if (isFallbackMode) {
            pushToast('Önizleme Modu', PREVIEW_WRITE_DISABLED_MESSAGE, 'info')
            return
          }
          void refreshAll()
        }}
        onSignOut={handleHeaderAccountAction}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 pt-4 sm:px-6 sm:pt-6">
        <h1 className="sr-only">
          {SCHOOL_FULL_NAME} — Hazırlık C Sınıf Portalı
        </h1>

        {currentTab === 'overview' && (
          <div className="space-y-5">
            <AnnouncementBanner isAdmin={isAdmin} />

            {/* Mobil Öncelikli -> Masaüstü Bento Grid Düzeni */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <LiveScheduleCard onOpenSchedule={() => selectTab('schedule')} />
                <CountdownsCard />
              </div>

              <div className="space-y-5 lg:col-span-5">
                <CalendarSection
                  isAdmin={isAdmin}
                  isRestricted={isRestricted}
                  compactMode
                />

                {/* Hızlı Son Eklenen PDF'ler Özeti */}
                <section className="glass-card rounded-3xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-rose-400" />
                      <h2 className="text-sm font-extrabold sm:text-base">
                        Son Ders Materyalleri
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => selectTab('archive')}
                      className="touch-target inline-flex items-center gap-1 text-xs font-bold"
                      style={{ color: 'var(--accent)' }}
                    >
                      <span>Arşive Git</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {isRestricted ? (
                    <p
                      className="mt-2 text-xs leading-relaxed"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Kısıtlı hesaplarda PDF arşivi erişimi kapalıdır.
                    </p>
                  ) : pdfs.length === 0 ? (
                    <p
                      className="mt-2 text-xs leading-relaxed"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Henüz yüklenmiş PDF materyali bulunmuyor.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {pdfs.slice(0, 3).map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => selectTab('archive')}
                            className="surface-subtle touch-target flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs transition hover:opacity-85"
                          >
                            <span className="truncate font-bold">{p.title}</span>
                            <span
                              className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent)',
                              }}
                            >
                              {SUBJECT_LABELS[p.subject]}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {currentTab === 'calendar' && (
          <CalendarSection isAdmin={isAdmin} isRestricted={isRestricted} />
        )}

        {currentTab === 'archive' && (
          <PdfArchiveSection isAdmin={isAdmin} isRestricted={isRestricted} />
        )}

        {currentTab === 'schedule' && (
          <div className="space-y-5">
            <LiveScheduleCard />
            <WeeklyScheduleSection />
          </div>
        )}

        {currentTab === 'admin' && isAdmin && (
          <AdminPanelSection
            currentAdmin={profile}
            onNavigateTab={selectTab}
          />
        )}
      </main>

      <Footer profile={profile} />
      <PwaInstallPrompt />
      <BottomNav
        activeTab={currentTab}
        onSelectTab={selectTab}
        isAdmin={isAdmin}
      />
    </div>
  )
}

function AppGatekeeper() {
  const { isFallbackMode, user, profile, loading, signOut } = useAuth()
  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((cur) => (cur === 'dark' ? 'light' : 'dark'))
  }

  if (loading && !isFallbackMode) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4">
        <img
          src={SCHOOL_LOGO_URL}
          alt={SCHOOL_FULL_NAME}
          className="h-16 w-16 animate-pulse rounded-full object-contain"
        />
        <p className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
          YTÜ Maçka MTAL • Güvenli Oturum Doğrulanıyor...
        </p>
      </div>
    )
  }

  // YALNIZCA Supabase ortam değişkenleri eksikse veya Supabase sunucusuna hiç ulaşılamıyorsa:
  // Kurulum ekranında kilitlemek yerine tüm arayüzü gezilebilir Önizleme (Fallback) Modunda aç.
  if (isFallbackMode) {
    return (
      <PortalProvider>
        <PortalWorkspace
          profile={DEMO_PREVIEW_PROFILE}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSignOut={() => {}}
        />
      </PortalProvider>
    )
  }

  // Normal Çalışma (Supabase Aktif & Erişilebilir): %100 Gerçek Auth + Onboarding + RLS
  if (!user || !profile) {
    return <LoginScreen theme={theme} onToggleTheme={toggleTheme} />
  }

  if (profile.status === 'disabled') {
    return <DisabledAccountScreen />
  }

  if (!isProfileOnboarded(profile)) {
    return <OnboardingScreen />
  }

  return (
    <PortalProvider>
      <PortalWorkspace
        profile={profile}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignOut={() => void signOut()}
      />
    </PortalProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppGatekeeper />
    </AuthProvider>
  )
}

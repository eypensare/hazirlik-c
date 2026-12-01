import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  CheckCircle2,
  Crown,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { usePortal } from '../../context/portalContextDef'
import type {
  AccountStatus,
  NavTab,
  Profile,
  UserRole,
} from '../../types/portal'

interface AdminPanelSectionProps {
  currentAdmin: Profile
  onNavigateTab: (tab: NavTab) => void
}

export function AdminPanelSection({
  currentAdmin,
  onNavigateTab,
}: AdminPanelSectionProps) {
  const {
    fetchAllProfiles,
    moderateUserProfile,
    tasks,
    events,
    holidays,
    pdfs,
    pushToast,
  } = usePortal()

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | AccountStatus>('ALL')
  const [busyUserId, setBusyUserId] = useState<string | null>(null)

  const refreshProfiles = useCallback(async () => {
    setLoading(true)
    const res = await fetchAllProfiles()
    if (res.error) {
      pushToast('Kullanıcı Listesi Alınamadı', res.error, 'error')
    } else {
      setProfiles(res.data)
    }
    setLoading(false)
  }, [fetchAllProfiles, pushToast])

  useEffect(() => {
    let active = true
    fetchAllProfiles().then((res) => {
      if (!active) return
      if (res.error) {
        pushToast('Kullanıcı Listesi Alınamadı', res.error, 'error')
      } else {
        setProfiles(res.data)
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [fetchAllProfiles, pushToast])

  const stats = useMemo(() => {
    return {
      total: profiles.length,
      active: profiles.filter((p) => p.status === 'active').length,
      restricted: profiles.filter((p) => p.status === 'restricted').length,
      disabled: profiles.filter((p) => p.status === 'disabled').length,
      admins: profiles.filter((p) => p.role === 'admin').length,
    }
  }, [profiles])

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR')
    return profiles.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false
      if (!q) return true
      const fullName = `${p.first_name ?? ''} ${p.last_name ?? ''}`.toLocaleLowerCase(
        'tr-TR'
      )
      const schoolNo = (p.school_number ?? '').toLowerCase()
      const email = p.email.toLowerCase()
      return fullName.includes(q) || schoolNo.includes(q) || email.includes(q)
    })
  }, [profiles, searchQuery, statusFilter])

  const handleStatusChange = async (target: Profile, nextStatus: AccountStatus) => {
    if (target.id === currentAdmin.id) return
    setBusyUserId(target.id)
    try {
      const res = await moderateUserProfile(target.id, { status: nextStatus })
      if (!res.ok) {
        pushToast('İşlem Başarısız', res.error ?? 'Durum güncellenemedi.', 'error')
        return
      }
      if (res.data) {
        setProfiles((prev) => prev.map((p) => (p.id === target.id ? res.data! : p)))
      }
    } finally {
      setBusyUserId(null)
    }
  }

  const handleRoleToggle = async (target: Profile) => {
    if (target.id === currentAdmin.id) return
    const nextRole: UserRole = target.role === 'admin' ? 'student' : 'admin'
    const label = nextRole === 'admin' ? 'Yönetici (Admin)' : 'Öğrenci'
    if (
      !window.confirm(
        `${target.first_name ?? target.email} kullanıcısının rolünü "${label}" olarak değiştirmek istiyor musunuz?`
      )
    ) {
      return
    }

    setBusyUserId(target.id)
    try {
      const res = await moderateUserProfile(target.id, { role: nextRole })
      if (!res.ok) {
        pushToast('Rol Güncellenemedi', res.error ?? 'Hata oluştu.', 'error')
        return
      }
      if (res.data) {
        setProfiles((prev) => prev.map((p) => (p.id === target.id ? res.data! : p)))
      }
    } finally {
      setBusyUserId(null)
    }
  }

  const statusBadge = (status: AccountStatus) => {
    if (status === 'active') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
          <CheckCircle2 className="h-3 w-3" /> Aktif
        </span>
      )
    }
    if (status === 'restricted') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
          <ShieldAlert className="h-3 w-3" /> Kısıtlı
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-400">
        <Ban className="h-3 w-3" /> Devre Dışı
      </span>
    )
  }

  return (
    <div className="space-y-5">
      {/* İçerik & Kullanıcı Özet Kartları */}
      <section className="glass-card rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="text-base font-extrabold sm:text-lg">
                Yönetim & Kullanıcı Moderasyonu
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                PostgreSQL RLS + Trigger destekli sınıf yönetim merkezi
              </p>
            </div>
          </div>

          <button
            type="button"
            id="btn-admin-refresh-users"
            onClick={() => void refreshProfiles()}
            disabled={loading}
            className="touch-target surface-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>

        {/* Hızlı İstatistikler */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="surface-subtle rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Kayıtlı Hesap
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums">{stats.total}</p>
          </div>
          <div className="surface-subtle rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase text-emerald-400">Aktif</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums">{stats.active}</p>
          </div>
          <div className="surface-subtle rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase text-amber-400">Kısıtlı</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums">{stats.restricted}</p>
          </div>
          <div className="surface-subtle rounded-2xl p-3.5">
            <p className="text-[11px] font-bold uppercase text-red-400">Devre Dışı</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums">{stats.disabled}</p>
          </div>
        </div>

        {/* Hızlı İçerik Kısayolları */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigateTab('overview')}
            className="surface-subtle touch-target flex items-center justify-between rounded-2xl px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
          >
            <span>Duyuru Yönetimi</span>
            <span style={{ color: 'var(--accent)' }}>Özet’e Git →</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('calendar')}
            className="surface-subtle touch-target flex items-center justify-between rounded-2xl px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
          >
            <span>
              Ödev ({tasks.length}) • Etkinlik ({events.length}) • Tatil ({holidays.length})
            </span>
            <span style={{ color: 'var(--accent)' }}>Yönet →</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('archive')}
            className="surface-subtle touch-target flex items-center justify-between rounded-2xl px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
          >
            <span>PDF Arşivi ({pdfs.length} Dosya)</span>
            <span style={{ color: 'var(--accent)' }}>Yönet →</span>
          </button>
        </div>
      </section>

      {/* Öğrenci Listesi, Arama & Tek Tıkla Moderasyon */}
      <section className="glass-card rounded-3xl p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h3 className="text-sm font-extrabold sm:text-base">
            Kayıtlı Öğrenciler & Erişim Kontrolü
          </h3>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              id="input-admin-user-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Okul numarası, ad soyad veya e-posta ile ara..."
              className="surface-subtle touch-target w-full rounded-2xl py-2.5 pr-4 pl-10 text-base outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'Tümü' },
                { id: 'active', label: 'Aktif' },
                { id: 'restricted', label: 'Kısıtlı' },
                { id: 'disabled', label: 'Devre Dışı' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`touch-target shrink-0 rounded-xl px-3.5 text-xs font-bold ${
                  statusFilter === st.id ? 'btn-accent' : 'surface-subtle'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div
              className="surface-subtle rounded-2xl p-8 text-center text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              Öğrenci profilleri yükleniyor...
            </div>
          ) : filteredProfiles.length === 0 ? (
            <div
              className="surface-subtle rounded-2xl p-8 text-center text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              Arama kriterlerine uygun öğrenci bulunamadı.
            </div>
          ) : (
            filteredProfiles.map((student) => {
              const isSelf = student.id === currentAdmin.id
              const isBusy = busyUserId === student.id
              const fullName =
                student.first_name && student.last_name
                  ? `${student.first_name} ${student.last_name}`
                  : 'Kayıt Bekleyen Kullanıcı'

              return (
                <article
                  key={student.id}
                  className="surface-subtle flex flex-col justify-between gap-3.5 rounded-2xl p-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {student.school_number ? `#${student.school_number}` : 'No Yok'}
                      </span>

                      <h4 className="text-sm font-extrabold">{fullName}</h4>

                      {student.role === 'admin' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-400 uppercase">
                          <Crown className="h-3 w-3" /> Yönetici
                        </span>
                      )}

                      {statusBadge(student.status)}
                    </div>

                    <p
                      className="truncate text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {student.email}
                    </p>
                  </div>

                  {/* Tek Tıkla Moderasyon Kontrolleri */}
                  {isSelf ? (
                    <span
                      className="inline-flex items-center gap-1.5 self-start rounded-xl px-3 py-2 text-xs font-bold lg:self-center"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      <span>Kendi Hesabınız (Korumalı)</span>
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {student.status !== 'active' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(student, 'active')}
                          className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-xs font-bold text-emerald-400 transition hover:bg-emerald-500/25"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Aktifleştir</span>
                        </button>
                      )}

                      {student.status !== 'restricted' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(student, 'restricted')}
                          className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 text-xs font-bold text-amber-400 transition hover:bg-amber-500/25"
                        >
                          <ShieldAlert className="h-4 w-4" />
                          <span>Kısıtla</span>
                        </button>
                      )}

                      {student.status !== 'disabled' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(student, 'disabled')}
                          className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-red-500/15 px-3 text-xs font-bold text-red-400 transition hover:bg-red-500/25"
                        >
                          <Ban className="h-4 w-4" />
                          <span>Devre Dışı Bırak</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRoleToggle(student)}
                        className="touch-target surface-subtle inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition hover:opacity-85"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Crown className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                        <span>
                          {student.role === 'admin' ? 'Öğrenci Yap' : 'Yönetici Yap'}
                        </span>
                      </button>
                    </div>
                  )}
                </article>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}

import { useState } from 'react'
import { Briefcase, CalendarHeart, Flag, TrendingUp } from 'lucide-react'
import { calculateAcademicMetrics } from '../../lib/academic'
import { usePortal } from '../../context/portalContextDef'

export function CountdownsCard() {
  const { holidays, events } = usePortal()
  const [referenceDate] = useState<Date>(() => new Date())
  const metrics = calculateAcademicMetrics(referenceDate, holidays, events)

  return (
    <section
      aria-label="Sayaçlar ve Dönem İlerlemesi"
      className="glass-card rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h2 className="text-base font-extrabold sm:text-lg">
            Sayaçlar & Dönem İlerlemesi
          </h2>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent)',
          }}
        >
          %{metrics.termProgressPercent} Tamamlandı
        </span>
      </div>

      {/* Dönem İlerleme Çubuğu */}
      <div className="mt-3.5">
        <div
          className="h-2.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${metrics.termProgressPercent}%`,
              backgroundColor: 'var(--accent)',
            }}
          />
        </div>
        <div
          className="mt-1.5 flex justify-between text-[11px] font-semibold"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>7 Eylül 2026</span>
          <span>Kapanış: 25 Haziran 2027</span>
        </div>
      </div>

      {/* 3 Ana Sayaç Kartı */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="surface-subtle flex items-center gap-3.5 rounded-2xl p-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Flag className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-bold uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Kapanışa Kalan
            </p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums">
              {metrics.daysUntilSchoolEnd}{' '}
              <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                gün
              </span>
            </p>
          </div>
        </div>

        <div className="surface-subtle flex items-center gap-3.5 rounded-2xl p-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-bold uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Net Okul Günü
            </p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums">
              {metrics.netSchoolDaysRemaining}{' '}
              <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                ders günü
              </span>
            </p>
          </div>
        </div>

        <div className="surface-subtle flex items-center gap-3.5 rounded-2xl p-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <CalendarHeart className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p
              className="truncate text-[11px] font-bold uppercase"
              title={metrics.nextMilestoneTitle}
              style={{ color: 'var(--text-muted)' }}
            >
              {metrics.nextMilestoneTitle}
            </p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums">
              {metrics.nextMilestoneDays !== null ? (
                <>
                  {metrics.nextMilestoneDays === 0 ? 'Bugün' : metrics.nextMilestoneDays}{' '}
                  {metrics.nextMilestoneDays > 0 && (
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      gün
                    </span>
                  )}
                </>
              ) : (
                <span className="text-sm font-bold">—</span>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

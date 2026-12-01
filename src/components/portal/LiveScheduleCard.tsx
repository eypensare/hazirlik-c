import { useEffect, useState } from 'react'
import { ArrowRight, Clock, Coffee, MapPin, Radio, User } from 'lucide-react'
import { getLiveScheduleStatus } from '../../data/schedule'
import { usePortal } from '../../context/portalContextDef'

interface LiveScheduleCardProps {
  onOpenSchedule?: () => void
}

export function LiveScheduleCard({ onOpenSchedule }: LiveScheduleCardProps) {
  const { holidays } = usePortal()
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const live = getLiveScheduleStatus(now, holidays)

  const isLiveActive = live.mode === 'in_lesson' || live.mode === 'break' || live.mode === 'lunch'

  return (
    <section
      aria-label="Canlı Ders Durumu"
      className="glass-card flex flex-col justify-between rounded-3xl p-5 sm:p-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
              border: '1px solid var(--accent-border)',
            }}
          >
            {live.mode === 'lunch' || live.mode === 'break' ? (
              <Coffee className="h-3.5 w-3.5" />
            ) : isLiveActive ? (
              <Radio className="h-3.5 w-3.5 animate-pulse" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            <span>{live.badgeText}</span>
          </span>

          <span
            className="font-mono text-xs font-bold tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            {now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl leading-tight font-extrabold tracking-tight sm:text-2xl">
              {live.headline}
            </h2>
            {live.currentLesson ? (
              <div
                className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  {live.currentLesson.teacher}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  {live.currentLesson.room}
                </span>
              </div>
            ) : (
              <p
                className="mt-1.5 text-xs leading-relaxed font-medium sm:text-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                {live.subline}
              </p>
            )}
          </div>

          {live.countdownFormatted && (
            <div
              className="surface-subtle shrink-0 rounded-2xl px-4 py-2.5 text-left sm:text-right"
            >
              <p
                className="text-[11px] font-bold uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {live.countdownLabel}
              </p>
              <p
                className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums"
                style={{ color: 'var(--accent)' }}
              >
                {live.countdownFormatted}
              </p>
            </div>
          )}
        </div>

        {typeof live.progressPercent === 'number' && (
          <div className="mt-4">
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${live.progressPercent}%`,
                  backgroundColor: 'var(--accent)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      <div
        className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {live.nextLesson ? (
          <div className="min-w-0 text-xs">
            <span className="font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              {live.nextLesson.dayLabel
                ? `${live.nextLesson.dayLabel} İlk Ders: `
                : 'Sıradaki Ders: '}
            </span>
            <strong style={{ color: 'var(--text-primary)' }}>
              {live.nextLesson.slot.start} • {live.nextLesson.subject}
            </strong>{' '}
            <span style={{ color: 'var(--accent)' }}>({live.nextLesson.room})</span>
          </div>
        ) : (
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Günün son dersindesiniz.
          </span>
        )}

        {onOpenSchedule && (
          <button
            type="button"
            onClick={onOpenSchedule}
            className="touch-target surface-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition hover:opacity-85"
            style={{ color: 'var(--accent)' }}
          >
            <span>Tam Program</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  )
}

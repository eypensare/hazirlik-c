import { useState } from 'react'
import { Clock, MapPin, User, Utensils } from 'lucide-react'
import {
  getDefaultWeekday,
  getLiveScheduleStatus,
  LUNCH_BREAK,
  PERIOD_SLOTS,
  WEEKDAYS,
  WEEKLY_SCHEDULE,
  type WeekdayIndex,
} from '../../data/schedule'
import { usePortal } from '../../context/portalContextDef'

export function WeeklyScheduleSection() {
  const { holidays } = usePortal()
  const [now] = useState<Date>(() => new Date())
  const live = getLiveScheduleStatus(now, holidays)

  const [selectedDay, setSelectedDay] = useState<WeekdayIndex>(() =>
    getDefaultWeekday(now)
  )

  const todayWeekday = now.getDay() >= 1 && now.getDay() <= 5 ? (now.getDay() as WeekdayIndex) : null
  const dayLessons = WEEKLY_SCHEDULE[selectedDay]

  return (
    <section
      aria-label="Haftalık Ders Programı"
      className="glass-card rounded-3xl p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Clock className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h2 className="text-base font-extrabold sm:text-lg">
              Haftalık Ders Programı
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Hazırlık C • 08:30 – 15:30 (8 Ders + Öğle Arası)
            </p>
          </div>
        </div>
      </div>

      {/* MOBİL GÖRÜNÜM: Gün Sekmeleri (Pzt - Cum) + Kart Listesi */}
      <div className="mt-4 lg:hidden">
        <div className="surface-subtle grid grid-cols-5 gap-1 rounded-2xl p-1">
          {WEEKDAYS.map((w) => {
            const isSelected = selectedDay === w.day
            const isToday = todayWeekday === w.day
            return (
              <button
                key={w.day}
                type="button"
                id={`schedule-day-tab-${w.day}`}
                onClick={() => setSelectedDay(w.day)}
                className={`touch-target relative flex flex-col items-center justify-center rounded-xl text-xs font-extrabold transition ${
                  isSelected ? 'btn-accent shadow-sm' : ''
                }`}
                style={isSelected ? undefined : { color: 'var(--text-secondary)' }}
              >
                <span>{w.short}</span>
                {isToday && !isSelected && (
                  <span
                    className="mt-0.5 h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            )
          })}
        </div>

        <div className="mt-3.5 space-y-2.5">
          {PERIOD_SLOTS.map((slot, idx) => {
            const lesson = dayLessons[idx]
            const isCurrentLesson =
              todayWeekday === selectedDay &&
              live.mode === 'in_lesson' &&
              live.currentLesson?.period === slot.period

            return (
              <div key={slot.period} className="space-y-2.5">
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 transition ${
                    isCurrentLesson ? 'glass-card-accent' : 'surface-subtle'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-lg px-2 py-0.5 font-mono text-[11px] font-extrabold tabular-nums"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {slot.label} • {slot.start}–{slot.end}
                      </span>
                      {isCurrentLesson && (
                        <span className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-400 uppercase">
                          Şu An İşleniyor
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-sm font-extrabold">{lesson.subject}</h3>

                    <div
                      className="mt-1 flex flex-wrap items-center gap-3 text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
                        {lesson.teacher}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{ color: 'var(--accent)' }}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        {lesson.room}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 5. Ders Sonrası Öğle Arası */}
                {slot.period === 5 && (
                  <div
                    className="flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--accent)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Utensils className="h-4 w-4" />
                      <span>ÖĞLE ARASI ({LUNCH_BREAK.detail})</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {LUNCH_BREAK.start} – {LUNCH_BREAK.end}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* MASAÜSTÜ GÖRÜNÜM: Modern Haftalık Tablo */}
      <div className="mt-5 hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr>
              <th
                className="w-36 rounded-tl-2xl border p-3 text-center font-extrabold uppercase"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--accent)',
                }}
              >
                Saat / Ders
              </th>
              {WEEKDAYS.map((w, i) => {
                const isToday = todayWeekday === w.day
                return (
                  <th
                    key={w.day}
                    className={`border p-3 text-center font-extrabold uppercase ${
                      i === WEEKDAYS.length - 1 ? 'rounded-tr-2xl' : ''
                    }`}
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: isToday ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                      color: isToday ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    {w.name} {isToday ? '• Bugün' : ''}
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody>
            {PERIOD_SLOTS.map((slot, rowIdx) => (
              <tr key={slot.period}>
                <td
                  className="border p-3 text-center align-middle"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <p className="font-mono font-extrabold tabular-nums">
                    {slot.start} – {slot.end}
                  </p>
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {slot.label}
                  </p>
                </td>

                {WEEKDAYS.map((w) => {
                  // Çarşamba 1-4. ders birleşik blok (Yazılım 2 Lab)
                  if (w.day === 3 && slot.period >= 2 && slot.period <= 4) {
                    return null
                  }

                  const lesson = WEEKLY_SCHEDULE[w.day][rowIdx]
                  const isWedLabBlock = w.day === 3 && slot.period === 1
                  const isCurrentCell =
                    todayWeekday === w.day &&
                    live.mode === 'in_lesson' &&
                    (isWedLabBlock
                      ? (live.currentLesson?.period ?? 0) <= 4
                      : live.currentLesson?.period === slot.period)

                  return (
                    <td
                      key={`${w.day}-${slot.period}`}
                      rowSpan={isWedLabBlock ? 4 : undefined}
                      className="border p-3 text-center align-middle transition"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: isCurrentCell
                          ? 'var(--accent-soft)'
                          : isWedLabBlock
                            ? 'rgba(2, 132, 199, 0.09)'
                            : 'transparent',
                      }}
                    >
                      <span className="block font-extrabold" style={{ color: 'var(--text-primary)' }}>
                        {lesson.subject}
                      </span>
                      <span
                        className="mt-1 block text-[11px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {lesson.teacher}
                      </span>
                      <span
                        className="mt-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--accent)',
                        }}
                      >
                        {lesson.room}
                      </span>
                      {isWedLabBlock && (
                        <span
                          className="mt-1.5 block text-[10px] font-semibold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          1–4. Ders Blok Uygulama
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            )).flatMap((row, idx) => {
              if (PERIOD_SLOTS[idx].period !== 5) return [row]
              return [
                row,
                <tr key="lunch-break-row">
                  <td
                    className="border p-2.5 text-center font-mono font-extrabold tabular-nums"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    {LUNCH_BREAK.start} – {LUNCH_BREAK.end}
                  </td>
                  <td
                    colSpan={5}
                    className="border p-2.5 text-center font-extrabold"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Utensils className="h-4 w-4" />
                      <span>ÖĞLE ARASI ({LUNCH_BREAK.detail})</span>
                    </span>
                  </td>
                </tr>,
              ]
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
